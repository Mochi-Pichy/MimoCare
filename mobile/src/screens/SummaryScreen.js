import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  collection, getDocs, query, orderBy, limit, addDoc, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../services/firebase';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

const WELLNESS_TASKS = [
  { id: 'water', title: 'Tomar un vaso de agua despacio', hint: 'Un pequeño cuidado para tu cuerpo' },
  { id: 'pause', title: 'Alejarme 3 minutos de pantallas', hint: 'Descansa la vista y los hombros' },
  { id: 'breath', title: 'Hacer 3 respiraciones profundas', hint: 'Inhala suave, exhala sin prisa' },
  { id: 'kindness', title: 'Decirme algo amable hoy', hint: 'Sin exigencias ni perfección' },
];

const MOOD_META = {
  great: { emoji: '😄', label: 'De maravilla' },
  happy: { emoji: '🙂', label: 'Bien' },
  neutral: { emoji: '😐', label: 'Tranquilo/a' },
  sad: { emoji: '😞', label: 'Bajo/a' },
  cry: { emoji: '😭', label: 'Sensible' },
  angry: { emoji: '😡', label: 'Frustrado/a' },
};

export default function SummaryScreen({ navigation }) {
  const { theme, userId, mimo, habits } = useApp();
  const [checkins, setCheckins] = useState([]);
  const [journalEntries, setJournalEntries] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [doneTasks, setDoneTasks] = useState({});
  const [savingNote, setSavingNote] = useState(false);

  const uid = userId || api.getCurrentUserId?.();
  const completedToday = (habits || []).filter((h) => h.status === 'completed').length;
  const totalToday = (habits || []).length;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        if (!uid) return;
        try {
          const [cSnap, jSnap] = await Promise.all([
            getDocs(query(collection(db, 'users', uid, 'checkins'), orderBy('date', 'desc'), limit(7))),
            getDocs(query(collection(db, 'users', uid, 'journal'), orderBy('createdAt', 'desc'), limit(6))),
          ]);
          if (!active) return;
          setCheckins(cSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
          setJournalEntries(jSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        } catch (_) {}
      })();
      return () => {
        active = false;
      };
    }, [uid])
  );

  function toggleTask(taskId) {
    setDoneTasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  }

  async function handleAddNote() {
    const clean = noteText.trim();
    if (!clean || !uid || savingNote) return;
    setSavingNote(true);
    try {
      const docRef = await addDoc(collection(db, 'users', uid, 'journal'), {
        text: clean,
        createdAt: serverTimestamp(),
      });
      setJournalEntries((prev) => [
        { id: docRef.id, text: clean, localDate: new Date().toLocaleDateString() },
        ...prev,
      ]);
      setNoteText('');
    } catch (e) {
      Alert.alert('No se pudo guardar', e?.message || 'Intenta de nuevo.');
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.primary} />
            <Text style={[styles.backText, { color: theme.primary }]}>Volver</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.primary }]}>Resúmenes y bienestar</Text>
        </View>

        {/* Resumen del día */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Resumen de hoy</Text>
          <Text style={[styles.bodyText, { color: theme.text }]}>
            Hábitos completados: <Text style={{ fontWeight: '800' }}>{completedToday} de {totalToday}</Text>
          </Text>
          <Text style={[styles.bodyText, { color: theme.textMuted }]}>
            Estado de {mimo?.name || 'Mimo'}: {mimo?.mood_state || 'calm'} · Nivel {mimo?.level ?? 1}
          </Text>
          <Text style={[styles.gentleNote, { color: theme.primary }]}>
            Cada pequeño paso cuenta. No necesitas hacerlo todo para que tu día valga.
          </Text>
        </View>

        {/* Seguimiento del sentir (Check-ins recientes) */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Seguimiento de tu sentir</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {checkins.length === 0 ? (
            <Text style={[styles.bodyText, { color: theme.textMuted }]}>
              Aún no hay check-ins registrados. Cuando hagas uno, aquí verás tu recorrido reciente.
            </Text>
          ) : (
            checkins.map((item) => {
              const info = MOOD_META[item.mood] || { emoji: '🙂', label: item.mood || 'Registro' };
              return (
                <View key={item.id} style={[styles.checkinItem, { borderBottomColor: theme.border }]}>
                  <View style={styles.checkinHeader}>
                    <Text style={styles.checkinEmoji}>{info.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.checkinMood, { color: theme.text }]}>
                        {info.label} · <Text style={{ color: theme.textMuted, fontWeight: '500' }}>{item.date}</Text>
                      </Text>
                      {item.feelings?.length > 0 && (
                        <Text style={[styles.checkinSub, { color: theme.textMuted }]}>
                          {item.feelings.join(' · ')}
                        </Text>
                      )}
                      {!!item.note && (
                        <Text style={[styles.checkinNote, { color: theme.text }]}>“{item.note}”</Text>
                      )}
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Micro-tareas suaves de bienestar */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Tareas suaves para tu bienestar</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {WELLNESS_TASKS.map((t) => {
            const checked = !!doneTasks[t.id];
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => toggleTask(t.id)}
                style={styles.taskRow}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={checked ? theme.primary : theme.textMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.taskTitle,
                      {
                        color: theme.text,
                        textDecorationLine: checked ? 'line-through' : 'none',
                        opacity: checked ? 0.7 : 1,
                      },
                    ]}
                  >
                    {t.title}
                  </Text>
                  <Text style={[styles.taskHint, { color: theme.textMuted }]}>{t.hint}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Diario personal */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Diario de bienestar</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TextInput
            value={noteText}
            onChangeText={setNoteText}
            placeholder="Escribe cómo te sientes o algo que quieras recordar hoy..."
            placeholderTextColor={theme.textMuted}
            multiline
            maxLength={300}
            style={[styles.input, { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={handleAddNote}
            disabled={savingNote || !noteText.trim()}
            style={[
              styles.saveBtn,
              {
                backgroundColor: theme.primary,
                opacity: savingNote || !noteText.trim() ? 0.6 : 1,
              },
            ]}
          >
            <Text style={{ color: theme.onPrimary || '#fff', fontWeight: '700' }}>
              {savingNote ? 'Guardando...' : 'Guardar entrada en diario'}
            </Text>
          </TouchableOpacity>

          {journalEntries.map((entry) => (
            <View key={entry.id} style={[styles.journalItem, { borderTopColor: theme.border }]}>
              <Text style={[styles.journalText, { color: theme.text }]}>{entry.text}</Text>
              <Text style={[styles.journalDate, { color: theme.textMuted }]}>
                {entry.createdAt?.toDate
                  ? entry.createdAt.toDate().toLocaleDateString()
                  : entry.localDate || 'Hoy'}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, gap: 12, paddingBottom: 44 },
  topBar: { gap: 4 },
  backBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { fontSize: 15, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginTop: 4 },
  card: { borderRadius: 18, borderWidth: 1.5, padding: 16, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  bodyText: { fontSize: 14, lineHeight: 20 },
  gentleNote: { fontSize: 13, fontStyle: 'italic', lineHeight: 19, marginTop: 2 },
  checkinItem: { paddingBottom: 10, borderBottomWidth: 1 },
  checkinHeader: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  checkinEmoji: { fontSize: 22, marginTop: 1 },
  checkinMood: { fontSize: 14, fontWeight: '700' },
  checkinSub: { fontSize: 12, marginTop: 2 },
  checkinNote: { fontSize: 13, fontStyle: 'italic', marginTop: 4 },
  taskRow: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 4 },
  taskTitle: { fontSize: 14, fontWeight: '700' },
  taskHint: { fontSize: 12, marginTop: 1 },
  input: {
    borderWidth: 1.5, borderRadius: 16, padding: 12, minHeight: 80,
    textAlignVertical: 'top', fontSize: 14,
  },
  saveBtn: { borderRadius: 22, paddingVertical: 12, alignItems: 'center' },
  journalItem: { paddingTop: 10, borderTopWidth: 1, gap: 3 },
  journalText: { fontSize: 14, lineHeight: 20 },
  journalDate: { fontSize: 11.5 },
});