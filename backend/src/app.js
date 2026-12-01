import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import db from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

const todayStr = () => new Date().toISOString().split('T')[0];

function rewardMimo(userId, xpGain = 20, coinsGain = 10) {
  const mimo = db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(userId);
  if (!mimo) return null;

  let newXp = mimo.xp + xpGain;
  let newLevel = mimo.level;
  if (newXp >= 200) {
    newLevel += Math.floor(newXp / 200);
    newXp = newXp % 200;
  }

  db.prepare(`
    UPDATE mimos SET xp = ?, level = ?, coins = coins + ?, mood_state = 'happy'
    WHERE user_id = ?
  `).run(newXp, newLevel, coinsGain, userId);

  return db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(userId);
}

// ==================== 1. AUTH & INVITADO ====================
app.post('/api/auth/register', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Correo y contraseña requeridos' });

  try {
    const hash = bcrypt.hashSync(password, 8);
    const info = db.prepare('INSERT INTO users (email, password_hash, is_guest) VALUES (?, ?, 0)').run(email, hash);
    const userId = info.lastInsertRowid;
    db.prepare('INSERT INTO mimos (user_id) VALUES (?)').run(userId);

    res.status(201).json({ userId, email, isFirstLogin: true });
  } catch (e) {
    res.status(400).json({ error: 'El correo ya está registrado' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Credenciales incorrectas' });
  }
  const habitCount = db.prepare('SELECT COUNT(*) as c FROM habits WHERE user_id = ?').get(user.id).c;
  res.json({ userId: user.id, email: user.email, isFirstLogin: habitCount === 0 });
});

app.post('/api/auth/guest', (req, res) => {
  const info = db.prepare('INSERT INTO users (is_guest) VALUES (1)').run();
  const userId = info.lastInsertRowid;
  db.prepare('INSERT INTO mimos (user_id) VALUES (?)').run(userId);
  res.status(201).json({ userId, isGuest: true, isFirstLogin: true });
});

// ==================== 2. MIMO & TIENDA ====================
app.get('/api/mimo/:userId', (req, res) => {
  const mimo = db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(req.params.userId);
  if (!mimo) return res.status(404).json({ error: 'MIMO no encontrado' });
  res.json(mimo);
});

app.patch('/api/mimo/:userId', (req, res) => {
  const { name, species, equipped_accessory } = req.body;
  const current = db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(req.params.userId);
  if (!current) return res.status(404).json({ error: 'MIMO no encontrado' });

  db.prepare(`
    UPDATE mimos SET name = ?, species = ?, equipped_accessory = ? WHERE user_id = ?
  `).run(
    name ?? current.name,
    species ?? current.species,
    equipped_accessory !== undefined ? equipped_accessory : current.equipped_accessory,
    req.params.userId
  );
  res.json(db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(req.params.userId));
});

app.post('/api/mimo/:userId/buy', (req, res) => {
  const { accessory, cost } = req.body;
  const mimo = db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(req.params.userId);
  if (!mimo || mimo.coins < cost) return res.status(400).json({ error: 'Monedas insuficientes' });

  db.prepare('UPDATE mimos SET coins = coins - ?, equipped_accessory = ? WHERE user_id = ?')
    .run(cost, accessory, req.params.userId);
  res.json(db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(req.params.userId));
});

// ==================== 3. HÁBITOS ====================
app.get('/api/habits/:userId', (req, res) => {
  const date = req.query.date || todayStr();
  const habits = db.prepare('SELECT * FROM habits WHERE user_id = ? AND is_active = 1').all(req.params.userId);

  const enriched = habits.map((h) => {
    const log = db.prepare('SELECT status FROM habit_logs WHERE habit_id = ? AND log_date = ?').get(h.id, date);
    return { ...h, status: log ? log.status : 'pending' };
  });

  res.json(enriched);
});

app.post('/api/habits/:userId', (req, res) => {
  const { habits } = req.body;
  const list = Array.isArray(habits) ? habits : [req.body];

  const insert = db.prepare('INSERT INTO habits (user_id, title, subtitle, icon) VALUES (?, ?, ?, ?)');
  const tx = db.transaction((items) => {
    for (const item of items) {
      insert.run(req.params.userId, item.title, item.subtitle || '', item.icon || 'leaf');
    }
  });
  tx(list);

  res.status(201).json(db.prepare('SELECT * FROM habits WHERE user_id = ? AND is_active = 1').all(req.params.userId));
});

app.post('/api/habits/:habitId/log', (req, res) => {
  const { userId, status, date } = req.body;
  const logDate = date || todayStr();

  if (status === 'pending') {
    db.prepare('DELETE FROM habit_logs WHERE habit_id = ? AND log_date = ?').run(req.params.habitId, logDate);
  } else {
    db.prepare(`
      INSERT INTO habit_logs (habit_id, user_id, log_date, status)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(habit_id, log_date) DO UPDATE SET status = excluded.status
    `).run(req.params.habitId, userId, logDate, status);
  }

  let mimo = db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(userId);
  if (status === 'completed') {
    mimo = rewardMimo(userId, 25, 10);
  }
  res.json({ ok: true, mimo });
});

app.delete('/api/habits/:habitId', (req, res) => {
  db.prepare('UPDATE habits SET is_active = 0 WHERE id = ?').run(req.params.habitId);
  res.json({ ok: true });
});

// ==================== 4. CHECK-IN EMOCIONAL ====================
app.post('/api/checkins/:userId', (req, res) => {
  const { mood, energy_level, causes } = req.body;
  const date = todayStr();

  db.prepare(`
    INSERT INTO checkins (user_id, checkin_date, mood, energy_level, causes)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, checkin_date) DO UPDATE SET
      mood = excluded.mood, energy_level = excluded.energy_level, causes = excluded.causes
  `).run(req.params.userId, date, mood, energy_level || 3, causes || '');

  const mimoMood = mood === 'low_energy' ? 'tired' : mood === 'great' ? 'happy' : 'calm';
  db.prepare('UPDATE mimos SET mood_state = ? WHERE user_id = ?').run(mimoMood, req.params.userId);
  const mimo = rewardMimo(req.params.userId, 15, 5);

  const recent = db.prepare(`
    SELECT mood FROM checkins WHERE user_id = ? ORDER BY checkin_date DESC LIMIT 3
  `).all(req.params.userId);
  const showHelpLines = recent.length === 3 && recent.every((r) => r.mood === 'low_energy');

  res.json({ mimo, showHelpLines });
});

// ==================== 5. ESTADÍSTICAS SEMANALES ====================
app.get('/api/stats/:userId', (req, res) => {
  const logs = db.prepare(`
    SELECT log_date, COUNT(*) as completed
    FROM habit_logs
    WHERE user_id = ? AND status = 'completed'
    GROUP BY log_date
    ORDER BY log_date DESC LIMIT 7
  `).all(req.params.userId);

  const totalHabits = db.prepare('SELECT COUNT(*) as c FROM habits WHERE user_id = ? AND is_active = 1').get(req.params.userId).c || 1;
  const totalCompleted = logs.reduce((acc, r) => acc + r.completed, 0);
  const weeklyTarget = totalHabits * 7;
  const percentage = Math.min(100, Math.round((totalCompleted / weeklyTarget) * 100));

  res.json({
    careMoments: totalCompleted,
    percentage,
    weeklyTarget,
    dailyBreakdown: logs
  });
});

// ==================== 6. DERECHOS ARCO ====================
app.get('/api/users/:userId/export', (req, res) => {
  const user = db.prepare('SELECT id, email, is_guest, created_at FROM users WHERE id = ?').get(req.params.userId);
  const mimo = db.prepare('SELECT * FROM mimos WHERE user_id = ?').get(req.params.userId);
  const habits = db.prepare('SELECT * FROM habits WHERE user_id = ?').all(req.params.userId);
  const checkins = db.prepare('SELECT * FROM checkins WHERE user_id = ?').all(req.params.userId);
  res.json({ user, mimo, habits, checkins });
});

app.delete('/api/users/:userId', (req, res) => {
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.userId);
  res.json({ message: 'Cuenta y datos personales eliminados permanentemente' });
});
app.get('/', (req, res) => {
  res.json({ status: 'ok', app: 'MIMOCARE API', version: '1.0' });
});
const PORT = 3000;
app.listen(PORT, () => console.log(`MIMOCARE API corriendo en http://localhost:${PORT} /(^o^)/`));