import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function HabitsScreen({ navigation }) {
  const { theme, userId, habits, setHabits, setMimo, refreshAll } = useApp();
  const [selectedDayIdx, setSelectedDayIdx] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
  const [modalVisible, setModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (userId) refreshAll(userId);
    }, [userId])
  );

  const completedCount = habits.filter((h) => h.status === 'completed').length;

  async function handleToggleStatus(habit) {
    const nextStatus = habit.status === 'completed' ? 'pending' : 'completed';
    const updatedList = habits.map((h) => (h.id === habit.id ? { ...h, status: nextStatus } : h));
    setHabits(updatedList);
    await api.saveCache({ habits: updatedList });

    try {
      const res = await api.logHabit(habit.id, { userId, status: nextStatus });
      if (res?.mimo) setMimo(res.mimo);
      await refreshAll(userId);
    } catch (_) {}
  }

  async function handleSkipDay(habit) {
    const nextStatus = habit.status === 'skipped' ? 'pending' : 'skipped';
    const updatedList = habits.map((h) => (h.id === habit.id ? { ...h, status: nextStatus } : h));
    setHabits(updatedList);
    await api.saveCache({ habits: updatedList });

    try {
      await api.logHabit(habit.id, { userId, status: nextStatus });
      await refreshAll(userId);
    } catch (_) {}
  }

  async function handleAddHabit() {
    if (!newTitle.trim()) return;
    const item = {
      title: newTitle.trim(),
      subtitle: newSubtitle.trim() || 'A mi propio ritmo',
      icon: 'sparkles-outline',
    };
    try {
      await api.createHabits(userId, [item]);
      await refreshAll(userId);
    } catch (_) {
      setHabits((prev) => [...prev, { ...item, id: Date.now(), status: 'pending' }]);
    }
    setNewTitle('');
    setNewSubtitle('');
    setModalVisible(false);
  }

  async function handleDeleteHabit(habitId) {
    Alert.alert('Quitar hábito', '¿Quieres quitar este hábito de tu lista activa?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: async () => {
          setHabits((prev) => prev.filter((h) => h.id !== habitId));
          try {
            await api.deleteHabit(habitId);
            await refreshAll(userId);
          } catch (_) {}
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.kicker, { color: theme.primaryDark }]}>TU RITMO DIARIO</Text>
            <Text style={[styles.title, { color: theme.text }]}>Mis hábitos</Text>
          </View>
          <TouchableOpacity
            style={[styles.addCircle, { backgroundColor: theme.cardMint }]}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={24} color={theme.primaryDark} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.summary, { color: theme.textMuted }]}>
          Hoy llevas {completedCount} de {habits.length} hábitos completados. Sin prisa.
        </Text>

        <View style={styles.weekRow}>
          {DAYS.map((d, idx) => {
            const active = idx === selectedDayIdx;
            return (
              <TouchableOpacity
                key={`${d}-${idx}`}
                onPress={() => setSelectedDayIdx(idx)}
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: active ? theme.cardMint : theme.card,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={[styles.dayText, { color: active ? theme.primaryDark : theme.text }]}>{d}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.breathBanner, { backgroundColor: theme.cardPeach }]}
          onPress={() => navigation.navigate('Breathing')}
        >
          <Ionicons name="leaf-outline" size={20} color="#C97A42" />
          <Text style={styles.breathText}>¿Necesitas una pausa de respiración guiada?</Text>
          <Ionicons name="chevron-forward" size={18} color="#C97A42" />
        </TouchableOpacity>

        {habits.map((habit) => {
          const isDone = habit.status === 'completed';
          const isSkipped = habit.status === 'skipped';

          return (
            <View
              key={habit.id}
              style={[
                styles.habitCard,
                {
                  backgroundColor: isDone ? theme.cardMint : theme.card,
                  borderColor: isDone ? theme.primary : theme.border,
                },
              ]}
            >
              <TouchableOpacity style={styles.habitMain} onPress={() => handleToggleStatus(habit)}>
                <Ionicons
                  name={isDone ? 'checkmark-circle' : isSkipped ? 'remove-circle-outline' : 'ellipse-outline'}
                  size={26}
                  color={isDone ? theme.primaryDark : theme.textMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.habitTitle, { color: theme.text }]}>{habit.title}</Text>
                  <Text style={[styles.habitSub, { color: theme.textMuted }]}>
                    {isSkipped ? 'Día libre marcado · sin penalización' : habit.subtitle}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={styles.actions}>
                <TouchableOpacity onPress={() => handleSkipDay(habit)} style={styles.actionBtn}>
                  <Text style={[styles.skipLabel, { color: theme.primaryDark }]}>
                    {isSkipped ? 'Activar' : 'Día libre'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDeleteHabit(habit.id)} style={styles.actionBtn}>
                  <Ionicons name="trash-outline" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        <Text style={[styles.footerNote, { color: theme.textMuted }]}>
          Tu racha es flexible: tienes 1 día libre a la semana sin que se reinicie.
        </Text>
      </ScrollView>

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
                style={[styles.confirmBtn, { backgroundColor: theme.accentMint }]}
              >
                <Text style={{ color: theme.text, fontWeight: '700' }}>Guardar</Text>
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
  scroll: { padding: 22, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  title: { fontSize: 28, fontWeight: '800' },
  addCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  summary: { fontSize: 14 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  dayPill: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontWeight: '800', fontSize: 13 },
  breathBanner: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, gap: 8 },
  breathText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#7A4924' },
  habitCard: { borderRadius: 20, borderWidth: 1.5, padding: 14, gap: 8 },
  habitMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  habitTitle: { fontSize: 16, fontWeight: '700' },
  habitSub: { fontSize: 12 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 14 },
  actionBtn: { paddingVertical: 2 },
  skipLabel: { fontSize: 12, fontWeight: '700' },
  footerNote: { fontSize: 12, textAlign: 'center', marginTop: 8 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  modalCard: { borderRadius: 24, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 14 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 4, alignItems: 'center' },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 12 },
  confirmBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 18 },
});