import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signInAnonymously,
  sendPasswordResetEmail, signOut, deleteUser,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where,
  orderBy, limit, writeBatch, runTransaction, serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from './firebase';

// ---------- helpers ----------
const pad = (n) => String(n).padStart(2, '0');
const dateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const weekdayIdx = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = lunes
};
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const userRef = (uid) => doc(db, 'users', uid);
const habitsCol = (uid) => collection(db, 'users', uid, 'habits');
const logsCol = (uid) => collection(db, 'users', uid, 'logs');
const checkinsCol = (uid) => collection(db, 'users', uid, 'checkins');

const NEW_MIMO = {
  name: 'MIMO', species: 'original', level: 1, xp: 0, coins: 50,
  mood_state: 'calm', equipped_accessory: null,
};

const AUTH_ERRORS = {
  'auth/email-already-in-use': 'El correo ya está registrado',
  'auth/invalid-credential': 'Credenciales incorrectas',
  'auth/wrong-password': 'Credenciales incorrectas',
  'auth/user-not-found': 'Credenciales incorrectas',
  'auth/invalid-email': 'Correo no válido',
  'auth/missing-email': 'Escribe tu correo',
  'auth/missing-password': 'Escribe tu contraseña',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres',
  'auth/too-many-requests': 'Demasiados intentos, espera un momento',
  'auth/network-request-failed': 'Sin conexión',
};
const fail = (e) => { throw new Error(AUTH_ERRORS[e.code] || e.message); };

async function createUserDoc(uid, data) {
  await setDoc(userRef(uid), { ...data, createdAt: serverTimestamp(), mimo: NEW_MIMO });
}

async function rewardMimo(uid, xpGain = 20, coinsGain = 10, extra = {}) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef(uid));
    const m = snap.data().mimo;
    let xp = m.xp + xpGain;
    let level = m.level;
    if (xp >= 200) { level += Math.floor(xp / 200); xp = xp % 200; }
    const mimo = { ...m, xp, level, coins: m.coins + coinsGain, mood_state: 'happy', ...extra };
    tx.update(userRef(uid), { mimo });
    return mimo;
  });
}

// Escribe el registro del día de un hábito. Devuelve true si hay que dar premio ahora.
async function writeLog(uid, habitId, date, status, value) {
  const ref = doc(logsCol(uid), `${date}_${habitId}`);
  const prev = (await getDoc(ref)).data();
  const wasRewarded = prev?.rewarded === true;
  if (status === 'pending' && value === 0 && !wasRewarded) {
    await deleteDoc(ref);
  } else {
    await setDoc(ref, {
      habitId, date, status, value,
      rewarded: wasRewarded || status === 'completed',
    });
  }
  return status === 'completed' && !wasRewarded;
}

// ---------- caché local ----------
const CACHE_KEY = 'mimocare_cache';
export async function loadCache() {
  try { return JSON.parse(await AsyncStorage.getItem(CACHE_KEY)) || null; } catch { return null; }
}
export async function saveCache(data) {
  try {
    const prev = (await loadCache()) || {};
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ ...prev, ...data }));
  } catch {}
}

// ---------- API ----------
export const api = {
  saveCache,
  createHabits(uid, items) { return this.addHabits(uid, items); },

  // Auth
  async register(email, password, name = '') {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await createUserDoc(user.uid, { name, email, isGuest: false });
      return { userId: user.uid, email, isFirstLogin: true };
    } catch (e) { fail(e); }
  },
  async login(email, password) {
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      const habits = await getDocs(habitsCol(user.uid));
      return { userId: user.uid, email: user.email, isFirstLogin: habits.empty };
    } catch (e) { fail(e); }
  },
  async guest() {
    try {
      const { user } = await signInAnonymously(auth);
      await createUserDoc(user.uid, { isGuest: true });
      return { userId: user.uid, isGuest: true, isFirstLogin: true };
    } catch (e) { fail(e); }
  },
  async resetPassword(email) {
    try { await sendPasswordResetEmail(auth, email); } catch (e) { fail(e); }
  },
  logout: () => signOut(auth),

  // Mimo y tienda
  async getMimo(uid) {
    const snap = await getDoc(userRef(uid));
    if (!snap.exists()) throw new Error('MIMO no encontrado');
    return snap.data().mimo;
  },
  async updateMimo(uid, patch) {
    const fields = Object.fromEntries(Object.entries(patch).map(([k, v]) => [`mimo.${k}`, v]));
    await updateDoc(userRef(uid), fields);
    return this.getMimo(uid);
  },
  async buyAccessory(uid, accessory, cost) {
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef(uid));
      const m = snap.data().mimo;
      if (m.coins < cost) throw new Error('Monedas insuficientes');
      const mimo = { ...m, coins: m.coins - cost, equipped_accessory: accessory };
      tx.update(userRef(uid), { mimo });
      return mimo;
    });
  },

  // Hábitos
  async getHabits(uid, date = dateStr()) {
    const [hs, logs] = await Promise.all([
      getDocs(query(habitsCol(uid), where('is_active', '==', true))),
      getDocs(query(logsCol(uid), where('date', '==', date))),
    ]);
    const byHabit = {};
    logs.forEach((d) => { byHabit[d.data().habitId] = d.data(); });
    const wd = weekdayIdx(date);

    return hs.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((h) => !h.days || h.days.includes(wd))
      .map((h) => {
        const log = byHabit[h.id];
        const goal = h.goal ?? 1;
        const status = log?.status ?? 'pending';
        const value = log?.value ?? (status === 'completed' ? goal : 0);
        return {
          ...h,
          goal,
          unit: h.unit ?? 'vez',
          unitPlural: h.unitPlural ?? 'veces',
          step: h.step ?? 1,
          days: h.days ?? ALL_DAYS,
          status,
          value,
        };
      });
  },
  async addHabits(uid, habits) {
    const list = Array.isArray(habits) ? habits : [habits];
    const batch = writeBatch(db);
    list.forEach((h) => batch.set(doc(habitsCol(uid)), {
      title: h.title,
      subtitle: h.subtitle || '',
      icon: h.icon || 'sparkles-outline',
      goal: h.goal ?? 1,
      unit: h.unit ?? 'vez',
      unitPlural: h.unitPlural ?? 'veces',
      step: h.step ?? 1,
      days: h.days ?? ALL_DAYS,
      is_active: true,
      createdAt: serverTimestamp(),
    }));
    await batch.commit();
    return this.getHabits(uid);
  },
  async updateHabit(uid, habitId, patch) {
    await updateDoc(doc(habitsCol(uid), habitId), patch);
    return { ok: true };
  },
  async logHabit(uid, habitId, status, date = dateStr()) {
    const hSnap = await getDoc(doc(habitsCol(uid), habitId));
    const goal = hSnap.data()?.goal ?? 1;
    const rewardNow = await writeLog(uid, habitId, date, status, status === 'completed' ? goal : 0);
    let mimo = await this.getMimo(uid);
    if (rewardNow) mimo = await rewardMimo(uid, 25, 10);
    return { ok: true, mimo };
  },
  async logProgress(uid, habitId, value, date = dateStr()) {
    const hSnap = await getDoc(doc(habitsCol(uid), habitId));
    const goal = hSnap.data()?.goal ?? 1;
    const v = Math.max(0, value);
    const status = v >= goal ? 'completed' : 'pending';
    const rewardNow = await writeLog(uid, habitId, date, status, v);
    let mimo = await this.getMimo(uid);
    if (rewardNow) mimo = await rewardMimo(uid, 25, 10);
    return { ok: true, status, value: v, mimo };
  },
  async deleteHabit(uid, habitId) {
    await updateDoc(doc(habitsCol(uid), habitId), { is_active: false });
    return { ok: true };
  },

  // Check-in
  async checkIn(uid, { mood, energy_level, causes }) {
    const date = dateStr();
    await setDoc(doc(checkinsCol(uid), date), {
      date, mood, energy_level: energy_level || 3, causes: causes || '',
    });
    const mimoMood = mood === 'low_energy' ? 'tired' : mood === 'great' ? 'happy' : 'calm';
    const mimo = await rewardMimo(uid, 15, 5, { mood_state: mimoMood });

    const recent = await getDocs(query(checkinsCol(uid), orderBy('date', 'desc'), limit(3)));
    const showHelpLines = recent.size === 3 && recent.docs.every((d) => d.data().mood === 'low_energy');
    return { mimo, showHelpLines };
  },

  // Estadísticas (últimos 7 días)
  async getStats(uid) {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - i); return dateStr(d);
    });
    const [logs, habits] = await Promise.all([
      getDocs(query(logsCol(uid), where('date', '>=', days[6]))),
      getDocs(query(habitsCol(uid), where('is_active', '==', true))),
    ]);
    const byDay = {};
    logs.forEach((d) => {
      const l = d.data();
      if (l.status === 'completed') byDay[l.date] = (byDay[l.date] || 0) + 1;
    });
    const careMoments = Object.values(byDay).reduce((a, b) => a + b, 0);
    const weeklyTarget =
      habits.docs.reduce((acc, d) => acc + (d.data().days?.length ?? 7), 0) || 1;
    return {
      careMoments,
      percentage: Math.min(100, Math.round((careMoments / weeklyTarget) * 100)),
      weeklyTarget,
      dailyBreakdown: days.map((d) => ({ log_date: d, completed: byDay[d] || 0 })),
    };
  },

  // Derechos ARCO
  async exportData(uid) {
    const [user, habits, logs, checkins] = await Promise.all([
      getDoc(userRef(uid)), getDocs(habitsCol(uid)), getDocs(logsCol(uid)), getDocs(checkinsCol(uid)),
    ]);
    const list = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { user: user.data(), habits: list(habits), logs: list(logs), checkins: list(checkins) };
  },
  async deleteAccount(uid) {
    for (const col of [habitsCol(uid), logsCol(uid), checkinsCol(uid)]) {
      const snap = await getDocs(col);
      const batch = writeBatch(db);
      snap.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(userRef(uid));
    try {
      await deleteUser(auth.currentUser);
    } catch (e) {
      if (e.code === 'auth/requires-recent-login') {
        throw new Error('Por seguridad, vuelve a iniciar sesión y repite la eliminación');
      }
      throw e;
    }
    return { message: 'Cuenta y datos personales eliminados permanentemente' };
  },
};