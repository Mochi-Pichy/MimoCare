import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signInAnonymously,
  sendPasswordResetEmail, signOut, deleteUser,
  EmailAuthProvider, linkWithCredential,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where,
  orderBy, limit, writeBatch, runTransaction, serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { HABIT_PRESETS } from '../utils/habitPresets';

// ---------- helpers ----------
const pad = (n) => String(n).padStart(2, '0');
const dateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const weekdayIdx = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = lunes
};
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export const getXpRequiredForLevel = (level = 1) => {
  const lvl = Math.max(1, Number(level) || 1);
  return Math.round(200 * Math.pow(1.3, lvl - 1));
};

const userRef = (uid) => doc(db, 'users', uid);
const habitsCol = (uid) => collection(db, 'users', uid, 'habits');
const logsCol = (uid) => collection(db, 'users', uid, 'logs');
const checkinsCol = (uid) => collection(db, 'users', uid, 'checkins');

const NEW_MIMO = {
  name: 'MIMO',
  species: 'original',
  style_key: 'classic',
  level: 1,
  xp: 0,
  coins: 50,
  mood_state: 'calm',
  equipped_accessory: null,
  equipped_decor: null,
  owned: [],
};

const AUTH_ERRORS = {
  'auth/email-already-in-use': 'El correo ya está registrado',
  'auth/credential-already-in-use': 'Ese correo ya está vinculado a otra cuenta',
  'auth/invalid-credential': 'Credenciales incorrectas',
  'auth/wrong-password': 'Credenciales incorrectas',
  'auth/user-not-found': 'Credenciales incorrectas',
  'auth/invalid-email': 'Correo no válido',
  'auth/missing-email': 'Escribe tu correo',
  'auth/missing-password': 'Escribe tu contraseña',
  'auth/weak-password': 'La contraseña debe tener al menos 8 caracteres',
  'auth/too-many-requests': 'Demasiados intentos, espera un momento',
  'auth/network-request-failed': 'Sin conexión',
};
const fail = (e) => { throw new Error(AUTH_ERRORS[e.code] || e.message); };

function validatePasswordMin8(password) {
  if (!password || password.length < 8) {
    throw new Error('La contraseña debe tener al menos 8 caracteres');
  }
}

async function createUserDoc(uid, data) {
  await setDoc(userRef(uid), { ...data, createdAt: serverTimestamp(), mimo: NEW_MIMO });
}

async function rewardMimo(uid, xpGain = 20, coinsGain = 10, extra = {}) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef(uid));
    const m = { ...NEW_MIMO, ...(snap.data()?.mimo || {}) };
    let xp = Math.max(0, m.xp ?? 0) + Math.max(0, xpGain);
    let level = Math.max(1, m.level ?? 1);
    while (xp >= getXpRequiredForLevel(level)) {
      xp -= getXpRequiredForLevel(level);
      level += 1;
    }
    const mimo = {
      ...m,
      xp,
      level,
      coins: (m.coins ?? 0) + coinsGain,
      mood_state: 'happy',
      ...extra,
    };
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
  getCurrentUserId: () => auth.currentUser?.uid || null,
  createHabits(uid, items) { return this.addHabits(uid, items); },

  // Auth
  async register(email, password, name = '') {
    try {
      validatePasswordMin8(password);
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await createUserDoc(user.uid, { name: name.trim(), email: email.trim(), isGuest: false });
      return { userId: user.uid, email: email.trim(), isFirstLogin: true };
    } catch (e) { fail(e); }
  },
  async login(email, password) {
    try {
      const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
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
  async linkAccount(email, password, name = '') {
    try {
      const current = auth.currentUser;
      if (!current) throw new Error('No hay una sesión activa para vincular');
      const cleanEmail = email.trim();
      if (!cleanEmail) throw new Error('Escribe tu correo');
      validatePasswordMin8(password);

      const credential = EmailAuthProvider.credential(cleanEmail, password);
      const { user } = await linkWithCredential(current, credential);
      const patch = {
        email: cleanEmail,
        isGuest: false,
        linkedAt: serverTimestamp(),
      };
      if (name.trim()) patch.name = name.trim();
      await updateDoc(userRef(user.uid), patch);
      return { userId: user.uid, email: cleanEmail, isGuest: false };
    } catch (e) { fail(e); }
  },
  async resetPassword(email) {
    try { await sendPasswordResetEmail(auth, email.trim()); } catch (e) { fail(e); }
  },
  logout: () => signOut(auth),

  // Mimo y tienda
  async getMimo(uid) {
    const snap = await getDoc(userRef(uid));
    if (!snap.exists()) throw new Error('MIMO no encontrado');
    return { ...NEW_MIMO, ...(snap.data().mimo || {}) };
  },
  async updateMimo(uid, patch) {
    const fields = Object.fromEntries(Object.entries(patch).map(([k, v]) => [`mimo.${k}`, v]));
    await updateDoc(userRef(uid), fields);
    return this.getMimo(uid);
  },
  async buyItem(uid, itemId, cost) {
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef(uid));
      const m = { ...NEW_MIMO, ...(snap.data()?.mimo || {}) };
      const owned = m.owned ?? [];
      if (owned.includes(itemId)) return m;
      const currentCoins = m.coins ?? 0;
      if (currentCoins < cost) throw new Error('Monedas insuficientes');
      const mimo = { ...m, coins: currentCoins - cost, owned: [...owned, itemId] };
      tx.update(userRef(uid), { mimo });
      return mimo;
    });
  },
  // slot: 'accessory' | 'decor' | 'style'. itemId = null para quitar
  async equipItem(uid, slot, itemId) {
    const field = { accessory: 'equipped_accessory', decor: 'equipped_decor', style: 'style_key' }[slot];
    return this.updateMimo(uid, { [field]: slot === 'style' ? itemId || 'classic' : itemId });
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

    const upgrades = [];
    const all = hs.docs.map((d) => {
      const data = d.data();
      if (data.unit == null) {
        const preset = HABIT_PRESETS.find((p) => p.title === data.title);
        if (preset) {
          const extra = {
            goal: preset.goal, unit: preset.unit,
            unitPlural: preset.unitPlural, step: preset.step,
          };
          upgrades.push(updateDoc(d.ref, extra));
          return { id: d.id, ...data, ...extra };
        }
      }
      return { id: d.id, ...data };
    });
    await Promise.all(upgrades);

    return all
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
  async checkIn(uid, { mood, score = 3, energy = 2, feelings = [], note = '' }) {
    const date = dateStr();
    const ref = doc(checkinsCol(uid), date);
    const existed = (await getDoc(ref)).exists();
    await setDoc(ref, { date, mood, score, energy, feelings, note });

    const mimoMood = energy === 1 ? 'tired' : score >= 4 ? 'happy' : 'calm';
    const mimo = existed
      ? await this.updateMimo(uid, { mood_state: mimoMood })
      : await rewardMimo(uid, 15, 5, { mood_state: mimoMood });

    const recent = await getDocs(query(checkinsCol(uid), orderBy('date', 'desc'), limit(3)));
    const showHelpLines = recent.size === 3 && recent.docs.every((d) => (d.data().score ?? 3) <= 2);
    return { mimo, showHelpLines };
  },
  submitCheckIn(uid, payload) { return this.checkIn(uid, payload); },

  async getCheckIn(uid, date = dateStr()) {
    const snap = await getDoc(doc(checkinsCol(uid), date));
    return snap.exists() ? snap.data() : null;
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

  async getProfile(uid) {
    const snap = await getDoc(userRef(uid));
    const d = snap.data() || {};
    return {
      name: d.name || '',
      email: d.email || auth.currentUser?.email || '',
      isGuest: d.isGuest === true,
      avatar: d.avatar || '',
    };
  },

  // Reporte para Estadísticas. period: 'week' | 'month'. offset: 0 = actual, 1 = anterior...
  async getReport(uid, { period = 'week', offset = 0 } = {}) {
    const MONTHS_S = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const MONTHS_L = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto',
      'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayS = dateStr(today);

    let start;
    let end;
    if (period === 'week') {
      start = new Date(today);
      start.setDate(today.getDate() - ((today.getDay() + 6) % 7) - offset * 7);
      end = new Date(start);
      end.setDate(start.getDate() + 6);
    } else {
      start = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    }
    const startS = dateStr(start);
    const endS = dateStr(end);

    const lookback = new Date(today);
    lookback.setDate(today.getDate() - 59);
    const fetchFrom = dateStr(lookback) < startS ? dateStr(lookback) : startS;

    const [logsSnap, checkSnap, habitsSnap] = await Promise.all([
      getDocs(query(logsCol(uid), where('date', '>=', fetchFrom))),
      getDocs(query(checkinsCol(uid), where('date', '>=', startS), where('date', '<=', endS))),
      getDocs(query(habitsCol(uid), where('is_active', '==', true))),
    ]);

    const habitDays = habitsSnap.docs.map((d) => d.data().days ?? ALL_DAYS);
    const done = {};
    const skipped = {};
    logsSnap.forEach((d) => {
      const l = d.data();
      if (l.status === 'completed') done[l.date] = (done[l.date] || 0) + 1;
      else if (l.status === 'skipped') skipped[l.date] = (skipped[l.date] || 0) + 1;
    });

    const days = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const s = dateStr(d);
      if (s > todayS) {
        days.push({ date: s, completed: 0, scheduled: 0, future: true });
      } else {
        const wd = (d.getDay() + 6) % 7;
        const sched = habitDays.filter((ds) => ds.includes(wd)).length - (skipped[s] || 0);
        const completed = done[s] || 0;
        days.push({ date: s, completed, scheduled: Math.max(sched, completed, 0), future: false });
      }
    }

    let bars;
    if (period === 'week') {
      const L = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
      bars = days.map((x, i) => ({ ...x, label: L[i], isToday: x.date === todayS }));
    } else {
      bars = [];
      for (let i = 0; i < days.length; i += 7) {
        const chunk = days.slice(i, i + 7);
        bars.push({
          label: `S${bars.length + 1}`,
          completed: chunk.reduce((a, x) => a + x.completed, 0),
          scheduled: chunk.reduce((a, x) => a + x.scheduled, 0),
          future: chunk.every((x) => x.future),
          isToday: chunk.some((x) => x.date === todayS),
        });
      }
    }
    bars = bars.map((b) => ({ ...b, pct: b.scheduled ? Math.round((b.completed / b.scheduled) * 100) : 0 }));

    const completed = days.reduce((a, x) => a + x.completed, 0);
    const scheduled = days.reduce((a, x) => a + x.scheduled, 0);

    const moods = {};
    checkSnap.forEach((d) => {
      const m = d.data().mood;
      if (m) moods[m] = (moods[m] || 0) + 1;
    });

    let streak = 0;
    for (let i = 0; i < 60; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const s = dateStr(d);
      if (done[s]) streak += 1;
      else if (skipped[s] || i === 0) continue;
      else break;
    }

    const label =
      period === 'week'
        ? start.getMonth() === end.getMonth()
          ? `${start.getDate()} - ${end.getDate()} ${MONTHS_S[end.getMonth()]}`
          : `${start.getDate()} ${MONTHS_S[start.getMonth()]} - ${end.getDate()} ${MONTHS_S[end.getMonth()]}`
        : `${MONTHS_L[start.getMonth()]} ${start.getFullYear()}`;

    return {
      label,
      bars,
      completed,
      scheduled,
      percentage: scheduled ? Math.round((completed / scheduled) * 100) : 0,
      moods,
      streak,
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