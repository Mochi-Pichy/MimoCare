import React, { useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import MimoAvatar from '../components/MimoAvatar';

const LABELS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function StatsScreen() {
  const { theme, userId, stats, mimo, refreshAll } = useApp();

  useFocusEffect(
    useCallback(() => {
      if (userId) refreshAll(userId);
    }, [userId])
  );

  const bars = LABELS.map((day, i) => {
    const entry = stats.dailyBreakdown?.[i];
    const val = entry ? Math.min(100, entry.completed * 33) : 15;
    return { day, val };
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.kicker, { color: theme.primaryDark }]}>TU PROGRESO SUAVE</Text>
        <Text style={[styles.title, { color: theme.text }]}>Estadísticas</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Cada registro es un momento de cuidado, no una meta obligatoria.
        </Text>

        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.kpiNum, { color: theme.primaryDark }]}>{stats.careMoments ?? 0}</Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Momentos de cuidado</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.kpiNum, { color: theme.text }]}>{stats.percentage ?? 0}%</Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Ritmo semanal</Text>
          </View>
        </View>

        <View style={[styles.chartCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.chartTitle, { color: theme.text }]}>Actividad de la semana</Text>
          <View style={styles.barsRow}>
            {bars.map((b, idx) => (
              <View key={`${b.day}-${idx}`} style={styles.barCol}>
                <View style={styles.barBg}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${Math.max(12, b.val)}%`,
                        backgroundColor: b.val > 40 ? theme.primary : theme.accentMint,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barDay, { color: theme.textMuted }]}>{b.day}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.companionCard, { backgroundColor: theme.cardMint }]}>
          <MimoAvatar species={mimo.species} mood={mimo.mood_state} accessory={mimo.equipped_accessory} size={74} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.compTitle, { color: theme.primaryDark }]}>Una semana en compañía</Text>
            <Text style={[styles.compText, { color: theme.text }]}>
              {mimo.name} está en nivel {mimo.level || 1} y sigue acompañándote sin importar cómo haya estado tu energía.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 14 },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  title: { fontSize: 28, fontWeight: '800' },
  subtitle: { fontSize: 14 },
  kpiRow: { flexDirection: 'row', gap: 12 },
  kpiCard: { flex: 1, borderRadius: 20, padding: 18 },
  kpiNum: { fontSize: 26, fontWeight: '800' },
  kpiLabel: { fontSize: 12, marginTop: 4 },
  chartCard: { borderRadius: 22, padding: 18 },
  chartTitle: { fontSize: 16, fontWeight: '800', marginBottom: 14 },
  barsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 130 },
  barCol: { alignItems: 'center', gap: 6 },
  barBg: { width: 22, height: 100, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.06)', justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 10 },
  barDay: { fontSize: 12, fontWeight: '700' },
  companionCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, padding: 16, gap: 12 },
  compTitle: { fontSize: 15, fontWeight: '800' },
  compText: { fontSize: 13, lineHeight: 18, marginTop: 2 },
});