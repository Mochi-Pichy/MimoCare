import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useApp } from '../context/AppContext';
import MimoAvatar from '../components/MimoAvatar';

const PHASES = [
  { label: 'Inhala suave...', seconds: 4 },
  { label: 'Sostén un momento...', seconds: 4 },
  { label: 'Exhala despacio...', seconds: 6 },
];

export default function BreathingScreen({ navigation }) {
  const { theme, mimo } = useApp();
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [count, setCount] = useState(PHASES[0].seconds);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setCount((prev) => {
        if (prev > 1) return prev - 1;
        const nextIdx = (phaseIdx + 1) % PHASES.length;
        setPhaseIdx(nextIdx);
        return PHASES[nextIdx].seconds;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, phaseIdx]);

  const current = PHASES[phaseIdx];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.title, { color: theme.text }]}>Pausa de respiración</Text>
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>Solo un minuto para volver a tu centro</Text>

      <View style={[styles.circle, { backgroundColor: theme.cardMint }]}>
        <MimoAvatar species={mimo.species} mood="calm" accessory={mimo.equipped_accessory} size={90} />
        <Text style={[styles.counter, { color: theme.primaryDark }]}>{count}s</Text>
      </View>

      <Text style={[styles.phaseText, { color: theme.text }]}>{current.label}</Text>

      <TouchableOpacity
        style={[styles.btn, { backgroundColor: theme.accentMint }]}
        onPress={() => setRunning(!running)}
      >
        <Text style={[styles.btnText, { color: theme.text }]}>{running ? 'Pausar' : 'Continuar'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={{ color: theme.textMuted, fontWeight: '700' }}>Terminar pausa</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18 },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 14 },
  circle: { width: 210, height: 210, borderRadius: 105, alignItems: 'center', justifyContent: 'center', gap: 6 },
  counter: { fontSize: 24, fontWeight: '800' },
  phaseText: { fontSize: 20, fontWeight: '700' },
  btn: { width: '100%', borderRadius: 24, paddingVertical: 15, alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
});