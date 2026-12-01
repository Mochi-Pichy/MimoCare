import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, loadCache } from '../services/api';
import { lightTheme, darkTheme } from '../theme/colors';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [userId, setUserId] = useState(null);
  const [mimo, setMimo] = useState({
    name: 'MIMO',
    species: 'original',
    level: 1,
    xp: 0,
    coins: 50,
    mood_state: 'calm',
    equipped_accessory: null,
  });
  const [habits, setHabits] = useState([]);
  const [stats, setStats] = useState({ careMoments: 0, percentage: 0, dailyBreakdown: [] });
  const [darkMode, setDarkMode] = useState(false);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [offlineBanner, setOfflineBanner] = useState(false);

  const theme = darkMode ? darkTheme : lightTheme;

  useEffect(() => {
    (async () => {
      const cached = await loadCache();
      if (cached?.mimo) setMimo(cached.mimo);
      if (cached?.habits) setHabits(cached.habits);
    })();
  }, []);

  async function refreshAll(uid = userId) {
    if (!uid) return;
    try {
      const [mimoData, habitsData, statsData] = await Promise.all([
        api.getMimo(uid),
        api.getHabits(uid),
        api.getStats(uid),
      ]);
      setMimo(mimoData);
      setHabits(habitsData);
      setStats(statsData);
      setOfflineBanner(false);
    } catch (_) {
      setOfflineBanner(true);
    }
  }

  return (
    <AppContext.Provider
      value={{
        userId, setUserId,
        mimo, setMimo,
        habits, setHabits,
        stats, setStats,
        darkMode, setDarkMode,
        remindersEnabled, setRemindersEnabled,
        soundEnabled, setSoundEnabled,
        offlineBanner, setOfflineBanner,
        theme,
        refreshAll,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);