import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

const MOODS = [
  { key: 'angry', emoji: '😡' },
  { key: 'cry', emoji: '😭' },
  { key: 'sad', emoji: '😞' },
  { key: 'neutral', emoji: '😐' },
  { key: 'happy', emoji: '🙂' },
  { key: 'great', emoji: '😄' },
];

export default function StatsScreen() {
  const { theme, userId } = useApp();
  const [period, setPeriod] = useState('week');
  const [offset, setOffset] = useState(0);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const uid = userId || api.getCurrentUserId?.();
  const onPrimary = theme.onPrimary || '#fff';

  useFocusEffect(
    useCallback(() => {
      if (!uid) return undefined;
      let active = true;
      setLoading(true);
      api.getReport(uid, { period, offset })
        .then((data) => {
          if (active) setReport(data);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [uid, period, offset])
  );

  function changePeriod(p) {
    setPeriod(p);
    setOffset(0);
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: theme.primary }]}>Estadísticas</Text>

        {/* Semanal / Mensual */}
        <View style={styles.periodRow}>
          {[
            { k: 'week', l: 'Semanal' },
            { k: 'month', l: 'Mensual' },
          ].map((p) => {
            const on = period === p.k;
            return (
              <TouchableOpacity
                key={p.k}
                onPress={() => changePeriod(p.k)}
                style={[
                  styles.periodBtn,
                  { backgroundColor: on ? theme.primary : theme.card, borderColor: on ? theme.primary : theme.border },
                ]}
              >
                <Text style={{ color: on ? onPrimary : theme.primary, fontWeight: '700' }}>{p.l}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Rango */}
        <View style={styles.rangeRow}>
          <TouchableOpacity onPress={() => setOffset((o) => o + 1)} hitSlop={12}>
            <Ionicons name="chevron-back" size={22} color={theme.primary} />
          </TouchableOpacity>
          <Text style={[styles.rangeText, { color: theme.text }]}>{report ? report.label : '...'}</Text>
          <TouchableOpacity onPress={() => setOffset((o) => Math.max(0, o - 1))} disabled={offset === 0} hitSlop={12}>
            <Ionicons name="chevron-forward" size={22} color={offset === 0 ? theme.border : theme.primary} />
          </TouchableOpacity>
        </View>

        {!report ? (
          <ActivityIndicator color={theme.primary} style={{ marginTop: 30 }} />
        ) : (
          <>
            {/* Gráfica */}
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, opacity: loading ? 0.6 : 1 }]}>
              <View style={styles.chartHead}>
                <Text style={[styles.pct, { color: theme.primary }]}>{report.percentage}%</Text>
                <Text style={[styles.chartSub, { color: theme.primary }]}>
                  {report.completed} de {report.scheduled} hábitos
                </Text>
              </View>
              <View style={styles.barsRow}>
                {(report.bars || []).map((b, i) => {
                  const h = b.future ? 6 : Math.max(6, b.pct);
                  return (
                    <View key={i} style={styles.barCol}>
                      <View style={[styles.barBg, { backgroundColor: theme.selectedBg || theme.border }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height: `${h}%`,
                              backgroundColor: b.isToday ? theme.primary : theme.accentLilac,
                              opacity: b.future ? 0.4 : 1,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          styles.barLabel,
                          { color: b.isToday ? theme.primary : theme.textMuted, fontWeight: b.isToday ? '800' : '600' },
                        ]}
                      >
                        {b.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Ánimo */}
            <Text style={[styles.section, { color: theme.text }]}>Así te has sentido</Text>
            <View style={[styles.card, styles.moodsRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
              {MOODS.map((m) => (
                <View key={m.key} style={styles.moodCol}>
                  <Text style={{ fontSize: 26 }}>{m.emoji}</Text>
                  <Text style={[styles.moodCount, { color: theme.text }]}>{report.moods?.[m.key] || 0}</Text>
                </View>
              ))}
            </View>

            {/* Racha */}
            <Text style={[styles.section, { color: theme.text }]}>Logro</Text>
            <View style={[styles.card, styles.streakCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={{ fontSize: 52 }}>🔥</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.streakTitle, { color: theme.primary }]}>
                  {report.streak > 0
                    ? `Racha de ${report.streak} ${report.streak === 1 ? 'día' : 'días'} siguiendo tus hábitos`
                    : 'Empieza tu racha hoy'}
                </Text>
                <Text style={[styles.streakSub, { color: theme.textMuted }]}>
                  Recuerda que puedes tomar un día de descanso a la semana.
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 12, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800' },
  periodRow: { flexDirection: 'row', gap: 10 },
  periodBtn: { flex: 1, borderRadius: 16, borderWidth: 1.5, paddingVertical: 10, alignItems: 'center' },
  rangeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  rangeText: { fontSize: 15, fontWeight: '700', minWidth: 140, textAlign: 'center' },
  card: { borderRadius: 18, borderWidth: 1.5, padding: 14 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  pct: { fontSize: 20, fontWeight: '800' },
  chartSub: { fontSize: 13, fontWeight: '700' },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', height: 150 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barBg: { width: '60%', maxWidth: 30, height: 120, borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 8 },
  barLabel: { fontSize: 12 },
  section: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  moodsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  moodCol: { alignItems: 'center', gap: 4, flex: 1 },
  moodCount: { fontSize: 14, fontWeight: '800' },
  streakCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  streakTitle: { fontSize: 16, fontWeight: '800' },
  streakSub: { fontSize: 12, marginTop: 4 },
});