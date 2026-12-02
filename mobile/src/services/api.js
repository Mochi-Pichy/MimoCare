import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = 'http://192.168.100.25:3000/api';

const CACHE_KEY = '@mimocare_cache_v1';

async function saveCache(patch) {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    const prev = raw ? JSON.parse(raw) : {};
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ ...prev, ...patch }));
  } catch (_) {}
}

export async function loadCache() {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export async function clearCache() {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch (_) {}
}

async function request(path, options = {}, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error en la petición');
    return data;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('El servidor tardó demasiado en responder (timeout).');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (email, password) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),
  guest: () => request('/auth/guest', { method: 'POST' }, 2500),

  getMimo: async (userId) => {
    const data = await request(`/mimo/${userId}`);
    await saveCache({ mimo: data });
    return data;
  },
  updateMimo: async (userId, payload) => {
    const data = await request(`/mimo/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    await saveCache({ mimo: data });
    return data;
  },
  buyAccessory: async (userId, accessory, cost) => {
    const data = await request(`/mimo/${userId}/buy`, {
      method: 'POST',
      body: JSON.stringify({ accessory, cost }),
    });
    await saveCache({ mimo: data });
    return data;
  },

  getHabits: async (userId, date) => {
    const query = date ? `?date=${date}` : '';
    const data = await request(`/habits/${userId}${query}`);
    await saveCache({ habits: data });
    return data;
  },
  createHabits: (userId, habits) =>
    request(`/habits/${userId}`, { method: 'POST', body: JSON.stringify({ habits }) }),
  logHabit: (habitId, payload) =>
    request(`/habits/${habitId}/log`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteHabit: (habitId) => request(`/habits/${habitId}`, { method: 'DELETE' }),

  submitCheckIn: (userId, payload) =>
    request(`/checkins/${userId}`, { method: 'POST', body: JSON.stringify(payload) }),
  getStats: (userId) => request(`/stats/${userId}`),
  exportData: (userId) => request(`/users/${userId}/export`),
  deleteAccount: (userId) => request(`/users/${userId}`, { method: 'DELETE' }),
  saveCache,
};