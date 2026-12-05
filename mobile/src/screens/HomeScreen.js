import React, { useCallback, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import PetStage from '../components/PetStage';
import { getTouchReaction } from '../utils/mimoPhrases';
import PetSupportBubble from '../components/PetSupportBubble';

const XP_PER_LEVEL = 200;
const MOOD_EMOJI = { angry: '😡', cry: '😭', sad: '😞', neutral: '😐', happy: '🙂', great: '😄' };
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
  const [petMessage, setPetMessage] = useState('');
  const [isPetting, setIsPetting] = useState(false);
  const [particles, setParticles] = useState([]);
  const [checkIn, setCheckIn] = useState(null);

  const floatAnim = useRef(new Animated.Value(0)).current;
  const name = mimo.name || 'MIMO';
  const success = theme.success || theme.primary;

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      refreshAll(userId);
      api.getCheckIn(userId).then(setCheckIn).catch(() => {});
    }, [userId])
  );

  function spawnParticles(emojis) {
    const idBase = Date.now();
    const pick = () => emojis[Math.floor(Math.random() * emojis.length)];
    setParticles([
      { id: `${idBase}-1`, emoji: pick(), left: '18%', top: '45%' },
      { id: `${idBase}-2`, emoji: pick(), left: '74%', top: '40%' },
      { id: `${idBase}-3`, emoji: pick(), left: '46%', top: '12%' },
    ]);
    floatAnim.setValue(0);
    Animated.timing(floatAnim, { toValue: 1, duration: 1000, useNativeDriver: true }).start(() =>
      setParticles([])
    );
  }

  function react(kind) {
    let text;
    let emojis = ['🩷', '✨', '🌸'];
    if (kind === 'pet') {
      text = getTouchReaction(name).text;
    } else if (kind === 'play') {
      text = `¡${name} quiere jugar contigo!`;
      emojis = ['⚽', '✨', '🎾'];
    } else {
      text = `¡Ñam! ${name} disfrutó la comida`;
      emojis = ['🍎', '🥕', '✨'];
    }
    setIsPetting(true);
    setPetMessage(text);
    spawnParticles(emojis);
    setTimeout(() => setIsPetting(false), 1500);
  }

  async function quickComplete(habit) {
    try {
      const res = await api.logHabit(userId, habit.id, 'completed');
      if (res?.mimo) setMimo(res.mimo);
      refreshAll(userId);
    } catch (e) {
      Alert.alert('No se pudo guardar', e.message);
    }
  }

  const completedToday = habits.filter((h) => h.status === 'completed').length;
  const habitsPct = habits.length ? (completedToday / habits.length) * 100 : 0;
  const pending = habits.filter((h) => h.status === 'pending');
  const xpPct = Math.min(100, ((mimo.xp || 0) / XP_PER_LEVEL) * 100);

  const particleTranslateY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -34] });
  const particleOpacity = floatAnim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.85, 0] });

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
            <Text style={[styles.coinsText, { color: theme.text }]}>{mimo.coins ?? 50}</Text>
          </TouchableOpacity>
        </View>

        {/* Mascota */}
        <TouchableOpacity activeOpacity={0.95} onPress={() => react('pet')}>
          <PetStage
            petId={mimo.species}
            mood={mimo.mood_state}
            accessory={mimo.equipped_accessory}
            decor={mimo.equipped_decor}
            isPetting={isPetting}
            size={170}
            styleKey={mimo.style_key || 'classic'}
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
                  },
                ]}
              >
                {p.emoji}
              </Animated.Text>
            ))}
          </PetStage>
        </TouchableOpacity>

        {/* Burbuja de apoyo */}
        <PetSupportBubble
          mimo={mimo}
          theme={theme}
          customPhrase={petMessage || mimoQuote}
          onCycle={() => setPetMessage('')}
        />

        {/* Nivel */}
        <View style={styles.levelRow}>
          <Text style={[styles.levelText, { color: theme.primaryDark }]}>Nivel {mimo.level || 1}</Text>
          <View style={[styles.track, { backgroundColor: theme.border }]}>
            <View style={[styles.fill, { width: `${Math.max(6, xpPct)}%`, backgroundColor: theme.primary }]} />
          </View>
          <Text style={[styles.xpText, { color: theme.textMuted }]}>
            {mimo.xp || 0}/{XP_PER_LEVEL}
          </Text>
        </View>

        {/* Acciones */}
        <View style={styles.actionsRow}>
          {actions.map((a) => (
            <TouchableOpacity key={a.key} onPress={() => react(a.key)} style={styles.actionItem}>
              <View style={[styles.actionCircle, { backgroundColor: theme.card, borderColor: theme.primary }]}>
                <Ionicons name={a.icon} size={22} color={theme.primary} />
              </View>
              <Text style={[styles.actionLabel, { color: theme.primary }]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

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
              {completedToday} de {habits.length}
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
            {habits.length ? '¡Todo listo por hoy! 🎉' : 'Aún no tienes hábitos. Agrega uno en la pestaña Hábitos.'}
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
  particle: { position: 'absolute', fontSize: 22, zIndex: 10 },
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