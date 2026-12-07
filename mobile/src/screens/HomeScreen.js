import React, { useCallback, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Alert,
  PanResponder,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useApp } from '../context/AppContext';
import { api, getXpRequiredForLevel, saveCache } from '../services/api';
import PetStage from '../components/PetStage';
import { getTouchReaction } from '../utils/mimoPhrases';
import PetSupportBubble from '../components/PetSupportBubble';

const MOOD_EMOJI = { angry: '😡', cry: '😭', sad: '😞', neutral: '😐', happy: '🙂', great: '😄' };
const SNACKS = [
  { id: 'apple', emoji: '🍎', label: 'Manzana', xp: 1, coins: 1 },
  { id: 'carrot', emoji: '🥕', label: 'Zanahoria', xp: 1, coins: 1 },
  { id: 'cookie', emoji: '🍪', label: 'Galleta', xp: 2, coins: 2 },
  { id: 'berry', emoji: '🍓', label: 'Fresa', xp: 1, coins: 1 },
];
const TOYS = ['⚽', '🪀', '✨', '🎈'];

const BRILLE_PHRASES = [
  'Brille plus qu’une paillette de strip-teaseuse',
  'Eres la mera verdura del caldo ✨',
  'Eres el sol de mi vida ☀️',
  'Eres la luz de mis ojos miopes 💡',
  'Eres la cereza del pastel 🍒',
  'Eres la flor más bonita del jardín 🌸',
  'Eres la estrella que ilumina la pinshi noche 🌟',
  'donde pisa una leona, una gata no borra la huella 🐾',
  'Eres el unicornio de todas mis palidas 🦄',
  'Brilla màs que las laminas de tu casa',
];

const PET_PARTICLES = {
  conejito: ['🐰', '🥕', '✨', '🍀'],
  conejo: ['🐰', '🥕', '✨', '🍀'],
  bunny: ['🐰', '🥕', '✨', '🍀'],
  rabbit: ['🐰', '🥕', '✨', '🍀'],
  panda: ['🐼', '🎋', '✨', '🍀'],
  gatito: ['🐱', '🐟', '✨', '🍀'],
  cat: ['🐱', '🐟', '✨', '🍀'],
  perrito: ['🐶', '🦴', '✨', '🍀'],
  dog: ['🐶', '🦴', '✨', '🍀'],
  tortuga: ['🐢', '🍀', '✨', '🌿'],
  turtle: ['🐢', '🍀', '✨', '🌿'],
  original: ['🌱', '✨', '🍀', '🩷'],
};

const STAGE_COLORS = [
  { key: 'white', label: 'Blanco', color: '#FFFFFF' },
  { key: 'mint', label: 'Menta', color: '#D8F5EA' },
  { key: 'lilac', label: 'Lila', color: '#EAE4FA' },
  { key: 'orange', label: 'Naranja', color: '#FFE5D4' },
];

const pad = (n) => String(n).padStart(2, '0');
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
};

export default function HomeScreen({ navigation }) {
  const { theme, userId, mimo, setMimo, mimoQuote, habits, offlineBanner, refreshAll } = useApp();
  const [petMessage, setPetMessage] = useState(BRILLE_PHRASES[0]);
  const [brilleIndex, setBrilleIndex] = useState(1);
  const [isPetting, setIsPetting] = useState(false);
  const [tempMood, setTempMood] = useState(null);
  const [checkIn, setCheckIn] = useState(null);
  const [activeMode, setActiveMode] = useState(null);
  const [playScore, setPlayScore] = useState(0);
  const [toyPos, setToyPos] = useState({ left: '42%', top: '20%', emoji: '⚽' });
  const [fxKey, setFxKey] = useState(0);
  const [fxMode, setFxMode] = useState('pet');
  const [stageColorKey, setStageColorKey] = useState('white');
  const [particles, setParticles] = useState([]);

  const uid = userId || api.getCurrentUserId?.();
  const toyBounce = useRef(new Animated.Value(1)).current;
  const particleFloat = useRef(new Animated.Value(0)).current;
  const petTimerRef = useRef(null);
  const lastRubRef = useRef(0);
  const mimoRef = useRef(mimo);
  const name = mimo?.name || 'MIMO';
  const success = theme.success || theme.primary;

  const colorStorageKey = `@mimocare_stage_color_${uid || 'guest'}`;
  const currentStageColor = STAGE_COLORS.find((c) => c.key === stageColorKey) || STAGE_COLORS[0];

  useEffect(() => {
    mimoRef.current = mimo;
  }, [mimo]);

  useEffect(() => {
    (async () => {
      try {
        const savedColor = await AsyncStorage.getItem(colorStorageKey);
        if (savedColor) setStageColorKey(savedColor);
      } catch (_) {}
    })();
  }, [colorStorageKey]);

  useEffect(() => {
    return () => {
      if (petTimerRef.current) clearTimeout(petTimerRef.current);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      refreshAll(uid);
      api.getCheckIn(uid).then(setCheckIn).catch(() => {});
    }, [uid, refreshAll])
  );

  async function handleSelectStageColor(key) {
    setStageColorKey(key);
    try {
      await AsyncStorage.setItem(colorStorageKey, key);
    } catch (_) {}
  }

  function spawnParticles() {
    const speciesKey = (mimoRef.current?.species || 'original').toLowerCase();
    const pool = PET_PARTICLES[speciesKey] || PET_PARTICLES.original;
    const idBase = Date.now();
    const batch = [
      { id: `${idBase}-1`, emoji: pool[0], left: '16%', top: '24%' },
      { id: `${idBase}-2`, emoji: pool[1], left: '72%', top: '20%' },
      { id: `${idBase}-3`, emoji: pool[2], left: '42%', top: '8%' },
      { id: `${idBase}-4`, emoji: pool[3], left: '58%', top: '34%' },
    ];
    setParticles(batch);
    particleFloat.setValue(0);
    Animated.timing(particleFloat, {
      toValue: 1,
      duration: 950,
      useNativeDriver: true,
    }).start(() => {
      setParticles([]);
    });
  }

  function triggerVectorFx(mode = 'pet') {
    setFxMode(mode);
    setFxKey((k) => k + 1);
    spawnParticles();
  }

  function startReactionMoment({ mood = 'happy', duration = 1250, fx = 'pet' }) {
    setIsPetting(true);
    setTempMood(mood);
    triggerVectorFx(fx);
    if (petTimerRef.current) clearTimeout(petTimerRef.current);
    petTimerRef.current = setTimeout(() => {
      setIsPetting(false);
      setTempMood(null);
    }, duration);
  }

  function handleCyclePhrase() {
    const nextPhrase = BRILLE_PHRASES[brilleIndex % BRILLE_PHRASES.length];
    setBrilleIndex((i) => i + 1);
    setPetMessage(nextPhrase);
    spawnParticles();
    startReactionMoment({ mood: 'great', duration: 1150, fx: 'pet' });
  }

  async function persistMimoRewardToFirestore(updatedMimo) {
    if (!uid || !updatedMimo) return;
    try {
      await setDoc(
        doc(db, 'users', uid),
        {
          mimo: {
            level: updatedMimo.level,
            xp: updatedMimo.xp,
            coins: updatedMimo.coins,
            mood_state: updatedMimo.mood_state,
          },
          coins: updatedMimo.coins,
        },
        { merge: true }
      );
    } catch (_) {}
  }

  function grantGentleReward({ xp = 1, coins = 0, nextMoodState }) {
    const base = mimoRef.current || mimo || {};
    let level = Math.max(1, base.level || 1);
    let currentXp = Math.max(0, base.xp || 0) + Math.max(0, xp);

    while (currentXp >= getXpRequiredForLevel(level)) {
      currentXp -= getXpRequiredForLevel(level);
      level += 1;
    }

    const updated = {
      ...base,
      level,
      xp: currentXp,
      coins: (base.coins ?? 0) + coins,
      mood_state: nextMoodState || base.mood_state || 'happy',
    };

    mimoRef.current = updated;
    setMimo(updated);
    saveCache({ mimo: updated });
    persistMimoRewardToFirestore(updated);
  }

  function triggerPetReaction(fromRub = false) {
    const now = Date.now();
    if (fromRub && now - lastRubRef.current < 450) return;
    lastRubRef.current = now;

    const text = getTouchReaction(name).text;
    setPetMessage(text);
    startReactionMoment({ mood: 'happy', duration: 1200, fx: 'pet' });
  }

  const petPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderMove: () => {
        triggerPetReaction(true);
      },
    })
  ).current;

  function handleActionPress(kind) {
    if (kind === 'pet') {
      setActiveMode(null);
      triggerPetReaction(false);
    } else if (kind === 'feed') {
      setActiveMode((prev) => (prev === 'feed' ? null : 'feed'));
      setPetMessage(`¿Qué se le antoja hoy a ${name}?`);
    } else if (kind === 'play') {
      const nextPlay = activeMode !== 'play';
      setActiveMode(nextPlay ? 'play' : null);
      if (nextPlay) {
        setPlayScore(0);
        setToyPos({
          left: '44%',
          top: '18%',
          emoji: TOYS[Math.floor(Math.random() * TOYS.length)],
        });
        setPetMessage(`¡Toca el juguete para jugar con ${name}!`);
        startReactionMoment({ mood: 'happy', duration: 1300, fx: 'play' });
      }
    }
  }

  function handleFeedSnack(snack) {
    setPetMessage(
      `¡Ñam! A ${name} le encantó la ${snack.label.toLowerCase()}${snack.coins ? ` (+🪙 ${snack.coins})` : ''}.`
    );
    grantGentleReward({ xp: snack.xp, coins: snack.coins || 0, nextMoodState: 'happy' });
    startReactionMoment({ mood: 'great', duration: 1350, fx: 'pet' });
  }

  function handleTapToy() {
    const nextScore = playScore + 1;
    setPlayScore(nextScore);
    const leftPct = `${15 + Math.floor(Math.random() * 62)}%`;
    const topPct = `${12 + Math.floor(Math.random() * 52)}%`;
    const nextEmoji = TOYS[nextScore % TOYS.length];
    const earnedCoins = nextScore % 4 === 0 ? 1 : 0;

    setToyPos({ left: leftPct, top: topPct, emoji: nextEmoji });
    setPetMessage(
      earnedCoins
        ? `¡Qué buen rebote! (${nextScore} toques · +🪙 1)`
        : `¡Qué buen rebote! (${nextScore} toque${nextScore === 1 ? '' : 's'})`
    );

    toyBounce.setValue(0.75);
    Animated.spring(toyBounce, { toValue: 1.15, friction: 4, tension: 160, useNativeDriver: true }).start();

    if (nextScore % 5 === 0 || earnedCoins > 0) {
      grantGentleReward({
        xp: nextScore % 5 === 0 ? 1 : 0,
        coins: earnedCoins,
        nextMoodState: 'happy',
      });
    }
    startReactionMoment({ mood: nextScore % 2 === 0 ? 'great' : 'happy', duration: 1150, fx: 'play' });
  }

  async function quickComplete(habit) {
    if (!uid) return;
    try {
      const res = await api.logHabit(uid, habit.id, 'completed');
      if (res?.mimo) setMimo((prev) => ({ ...prev, ...res.mimo }));
      await refreshAll(uid);
    } catch (e) {
      Alert.alert('No se pudo guardar', e?.message || 'Intenta de nuevo.');
    }
  }

  const completedToday = (habits || []).filter((h) => h.status === 'completed').length;
  const habitsPct = habits?.length ? (completedToday / habits.length) * 100 : 0;
  const pending = (habits || []).filter((h) => h.status === 'pending');

  const currentLevel = Math.max(1, mimo?.level || 1);
  const neededXp = getXpRequiredForLevel(currentLevel);
  const currentXp = Math.min(neededXp, Math.max(0, mimo?.xp || 0));
  const xpPct = Math.min(100, (currentXp / neededXp) * 100);
  const displayedMood = tempMood || mimo?.mood_state;

  const particleTranslateY = particleFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -28],
  });
  const particleOpacity = particleFloat.interpolate({
    inputRange: [0, 0.75, 1],
    outputRange: [1, 0.85, 0],
  });

  const actions = [
    { key: 'play', label: 'Jugar', icon: 'football-outline' },
    { key: 'feed', label: 'Alimentar', icon: 'restaurant-outline' },
    { key: 'pet', label: 'Acariciar', icon: 'heart-outline' },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {offlineBanner && (
          <View style={[styles.offlineBanner, { backgroundColor: theme.cardPeach }]}>
            <Text style={styles.offlineText}>Modo sin conexión: mostrando tus datos guardados.</Text>
          </View>
        )}

        {/* Encabezado */}
        <View style={styles.topBar}>
          <View>
            <Text style={[styles.greeting, { color: theme.textMuted }]}>{greeting()}</Text>
            <Text style={[styles.mimoName, { color: theme.text }]}>{name} te está esperando</Text>
          </View>
          <TouchableOpacity
            style={[styles.coinsPill, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => navigation.navigate('Store')}
          >
            <Text style={{ fontSize: 16 }}>🪙</Text>
            <Text style={[styles.coinsText, { color: theme.text }]}>{mimo?.coins ?? 50}</Text>
          </TouchableOpacity>
        </View>

        {/* Rectángulo con color suave */}
        <View {...petPanResponder.panHandlers} style={styles.stageWrapper}>
          <View
            style={[
              styles.stageBox,
              {
                borderColor: theme.border,
                backgroundColor: currentStageColor.color,
              },
            ]}
          >
            {particles.map((p) => (
              <Animated.Text
                key={p.id}
                style={[
                  styles.particle,
                  {
                    left: p.left,
                    top: p.top,
                    opacity: particleOpacity,
                    transform: [{ translateY: particleTranslateY }],
                    zIndex: 3,
                  },
                ]}
              >
                {p.emoji}
              </Animated.Text>
            ))}

            <View style={{ zIndex: 2, alignItems: 'center', justifyContent: 'center' }}>
              <TouchableOpacity activeOpacity={0.95} onPress={() => triggerPetReaction(false)}>
                <PetStage
                  petId={mimo?.species}
                  mood={displayedMood}
                  accessory={mimo?.equipped_accessory}
                  decor={mimo?.equipped_decor}
                  isPetting={isPetting}
                  reactionKey={fxKey}
                  reactionMode={fxMode}
                  size={170}
                  styleKey={mimo?.style_key || 'classic'}
                  transparentBg={true}
                >
                  {activeMode === 'play' && (
                    <Animated.View
                      style={[
                        styles.toyFloating,
                        {
                          left: toyPos.left,
                          top: toyPos.top,
                          transform: [{ scale: toyBounce }],
                        },
                      ]}
                    >
                      <TouchableOpacity onPress={handleTapToy} hitSlop={12}>
                        <Text style={{ fontSize: 32 }}>{toyPos.emoji}</Text>
                      </TouchableOpacity>
                    </Animated.View>
                  )}
                </PetStage>
              </TouchableOpacity>
            </View>
          </View>

          {/* Selector de color para el rectángulo */}
          <View style={styles.colorRow}>
            {STAGE_COLORS.map((c) => {
              const active = c.key === stageColorKey;
              return (
                <TouchableOpacity
                  key={c.key}
                  onPress={() => handleSelectStageColor(c.key)}
                  style={[
                    styles.colorChip,
                    {
                      backgroundColor: active ? theme.cardMint : theme.card,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <View style={[styles.colorDot, { backgroundColor: c.color, borderColor: theme.border }]} />
                  <Text style={[styles.colorChipText, { color: theme.text }]}>{c.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.rubHint, { color: theme.textMuted }]}>
            {activeMode === 'play'
              ? `Jugando · Puntos: ${playScore}`
              : 'Toca o desliza sobre la mascota para acariciar'}
          </Text>
        </View>

        {/* Burbuja de apoyo */}
        <PetSupportBubble
          mimo={mimo}
          theme={theme}
          customPhrase={petMessage || mimoQuote}
          onCycle={handleCyclePhrase}
        />

        {/* Nivel */}
        <View style={styles.levelRow}>
          <Text style={[styles.levelText, { color: theme.primaryDark }]}>Nivel {currentLevel}</Text>
          <View style={[styles.track, { backgroundColor: theme.border }]}>
            <View style={[styles.fill, { width: `${Math.max(6, xpPct)}%`, backgroundColor: theme.primary }]} />
          </View>
          <Text style={[styles.xpText, { color: theme.textMuted }]}>
            {currentXp}/{neededXp}
          </Text>
        </View>

        {/* Acciones */}
        <View style={styles.actionsRow}>
          {actions.map((a) => {
            const isSelected = activeMode === a.key;
            return (
              <TouchableOpacity key={a.key} onPress={() => handleActionPress(a.key)} style={styles.actionItem}>
                <View
                  style={[
                    styles.actionCircle,
                    {
                      backgroundColor: isSelected ? theme.primary : theme.card,
                      borderColor: theme.primary,
                    },
                  ]}
                >
                  <Ionicons
                    name={a.icon}
                    size={22}
                    color={isSelected ? (theme.onPrimary || '#fff') : theme.primary}
                  />
                </View>
                <Text style={[styles.actionLabel, { color: theme.primary }]}>{a.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Bandeja rápida de snacks al elegir Alimentar */}
        {activeMode === 'feed' && (
          <View style={[styles.snackTray, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.snackTitle, { color: theme.textMuted }]}>
              Elige algo rico para {name}:
            </Text>
            <View style={styles.snackRow}>
              {SNACKS.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => handleFeedSnack(s)}
                  style={[styles.snackBtn, { backgroundColor: theme.bg, borderColor: theme.border }]}
                >
                  <Text style={{ fontSize: 26 }}>{s.emoji}</Text>
                  <Text style={[styles.snackLabel, { color: theme.text }]}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Hoy */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Hoy</Text>
        <View style={styles.tilesRow}>
          <TouchableOpacity
            onPress={() => navigation.navigate('CheckIn')}
            style={[
              styles.tile,
              { backgroundColor: theme.card, borderColor: checkIn ? success : theme.border },
            ]}
          >
            <Ionicons
              name={checkIn ? 'checkmark-circle' : 'heart-outline'}
              size={26}
              color={checkIn ? success : theme.primary}
            />
            <Text style={[styles.tileTitle, { color: theme.text }]}>
              {checkIn ? 'Check-in hecho' : '¿Cómo estás hoy?'}
            </Text>
            <Text style={[styles.tileSub, { color: theme.textMuted }]}>
              {checkIn ? `${MOOD_EMOJI[checkIn.mood] || ''} Toca para modificar` : 'Haz tu check-in'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Hábitos')}
            style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <Ionicons name="checkmark-done-outline" size={26} color={theme.primary} />
            <Text style={[styles.tileTitle, { color: theme.text }]}>
              {completedToday} de {habits?.length || 0}
            </Text>
            <Text style={[styles.tileSub, { color: theme.textMuted }]}>hábitos de hoy</Text>
            <View style={[styles.track, { backgroundColor: theme.border, flex: 0, width: '100%', height: 6 }]}>
              <View style={[styles.fill, { width: `${habitsPct}%`, backgroundColor: theme.primary }]} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Pendientes */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Pendientes de hoy</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Hábitos')}>
            <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 13 }}>Ver todos</Text>
          </TouchableOpacity>
        </View>

        {pending.length === 0 ? (
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            {habits?.length ? '¡Todo listo por hoy! 🎉' : 'Aún no tienes hábitos. Agrega uno en la pestaña Hábitos.'}
          </Text>
        ) : (
          pending.slice(0, 3).map((h) => (
            <TouchableOpacity
              key={h.id}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('HabitDetail', { habitId: h.id, date: todayStr() })}
              style={[styles.habitRow, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Ionicons name={h.icon || 'sparkles-outline'} size={22} color={theme.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.habitTitle, { color: theme.text }]}>{h.title}</Text>
                <Text style={[styles.habitSub, { color: theme.textMuted }]}>
                  {h.goal > 1 ? `${h.value}/${h.goal} ${h.unitPlural}` : h.subtitle}
                </Text>
              </View>
              <TouchableOpacity onPress={() => quickComplete(h)} hitSlop={10}>
                <Ionicons name="ellipse-outline" size={26} color={theme.border} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))
        )}

        {/* Espacio */}
        <TouchableOpacity
          onPress={() => navigation.navigate('Closet')}
          style={[styles.spaceBar, { backgroundColor: theme.card, borderColor: theme.primary }]}
        >
          <Ionicons name="color-palette-outline" size={20} color={theme.primary} />
          <Text style={[styles.spaceText, { color: theme.primary }]}>
            Closet y estilo de {name}.
          </Text>
          <Ionicons name="chevron-forward" size={18} color={theme.primary} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 14, paddingBottom: 40 },
  offlineBanner: { padding: 10, borderRadius: 14 },
  offlineText: { fontSize: 12, fontWeight: '700', color: '#7A4924', textAlign: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  greeting: { fontSize: 13 },
  mimoName: { fontSize: 19, fontWeight: '800', maxWidth: 240 },
  coinsPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1,
  },
  coinsText: { fontSize: 15, fontWeight: '800' },
  stageWrapper: { alignItems: 'center', gap: 8 },
  stageBox: {
    width: '100%',
    minHeight: 240,
    borderRadius: 28,
    borderWidth: 1.5,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  particle: {
    position: 'absolute',
    fontSize: 20,
    pointerEvents: 'none',
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
  },
  colorChipText: { fontSize: 11.5, fontWeight: '700' },
  rubHint: { fontSize: 11.5, fontStyle: 'italic' },
  toyFloating: { position: 'absolute', zIndex: 15 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  levelText: { fontSize: 14, fontWeight: '800' },
  track: { flex: 1, height: 10, borderRadius: 10, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 10 },
  xpText: { fontSize: 12, fontWeight: '700', color: '#999' },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  actionItem: { alignItems: 'center', gap: 6 },
  actionCircle: {
    width: 56, height: 56, borderRadius: 28, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  actionLabel: { fontSize: 12, fontWeight: '700' },
  snackTray: { borderRadius: 18, borderWidth: 1.5, padding: 12, gap: 8 },
  snackTitle: { fontSize: 12.5, fontWeight: '700' },
  snackRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  snackBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4,
    borderRadius: 14, borderWidth: 1, gap: 4,
  },
  snackLabel: { fontSize: 11.5, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginTop: 4 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tilesRow: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, borderRadius: 18, borderWidth: 1.5, padding: 14, gap: 4 },
  tileTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  tileSub: { fontSize: 12, marginBottom: 4 },
  empty: { fontSize: 13, textAlign: 'center', paddingVertical: 6 },
  habitRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 16, borderWidth: 1.5, padding: 14,
  },
  habitTitle: { fontSize: 15, fontWeight: '700' },
  habitSub: { fontSize: 12, marginTop: 1 },
  spaceBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 16, borderWidth: 1.5, padding: 14, marginTop: 4,
  },
  spaceText: { flex: 1, fontSize: 14, fontWeight: '700' },
});