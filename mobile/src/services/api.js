import AsyncStorage from '@react-native-async-storage/async-storage';

// En emulador Android usa http://10.0.2.2:3000; en web o iOS/Expo Go en misma red usa tu IP local o localhost
export const API_URL = 'http://localhost:3000/api';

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

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error en la petición');
  return data;
}

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (email, password) => request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),
  guest: () => request('/auth/guest', { method: 'POST' }),

  getMimo: async (userId) => {
    const data = await request(`/mimo/${userId}`);
    await saveCache({ mimo: data });
    return data;
  },
  updateMimo: async (userId, payload) => {
    const data = await request(`/mimo/${userId}`, { method: 'PATCH', body: JSON.stringify(payload) });
    await saveCache({ mimo: data });
    return data;
  },
  buyAccessory: async (userId, accessory, cost) => {
    const data = await request(`/mimo/${userId}/buy`, { method: 'POST', body: JSON.stringify({ accessory, cost }) });
    await saveCache({ mimo: data });
    return data;
  },

  getHabits: async (userId, date) => {
    const query = date ? `?date=${date}` : '';
    const data = await request(`/habits/${userId}${query}`);
    await saveCache({ habits: data });
    return data;
  },
  createHabits: (userId, habits) => request(`/habits/${userId}`, { method: 'POST', body: JSON.stringify({ habits }) }),
  logHabit: (habitId, payload) => request(`/habits/${habitId}/log`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteHabit: (habitId) => request(`/habits/${habitId}`, { method: 'DELETE' }),

  submitCheckIn: (userId, payload) => request(`/checkins/${userId}`, { method: 'POST', body: JSON.stringify(payload) }),
  getStats: (userId) => request(`/stats/${userId}`),
  exportData: (userId) => request(`/users/${userId}/export`),
  deleteAccount: (userId) => request(`/users/${userId}`, { method: 'DELETE' }),
  saveCache,
};