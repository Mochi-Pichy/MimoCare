import React, { useCallback, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import PetAvatar from '../components/PetAvatar';
import { getTouchReaction } from '../utils/mimoPhrases';

const XP_PER_LEVEL = 200;

export default function HomeScreen({ navigation }) {
  const { theme, userId, mimo, mimoQuote, habits, offlineBanner, refreshAll } = useApp();
  const [petMessage, setPetMessage] = useState('');
  const [isPetting, setIsPetting] = useState(false);
  const [particles, setParticles] = useState([]);

  const floatAnim = useRef(new Animated.Value(0)).current;
  const name = mimo.name || 'MIMO';

  useFocusEffect(
    useCallback(() => {
      if (userId) refreshAll(userId);
    }, [userId])
  );

  function spawnParticles(emojis) {
    const idBase = Date.now();
    const pick = () => emojis[Math.floor(Math.random() * emojis.length)];
    setParticles([
      { id: `${idBase}-1`, emoji: pick(), left: 10, top: 30 },
      { id: `${idBase}-2`, emoji: pick(), left: 140, top: 24 },
      { id: `${idBase}-3`, emoji: pick(), left: 78, top: 0 },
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

  const completedToday = habits.filter((h) => h.status === 'completed').length;
  const habitsPct = habits.length ? (completedToday / habits.length) * 100 : 0;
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
            <Text style={[styles.greeting, { color: theme.textMuted }]}>¡Hola!</Text>
            <Text style={[styles.mimoName, { color: theme.text }]}>{name}</Text>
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
        <View style={styles.stage}>
          <TouchableOpacity activeOpacity={0.92} onPress={() => react('pet')} style={styles.avatarTouchable}>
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
            <PetAvatar
              petId={mimo.species}
              mood={mimo.mood_state}
              accessory={mimo.equipped_accessory}
              styleKey={mimo.style_key || 'classic'}
              isPetting={isPetting}
              size={170}
            />
          </TouchableOpacity>

          {!!petMessage && (
            <Text style={[styles.petBubble, { color: theme.primaryDark }]}>{petMessage}</Text>
          )}
          <Text style={[styles.quoteText, { color: theme.text }]}>“{mimoQuote}”</Text>
        </View>

        {/* Jugar / Alimentar / Acariciar */}
        <View style={styles.actionsRow}>
          {actions.map((a) => (
            <TouchableOpacity
              key={a.key}
              onPress={() => react(a.key)}
              style={[styles.actionPill, { backgroundColor: theme.card, borderColor: theme.primary }]}
            >
              <Ionicons name={a.icon} size={16} color={theme.primary} />
              <Text style={[styles.actionLabel, { color: theme.primary }]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Nivel */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: theme.primaryDark }]}>Nivel {mimo.level || 1}</Text>
            <Text style={[styles.cardSub, { color: theme.textMuted }]}>
              {mimo.xp || 0}/{XP_PER_LEVEL} EXP
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: theme.border }]}>
            <View style={[styles.fill, { width: `${Math.max(6, xpPct)}%`, backgroundColor: theme.primary }]} />
          </View>
        </View>

        {/* Espacio de Mimo */}
        <TouchableOpacity
          onPress={() => navigation.navigate('Store')}
          style={[styles.wideButton, { backgroundColor: theme.card, borderColor: theme.primary }]}
        >
          <Text style={[styles.wideButtonText, { color: theme.primary }]}>Espacio de {name}</Text>
        </TouchableOpacity>

        {/* Check-in */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>¿Cómo estás hoy?</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('CheckIn')}
          style={[styles.wideButton, { backgroundColor: theme.card, borderColor: theme.primary }]}
        >
          <Text style={[styles.wideButtonText, { color: theme.primary }]}>Hacer Check-In</Text>
        </TouchableOpacity>

        {/* Estadísticas de hoy */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Tus estadísticas de hoy</Text>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Hábitos')}
          style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <View style={[styles.track, { backgroundColor: theme.border }]}>
            <View style={[styles.fill, { width: `${habitsPct}%`, backgroundColor: theme.primary }]} />
          </View>
          <Text style={[styles.cardSub, { color: theme.textMuted, textAlign: 'center', marginTop: 8 }]}>
            {completedToday} de {habits.length} completados
          </Text>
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
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 13 },
  mimoName: { fontSize: 24, fontWeight: '800' },
  coinsPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1,
  },
  coinsText: { fontSize: 15, fontWeight: '800' },
  stage: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  avatarTouchable: { alignItems: 'center', justifyContent: 'center', width: 170 },
  particle: { position: 'absolute', fontSize: 20, zIndex: 10 },
  petBubble: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  quoteText: {
    fontSize: 14, fontWeight: '600', fontStyle: 'italic',
    textAlign: 'center', lineHeight: 21, paddingHorizontal: 10,
  },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  actionPill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: 16, borderWidth: 1.5,
  },
  actionLabel: { fontSize: 13, fontWeight: '700' },
  card: { borderRadius: 18, borderWidth: 1.5, padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  cardSub: { fontSize: 12, fontWeight: '600' },
  track: { height: 10, borderRadius: 10, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 10 },
  wideButton: { borderRadius: 16, borderWidth: 1.5, paddingVertical: 13, alignItems: 'center' },
  wideButtonText: { fontSize: 14, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '700', textAlign: 'center', marginTop: 6 },
});