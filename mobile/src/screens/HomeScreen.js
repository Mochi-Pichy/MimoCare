import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Animated,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import MimoAvatar from '../components/MimoAvatar';
import { getTouchReaction } from '../utils/mimoPhrases';

const PARTICLE_CHOICES = ['🩷', '✨', '🌸'];

export default function HomeScreen({ navigation }) {
  const { theme, userId, mimo, mimoQuote, habits, offlineBanner, refreshAll } = useApp();
  const [petMessage, setPetMessage] = useState('');
  const [isPetting, setIsPetting] = useState(false);
  const [particles, setParticles] = useState([]);

  const floatAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      if (userId) refreshAll(userId);
    }, [userId])
  );

  function spawnParticles() {
    const idBase = Date.now();
    const batch = [
      {
        id: `${idBase}-1`,
        emoji: PARTICLE_CHOICES[Math.floor(Math.random() * PARTICLE_CHOICES.length)],
        left: 24,
        top: 18,
      },
      {
        id: `${idBase}-2`,
        emoji: PARTICLE_CHOICES[Math.floor(Math.random() * PARTICLE_CHOICES.length)],
        left: 112,
        top: 12,
      },
      {
        id: `${idBase}-3`,
        emoji: PARTICLE_CHOICES[Math.floor(Math.random() * PARTICLE_CHOICES.length)],
        left: 68,
        top: -4,
      },
    ];
    setParticles(batch);

    floatAnim.setValue(0);
    Animated.timing(floatAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start(() => {
      setParticles([]);
    });
  }

  function handlePetMimo() {
    const reaction = getTouchReaction(mimo.name || 'MIMO');
    setIsPetting(true);
    setPetMessage(reaction.text);
    spawnParticles();

    setTimeout(() => {
      setIsPetting(false);
    }, 1500);
  }

  const completedToday = habits.filter((h) => h.status === 'completed').length;
  const xpProgress = Math.min(100, ((mimo.xp || 0) % 100));

  const particleTranslateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -34],
  });

  const particleOpacity = floatAnim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [1, 0.85, 0],
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {offlineBanner && (
          <View style={[styles.offlineBanner, { backgroundColor: theme.cardPeach }]}>
            <Text style={styles.offlineText}>Modo sin conexión: mostrando tus datos guardados.</Text>
          </View>
        )}

        <View style={styles.topBar}>
          <View>
            <Text style={[styles.greeting, { color: theme.textMuted }]}>Hola, bienvenida</Text>
            <Text style={[styles.mimoName, { color: theme.text }]}>{mimo.name || 'MIMO'}</Text>
          </View>

          <TouchableOpacity
            style={[styles.coinsPill, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => navigation.navigate('Store')}
          >
            <Text style={{ fontSize: 16 }}>🪙</Text>
            <Text style={[styles.coinsText, { color: theme.text }]}>{mimo.coins ?? 50}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.stage}>
          <Text style={[styles.tapHint, { color: theme.textMuted }]}>
            Toca a {mimo.name || 'MIMO'} para darle un apapacho
          </Text>

          <TouchableOpacity activeOpacity={0.92} onPress={handlePetMimo} style={styles.avatarTouchable}>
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

            <MimoAvatar
              species={mimo.species}
              mood={mimo.mood_state}
              accessory={mimo.equipped_accessory}
              styleKey={mimo.style_key || 'classic'}
              isPetting={isPetting}
              size={160}
            />

            <View style={[styles.groundShadow, { backgroundColor: theme.border }]} />
          </TouchableOpacity>

          {!!petMessage && (
            <Text style={[styles.petBubble, { color: theme.primaryDark }]}>{petMessage}</Text>
          )}

          <Text style={[styles.quoteText, { color: theme.text }]}>“{mimoQuote}”</Text>
        </View>

        <View style={[styles.levelBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.levelHeader}>
            <Text style={[styles.levelBadge, { color: theme.primaryDark }]}>Nivel {mimo.level || 1}</Text>
            <Text style={[styles.xpLabel, { color: theme.textMuted }]}>{mimo.xp || 0} EXP</Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.max(8, xpProgress)}%`, backgroundColor: theme.primary },
              ]}
            />
          </View>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: theme.cardMint }]}
            onPress={() => navigation.navigate('CheckIn')}
          >
            <Ionicons name="heart-outline" size={22} color={theme.primaryDark} />
            <Text style={[styles.actionTitle, { color: theme.text }]}>¿Cómo te sientes hoy?</Text>
            <Text style={[styles.actionSub, { color: theme.textMuted }]}>Registra tu ánimo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: theme.cardPeach }]}
            onPress={() => navigation.navigate('Habits')}
          >
            <Ionicons name="checkmark-done-outline" size={22} color="#B5652E" />
            <Text style={[styles.actionTitle, { color: theme.text }]}>
              {completedToday}/{habits.length} hábitos
            </Text>
            <Text style={[styles.actionSub, { color: theme.textMuted }]}>A tu propio ritmo</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.storeBar, { backgroundColor: theme.card, borderColor: theme.border }]}
          onPress={() => navigation.navigate('Store')}
        >
          <Ionicons name="shirt-outline" size={20} color={theme.primaryDark} />
          <Text style={[styles.storeText, { color: theme.text }]}>
            Vestir y dar estilo a {mimo.name || 'MIMO'}
          </Text>
          <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 16 },
  offlineBanner: { padding: 10, borderRadius: 14 },
  offlineText: { fontSize: 12, fontWeight: '700', color: '#7A4924', textAlign: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 13 },
  mimoName: { fontSize: 24, fontWeight: '800' },
  coinsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  coinsText: { fontSize: 15, fontWeight: '800' },
  stage: { alignItems: 'center', paddingVertical: 8, gap: 8 },
  tapHint: { fontSize: 12, fontWeight: '600' },
  avatarTouchable: { alignItems: 'center', justifyContent: 'center', marginVertical: 4, width: 160 },
  particle: {
    position: 'absolute',
    fontSize: 20,
    zIndex: 10,
  },
  groundShadow: {
    width: 96,
    height: 14,
    borderRadius: 50,
    marginTop: 6,
    opacity: 0.45,
  },
  petBubble: { fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 2 },
  quoteText: {
    fontSize: 15,
    fontWeight: '600',
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  levelBox: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 8 },
  levelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  levelBadge: { fontSize: 14, fontWeight: '800' },
  xpLabel: { fontSize: 12, fontWeight: '700' },
  progressTrack: {
    height: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.08)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 10 },
  actionsRow: { flexDirection: 'row', gap: 12 },
  actionCard: { flex: 1, borderRadius: 20, padding: 14, gap: 4 },
  actionTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  actionSub: { fontSize: 12 },
  storeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  storeText: { flex: 1, fontSize: 14, fontWeight: '700' },
});