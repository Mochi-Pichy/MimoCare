import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Alert, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const pad = (n) => String(n).padStart(2, '0');
const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function HabitDetailScreen({ navigation, route }) {
  const { habitId, date } = route.params;
  const { theme, userId, setMimo, refreshAll } = useApp();
  const isToday = date === toStr(new Date());
  const success = theme.success || theme.primary;
  const onPrimary = theme.onPrimary || '#fff';

  const [habit, setHabit] = useState(null);
  const [value, setValue] = useState(0);
  const [goal, setGoal] = useState(1);
  const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [skipped, setSkipped] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    api.getHabits(userId, date)
      .then((list) => {
        if (!alive) return;
        const h = list.find((x) => x.id === habitId);
        if (!h) { navigation.goBack(); return; }
        setHabit(h);
        setValue(h.value);
        setGoal(h.goal);
        setDays(h.days);
        setSkipped(h.status === 'skipped');
      })
      .catch((e) => {
        Alert.alert('No se pudo cargar', e.message);
        navigation.goBack();
      });
    return () => { alive = false; };
  }, []);

  if (!habit) {
    return (
      <SafeAreaView style={[styles.container, styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.primary} />
      </SafeAreaView>
    );
  }

  const lbl = (n) => (n === 1 ? habit.unit : habit.unitPlural);
  const reached = value >= goal;
  const sameDays =
    days.length === habit.days.length && days.every((d) => habit.days.includes(d));
  const settingsChanged = goal !== habit.goal || !sameDays;

  async function persistSettings() {
    if (!settingsChanged) return;
    await api.updateHabit(userId, habitId, { goal, days });
    setHabit((h) => ({ ...h, goal, days }));
  }

  async function changeValue(delta) {
    if (!isToday || busy) return;
    const next = Math.max(0, value + delta);
    if (next === value) return;
    const prev = value;
    setValue(next);
    setSkipped(false);
    setBusy(true);
    try {
      await persistSettings();
      const res = await api.logProgress(userId, habitId, next, date);
      if (res?.mimo) setMimo(res.mimo);
      refreshAll(userId);
    } catch (e) {
      setValue(prev);
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setBusy(false);
    }
  }

  function adjustGoal(delta) {
    setGoal((g) => Math.min(999, Math.max(habit.step, g + delta * habit.step)));
  }

  function toggleDay(i) {
    setDays((prev) => {
      if (prev.includes(i)) return prev.length > 1 ? prev.filter((d) => d !== i) : prev;
      return [...prev, i].sort();
    });
  }

  async function handleSave() {
    setBusy(true);
    try {
      const goalChanged = goal !== habit.goal;
      await persistSettings();
      if (goalChanged && isToday && value > 0) {
        const res = await api.logProgress(userId, habitId, value, date);
        if (res?.mimo) setMimo(res.mimo);
      }
      await refreshAll(userId);
      navigation.goBack();
    } catch (e) {
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSkip() {
    setBusy(true);
    try {
      await api.logHabit(userId, habitId, skipped ? 'pending' : 'skipped', date);
      await refreshAll(userId);
      navigation.goBack();
    } catch (e) {
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Encabezado */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
            <Ionicons name="chevron-back" size={26} color={theme.primary} />
          </TouchableOpacity>
          <Text style={[styles.kicker, { color: theme.textMuted }]}>Mis hábitos</Text>
        </View>
        <Text style={[styles.title, { color: theme.primary }]}>{habit.title}</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          {isToday ? 'Sigue tu progreso de hoy' : `Progreso del ${date}`}
        </Text>

        {/* Progreso */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: reached ? success : theme.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardLabel, { color: theme.textMuted }]}>Progreso de hoy</Text>
            {reached && <Ionicons name="checkmark-circle" size={20} color={success} />}
          </View>
          <Text style={[styles.bigValue, { color: theme.text }]}>
            {value} de {goal} {lbl(goal)}
          </Text>

          {goal <= 10 ? (
            <View style={styles.tokens}>
              {Array.from({ length: goal }).map((_, i) => {
                const on = i < value;
                return (
                  <View
                    key={i}
                    style={[
                      styles.token,
                      {
                        backgroundColor: on ? theme.primary : 'transparent',
                        borderColor: on ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Ionicons name={habit.icon} size={18} color={on ? onPrimary : theme.border} />
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={[styles.track, { backgroundColor: theme.border }]}>
              <View
                style={[
                  styles.fill,
                  { width: `${Math.min(100, (value / goal) * 100)}%`, backgroundColor: reached ? success : theme.primary },
                ]}
              />
            </View>
          )}
        </View>

        {/* Registrar */}
        {isToday && (
          <View style={styles.registerRow}>
            <TouchableOpacity
              onPress={() => changeValue(-habit.step)}
              disabled={busy || value === 0}
              style={[styles.minusBtn, { borderColor: theme.border, opacity: value === 0 ? 0.4 : 1 }]}
            >
              <Ionicons name="remove" size={22} color={theme.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => changeValue(habit.step)}
              disabled={busy}
              style={[styles.registerBtn, { backgroundColor: theme.primary, opacity: busy ? 0.7 : 1 }]}
            >
              <Ionicons name="add" size={20} color={onPrimary} />
              <Text style={[styles.registerText, { color: onPrimary }]}>
                Registrar {habit.step} {lbl(habit.step)}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        {!isToday && (
          <Text style={[styles.note, { color: theme.textMuted }]}>
            Solo se puede registrar progreso el día de hoy.
          </Text>
        )}

        {/* Ritmo */}
        <Text style={[styles.section, { color: theme.text }]}>Escoge tu ritmo</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardLabel, { color: theme.text }]}>Meta diaria</Text>
            <View style={styles.stepper}>
              <TouchableOpacity onPress={() => adjustGoal(-1)} hitSlop={8}>
                <Ionicons name="remove-circle-outline" size={26} color={theme.primary} />
              </TouchableOpacity>
              <Text style={[styles.stepValue, { color: theme.text }]}>{goal} {lbl(goal)}</Text>
              <TouchableOpacity onPress={() => adjustGoal(1)} hitSlop={8}>
                <Ionicons name="add-circle-outline" size={26} color={theme.primary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.rowBetween, { marginTop: 12 }]}>
            <Text style={[styles.cardLabel, { color: theme.text }]}>Frecuencia</Text>
            <Text style={[styles.stepValue, { color: theme.textMuted }]}>
              {days.length} {days.length === 1 ? 'día' : 'días'}
            </Text>
          </View>
          <View style={styles.daysRow}>
            {WEEK.map((d, i) => {
              const on = days.includes(i);
              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => toggleDay(i)}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: on ? theme.primary : 'transparent',
                      borderColor: on ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={{ color: on ? onPrimary : theme.textMuted, fontWeight: '700', fontSize: 13 }}>
                    {d}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text style={[styles.note, { color: theme.textMuted }]}>
          Recuerda que es una meta personal, no una indicación médica
        </Text>

        {/* Acciones */}
        <TouchableOpacity
          onPress={handleSave}
          disabled={busy}
          style={[styles.mainBtn, { backgroundColor: theme.primary, opacity: busy ? 0.7 : 1 }]}
        >
          {busy ? (
            <ActivityIndicator color={onPrimary} />
          ) : (
            <Text style={[styles.mainBtnText, { color: onPrimary }]}>Guardar</Text>
          )}
        </TouchableOpacity>

        {isToday && (
          <TouchableOpacity
            onPress={handleSkip}
            disabled={busy}
            style={[styles.mainBtn, { backgroundColor: theme.card, borderColor: theme.primary, borderWidth: 1.5 }]}
          >
            <Text style={[styles.mainBtnText, { color: theme.primary }]}>
              {skipped ? 'Quitar día libre' : 'Omitir por hoy'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 22, gap: 12, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kicker: { fontSize: 13, fontWeight: '700' },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 14, marginBottom: 4 },
  card: { borderRadius: 18, borderWidth: 1.5, padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { fontSize: 13, fontWeight: '700' },
  bigValue: { fontSize: 20, fontWeight: '800' },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  token: {
    width: 38, height: 38, borderRadius: 12, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  track: { height: 12, borderRadius: 12, overflow: 'hidden', marginTop: 4 },
  fill: { height: '100%', borderRadius: 12 },
  registerRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  minusBtn: {
    width: 48, height: 48, borderRadius: 24, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  registerBtn: {
    flex: 1, flexDirection: 'row', gap: 6, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  registerText: { fontSize: 15, fontWeight: '700' },
  section: { fontSize: 15, fontWeight: '700', marginTop: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepValue: { fontSize: 14, fontWeight: '700', minWidth: 70, textAlign: 'center' },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  dayChip: {
    width: 38, height: 38, borderRadius: 19, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  note: { fontSize: 12, textAlign: 'center', fontStyle: 'italic' },
  mainBtn: { borderRadius: 26, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  mainBtnText: { fontSize: 15, fontWeight: '700' },
});