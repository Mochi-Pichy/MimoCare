import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Modal, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api, saveCache } from '../services/api';

const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const pad = (n) => String(n).padStart(2, '0');
const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function HabitsScreen({ navigation }) {
  const { theme, userId, setHabits, setMimo, refreshAll } = useApp();
  const todayStr = toStr(new Date());

  const [selected, setSelected] = useState(todayStr);
  const [viewMonth, setViewMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [list, setList] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');

  const isToday = selected === todayStr;
  const success = theme.success || theme.primary;

  // Carga los hábitos del día seleccionado
  useFocusEffect(
    useCallback(() => {
      if (!userId) return undefined;
      let alive = true;
      api.getHabits(userId, selected)
        .then((data) => { if (alive) setList(data); })
        .catch(() => {});
      return () => { alive = false; };
    }, [userId, selected])
  );

  async function reload() {
    try {
      setList(await api.getHabits(userId, selected));
    } catch (_) {}
  }

  // ---------- Calendario ----------
  const weeks = useMemo(() => {
    const y = viewMonth.getFullYear();
    const m = viewMonth.getMonth();
    const offset = (new Date(y, m, 1).getDay() + 6) % 7; // semana inicia en lunes
    const total = new Date(y, m + 1, 0).getDate();
    const cells = Array(offset).fill(null);
    for (let d = 1; d <= total; d++) cells.push(new Date(y, m, d));
    while (cells.length % 7) cells.push(null);
    const rows = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [viewMonth]);

  const now = new Date();
  const canGoNext =
    viewMonth.getFullYear() * 12 + viewMonth.getMonth() < now.getFullYear() * 12 + now.getMonth();

  function changeMonth(delta) {
    setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1));
  }

  const [sy, sm, sd] = selected.split('-').map(Number);
  const selectedLabel = `${sd} de ${MONTHS[sm - 1].toLowerCase()}`;

  // ---------- Acciones ----------
  const completedCount = list.filter((h) => h.status === 'completed').length;

  async function setStatus(habit, status) {
    const prev = list;
  const next = list.map((h) =>
    h.id === habit.id ? { ...h, status, value: status === 'completed' ? h.goal : 0 } : h
  );
    setList(next);
    try {
      const res = await api.logHabit(userId, habit.id, status, selected);
      if (res?.mimo) setMimo(res.mimo);
      setHabits(next);
      saveCache({ habits: next });
      refreshAll(userId);
    } catch (e) {
      setList(prev);
      Alert.alert('No se pudo guardar', e.message);
    }
  }

  function handleToggle(habit) {
    if (!isToday) return;
    setStatus(habit, habit.status === 'completed' ? 'pending' : 'completed');
  }

  async function toggleFreeDay() {
    const active = list.some((h) => h.status === 'skipped');
    const from = active ? 'skipped' : 'pending';
    const to = active ? 'pending' : 'skipped';
    const targets = list.filter((h) => h.status === from);
    if (!targets.length) return;

    const prev = list;
    const next = list.map((h) => (h.status === from ? { ...h, status: to } : h));
    setList(next);
    try {
      await Promise.all(targets.map((h) => api.logHabit(userId, h.id, to, selected)));
      setHabits(next);
      saveCache({ habits: next });
      refreshAll(userId);
    } catch (e) {
      setList(prev);
      Alert.alert('No se pudo guardar', e.message);
    }
  }

  async function handleAddHabit() {
    if (!newTitle.trim()) return;
    try {
      await api.createHabits(userId, [{
        title: newTitle.trim(),
        subtitle: newSubtitle.trim() || 'A mi propio ritmo',
        icon: 'sparkles-outline',
      }]);
      await reload();
      refreshAll(userId);
      setNewTitle('');
      setNewSubtitle('');
      setModalVisible(false);
    } catch (e) {
      Alert.alert('No se pudo guardar', e.message);
    }
  }

  function handleDeleteHabit(habitId) {
    Alert.alert('Quitar hábito', '¿Quieres quitar este hábito de tu lista activa?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: async () => {
          setList((prev) => prev.filter((h) => h.id !== habitId));
          try {
            await api.deleteHabit(userId, habitId);
            refreshAll(userId);
          } catch (_) {
            reload();
          }
        },
      },
    ]);
  }

  const freeDayActive = list.some((h) => h.status === 'skipped');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: theme.primary }]}>Mis hábitos</Text>

        {/* Calendario */}
        <View style={[styles.calendar, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.monthRow}>
            <Text style={[styles.monthText, { color: theme.primary }]}>
              {MONTHS[viewMonth.getMonth()]} {viewMonth.getFullYear()}
            </Text>
            <View style={styles.arrows}>
              <TouchableOpacity onPress={() => changeMonth(-1)} hitSlop={10}>
                <Ionicons name="chevron-back" size={20} color={theme.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => changeMonth(1)} disabled={!canGoNext} hitSlop={10}>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={canGoNext ? theme.primary : theme.border}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.weekRow}>
            {WEEK.map((d, i) => (
              <Text key={`${d}-${i}`} style={[styles.weekHead, { color: theme.textMuted }]}>{d}</Text>
            ))}
          </View>

          {weeks.map((w, i) => (
            <View key={i} style={styles.weekRow}>
              {w.map((d, j) => {
                if (!d) return <View key={j} style={styles.cell} />;
                const str = toStr(d);
                const isSel = str === selected;
                const isNow = str === todayStr;
                const future = str > todayStr;
                return (
                  <TouchableOpacity
                    key={j}
                    style={styles.cell}
                    disabled={future}
                    onPress={() => setSelected(str)}
                  >
                    <View
                      style={[
                        styles.dayCircle,
                        isSel && { backgroundColor: theme.primary },
                        !isSel && isNow && { backgroundColor: theme.selectedBg || theme.border },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          { color: isSel ? theme.onPrimary || '#fff' : future ? theme.border : theme.text },
                        ]}
                      >
                        {d.getDate()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>

        {!isToday && (
          <Text style={[styles.readonly, { color: theme.textMuted }]}>
            Estás viendo el {selectedLabel}. Solo se puede registrar el día de hoy.
          </Text>
        )}

        <Text style={[styles.summary, { color: theme.textMuted }]}>
          {completedCount} de {list.length} hábitos completados. Sin prisa.
        </Text>

       {/* Lista */}
{list.map((habit) => {
  const isDone = habit.status === 'completed';
  const isSkipped = habit.status === 'skipped';
  const shown = isDone ? habit.goal : habit.value;
  const subtitle = isSkipped
    ? 'Día libre · sin penalización'
    : habit.goal > 1
      ? `${shown}/${habit.goal} ${habit.unitPlural}`
      : habit.subtitle;

  return (
    <TouchableOpacity
      key={habit.id}
      activeOpacity={0.7}
      onPress={() => navigation.navigate('HabitDetail', { habitId: habit.id, date: selected })}
      style={[
        styles.habitCard,
        {
          backgroundColor: theme.card,
          borderColor: isDone ? success : theme.border,
          opacity: isSkipped ? 0.65 : 1,
        },
      ]}
    >
      <Ionicons name={habit.icon || 'sparkles-outline'} size={22} color={theme.primary} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.habitTitle, { color: theme.text }]}>{habit.title}</Text>
        <Text style={[styles.habitSub, { color: theme.textMuted }]}>{subtitle}</Text>
      </View>
      {isToday && (
        <TouchableOpacity onPress={() => handleDeleteHabit(habit.id)} hitSlop={10}>
          <Ionicons name="trash-outline" size={17} color={theme.textMuted} />
        </TouchableOpacity>
      )}
      <TouchableOpacity onPress={() => handleToggle(habit)} disabled={!isToday} hitSlop={10}>
        <Ionicons
          name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
          size={26}
          color={isDone ? success : theme.border}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
})}

        {/* Añadir hábito */}
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={[styles.habitCard, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Text style={[styles.habitTitle, { color: theme.text, flex: 1 }]}>Añadir hábito</Text>
          <Ionicons name="add-circle-outline" size={26} color={theme.primary} />
        </TouchableOpacity>

        {/* Respiración guiada */}
        <TouchableOpacity
          style={[styles.breathBanner, { backgroundColor: theme.cardPeach }]}
          onPress={() => navigation.navigate('Breathing')}
        >
          <Ionicons name="leaf-outline" size={20} color="#C97A42" />
          <Text style={styles.breathText}>¿Necesitas una pausa de respiración guiada?</Text>
          <Ionicons name="chevron-forward" size={18} color="#C97A42" />
        </TouchableOpacity>

        {/* Día libre */}
        <Text style={[styles.footerNote, { color: theme.textMuted }]}>
          Recuerda que tienes 1 día libre a la semana
        </Text>
        {isToday && (
          <TouchableOpacity
            onPress={toggleFreeDay}
            style={[styles.freeBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.freeBtnText, { color: theme.onPrimary || '#fff' }]}>
              {freeDayActive ? 'Quitar día libre' : 'Usar día libre'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Modal nuevo hábito */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Nuevo hábito amable</Text>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
              placeholder="Ej. Leer 5 páginas"
              placeholderTextColor={theme.textMuted}
              value={newTitle}
              onChangeText={setNewTitle}
            />
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
              placeholder="Subtítulo opcional (ej. Antes de dormir)"
              placeholderTextColor={theme.textMuted}
              value={newSubtitle}
              onChangeText={setNewSubtitle}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}>
                <Text style={{ color: theme.textMuted, fontWeight: '700' }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAddHabit}
                style={[styles.confirmBtn, { backgroundColor: theme.primary }]}
              >
                <Text style={{ color: theme.onPrimary || '#fff', fontWeight: '700' }}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 12, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800' },
  calendar: { borderRadius: 18, borderWidth: 1.5, padding: 14 },
  monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  monthText: { fontSize: 15, fontWeight: '800' },
  arrows: { flexDirection: 'row', gap: 18 },
  weekRow: { flexDirection: 'row' },
  weekHead: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', marginBottom: 4 },
  cell: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 14, fontWeight: '600' },
  readonly: { fontSize: 12, textAlign: 'center', fontStyle: 'italic' },
  summary: { fontSize: 13, textAlign: 'center' },
  habitCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 16, borderWidth: 1.5, padding: 14,
  },
  habitTitle: { fontSize: 15, fontWeight: '700' },
  habitSub: { fontSize: 12, marginTop: 1 },
  breathBanner: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, gap: 8 },
  breathText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#7A4924' },
  footerNote: { fontSize: 12, textAlign: 'center', marginTop: 6 },
  freeBtn: { alignSelf: 'center', borderRadius: 22, paddingVertical: 10, paddingHorizontal: 28 },
  freeBtnText: { fontSize: 14, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  modalCard: { borderRadius: 24, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 14 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 4, alignItems: 'center' },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 12 },
  confirmBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 18 },
});