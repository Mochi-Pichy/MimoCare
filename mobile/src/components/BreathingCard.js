import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Animated, Easing, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import PetAvatar from './PetAvatar';

const INHALE = 4500;
const EXHALE = 6500;
const CYCLE = INHALE + EXHALE;
const TOTAL = 120000; // 2 minutos

export default function BreathingCard({ petId, mood = 'calm' }) {
  const { theme } = useApp();
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const scale = useRef(new Animated.Value(1)).current;

  const finished = elapsed >= TOTAL;
  const phase = elapsed % CYCLE < INHALE ? 'in' : 'out';

  // Cronómetro
  useEffect(() => {
    if (!running) return undefined;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = now - last;
      last = now;
      setElapsed((e) => Math.min(TOTAL, e + dt));
    }, 200);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (elapsed >= TOTAL) setRunning(false);
  }, [elapsed]);

  // La mascota respira con el ritmo
  useEffect(() => {
    if (!running) {
      scale.stopAnimation();
      if (finished) {
        Animated.timing(scale, { toValue: 1, duration: 400, useNativeDriver: true }).start();
      }
      return;
    }
    const pos = elapsed % CYCLE;
    const remaining = phase === 'in' ? INHALE - pos : CYCLE - pos;
    Animated.timing(scale, {
      toValue: phase === 'in' ? 1.18 : 1,
      duration: Math.max(200, remaining),
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    }).start();
  }, [running, phase]);

  function handlePress() {
    if (finished) {
      setElapsed(0);
      setRunning(true);
    } else {
      setRunning((r) => !r);
    }
  }

  const left = Math.ceil((TOTAL - elapsed) / 1000);
  const clock = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  const buttonLabel = running ? 'Pausar' : finished ? 'Repetir' : elapsed > 0 ? 'Continuar' : 'Inicia';
  const message = running
    ? phase === 'in' ? 'Inhala suave...' : 'Exhala despacio...'
    : finished ? '¡Bien hecho!' : 'Cuando quieras, presiona Inicia';
  const activeIn = running && phase === 'in';
  const activeOut = running && phase === 'out';

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.primary }]}>Respiración</Text>
        <Text style={[styles.title, { color: theme.primary }]}>2 minutos</Text>
      </View>

      <View style={styles.row}>
        <Text style={[styles.side, { color: activeIn ? theme.primary : theme.textMuted, fontWeight: activeIn ? '800' : '600' }]}>
          Inhala{'\n'}4,5 s
        </Text>

        <View style={styles.center}>
          <View style={[styles.circle, { backgroundColor: theme.accentLilac }]}>
            <Animated.View style={{ transform: [{ scale }] }}>
              <PetAvatar petId={petId} mood={mood} size={84} animated={false} circle={false} />
            </Animated.View>
          </View>
          <Text style={[styles.clock, { color: theme.text }]}>{clock}</Text>
        </View>

        <Text style={[styles.side, { color: activeOut ? theme.primary : theme.textMuted, fontWeight: activeOut ? '800' : '600' }]}>
          Exhala{'\n'}6,5 s
        </Text>
      </View>

      <Text style={[styles.message, { color: theme.text }]}>{message}</Text>

      <TouchableOpacity
        onPress={handlePress}
        style={[styles.button, { backgroundColor: theme.primary }]}
      >
        <Text style={[styles.buttonText, { color: theme.onPrimary || '#fff' }]}>{buttonLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1.5, padding: 14, gap: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 13, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  side: { width: 64, fontSize: 12, textAlign: 'center' },
  center: { alignItems: 'center', gap: 6 },
  circle: { width: 124, height: 124, borderRadius: 62, alignItems: 'center', justifyContent: 'center' },
  clock: { fontSize: 18, fontWeight: '800' },
  message: { textAlign: 'center', fontSize: 14, fontWeight: '600' },
  button: { alignSelf: 'center', borderRadius: 22, paddingVertical: 10, paddingHorizontal: 36 },
  buttonText: { fontSize: 14, fontWeight: '700' },
});