import React from 'react';
import { Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import BreathingCard from '../components/BreathingCard';

export default function BreathingScreen({ navigation }) {
  const { theme, mimo } = useApp();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.primary }]}>Pausa de respiración</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Solo un par de minutos para volver a tu centro
        </Text>

        <BreathingCard petId={mimo.species} mood="calm" />

        <Text style={[styles.note, { color: theme.textMuted }]}>
          Si te incomoda, regresa a tu respiración normal.
        </Text>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.end}>
          <Text style={{ color: theme.primary, fontWeight: '700' }}>Terminar pausa</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, gap: 16 },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 14 },
  note: { fontSize: 12, textAlign: 'center', fontStyle: 'italic' },
  end: { alignItems: 'center', paddingVertical: 10 },
});