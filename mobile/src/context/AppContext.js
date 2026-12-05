import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { api, loadCache, saveCache } from '../services/api';
import { lightTheme, darkTheme } from '../theme/colors';

const AppContext = createContext();

const INITIAL_MIMO = {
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

const INITIAL_STATS = {
  careMoments: 0,
  percentage: 0,
  dailyBreakdown: [],
};

const DEFAULT_QUOTE = 'Estoy aquí contigo. Respira suave y ve a tu ritmo.';

export function AppProvider({ children }) {
  const [userId, setUserId] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [mimo, setMimo] = useState(INITIAL_MIMO);
  const [mimoQuote, setMimoQuote] = useState(DEFAULT_QUOTE);
  const [habits, setHabits] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [darkMode, setDarkMode] = useState(false);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [offlineBanner, setOfflineBanner] = useState(false);

  const theme = darkMode ? darkTheme : lightTheme;

  const refreshAll = useCallback(async (uid = userId) => {
    if (!uid) return;
    try {
      const [mimoData, habitsData, statsData] = await Promise.all([
        api.getMimo(uid),
        api.getHabits(uid),
        api.getStats(uid),
      ]);

      let mergedMimo = null;
      if (mimoData) {
        setMimo((prev) => {
          mergedMimo = {
            ...INITIAL_MIMO,
            ...mimoData,
            style_key: mimoData.style_key || prev.style_key || 'classic',
          };
          return mergedMimo;
        });
      }
      if (habitsData) setHabits(habitsData);
      if (statsData) setStats(statsData);

      setOfflineBanner(false);
      await saveCache({
        ...(mergedMimo ? { mimo: mergedMimo } : {}),
        ...(habitsData ? { habits: habitsData } : {}),
        ...(statsData ? { stats: statsData } : {}),
      });
    } catch (_) {
      setOfflineBanner(true);
    }
  }, [userId]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const cached = await loadCache();
      if (!mounted) return;
      if (cached?.mimo) {
        setMimo({ ...INITIAL_MIMO, ...cached.mimo });
      }
      if (cached?.habits) {
        setHabits(cached.habits);
      }
      if (cached?.stats) {
        setStats(cached.stats);
      }
      if (cached?.mimoQuote) {
        setMimoQuote(cached.mimoQuote);
      }
    })();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!mounted) return;
      const uid = firebaseUser?.uid || null;
      setUserId(uid);
      setAuthReady(true);
      if (uid) {
        await refreshAll(uid);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  async function resetSessionState(nextUserId = null) {
    setUserId(nextUserId);
    setMimo(INITIAL_MIMO);
    setMimoQuote(DEFAULT_QUOTE);
    setHabits([]);
    setStats(INITIAL_STATS);
    setDarkMode(false);
    setOfflineBanner(false);
    if (!nextUserId) {
      await saveCache({ mimo: null, habits: [], stats: INITIAL_STATS, mimoQuote: DEFAULT_QUOTE });
    }
  }

  return (
    <AppContext.Provider
      value={{
        userId,
        setUserId,
        authReady,
        mimo,
        setMimo,
        mimoQuote,
        setMimoQuote,
        habits,
        setHabits,
        stats,
        setStats,
        darkMode,
        setDarkMode,
        remindersEnabled,
        setRemindersEnabled,
        soundEnabled,
        setSoundEnabled,
        offlineBanner,
        setOfflineBanner,
        theme,
        resetSessionState,
        refreshAll,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);