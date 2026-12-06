import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert,
  KeyboardAvoidingView, Platform, Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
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
  const [exportingPdf, setExportingPdf] = useState(false);

  const scrollRef = useRef(null);
  const uid = userId || api.getCurrentUserId?.();
  const completedHabits = (habits || []).filter((h) => h.status === 'completed');
  const pendingHabits = (habits || []).filter((h) => h.status !== 'completed');
  const completedToday = completedHabits.length;
  const totalToday = (habits || []).length;
  const completedTasksCount = Object.values(doneTasks).filter(Boolean).length;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        if (!uid) return;
        try {
          const [cSnap, jSnap] = await Promise.all([
            getDocs(query(collection(db, 'users', uid, 'checkins'), orderBy('date', 'desc'), limit(7))),
            getDocs(query(collection(db, 'users', uid, 'journal'), orderBy('createdAt', 'desc'), limit(8))),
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
      Keyboard.dismiss();
    } catch (e) {
      Alert.alert('No se pudo guardar', e?.message || 'Intenta de nuevo.');
    } finally {
      setSavingNote(false);
    }
  }

  function buildExpandedSummary() {
    const petName = mimo?.name || 'Mimo';
    const habitLine =
      totalToday === 0
        ? 'Hoy no tienes hábitos programados o aún no has agregado ninguno; aun así, estar presente y cuidar tu espacio ya cuenta.'
        : `Completaste ${completedToday} de ${totalToday} hábitos programados${
            completedHabits.length ? ` (${completedHabits.map((h) => h.title).join(', ')})` : ''
          }${
            pendingHabits.length
              ? `. Quedan pendientes ${pendingHabits.map((h) => h.title).join(', ')}, que puedes retomar cuando tengas energía.`
              : '. ¡Cerraste todos tus hábitos previstos para hoy!'
          }`;

    const latestCheckin = checkins[0];
    const moodLine = latestCheckin
      ? `Tu registro emocional más reciente fue "${
          (MOOD_META[latestCheckin.mood]?.label || latestCheckin.mood || 'sin etiqueta')
        }" (${latestCheckin.date})${
          latestCheckin.feelings?.length ? `, con matices de ${latestCheckin.feelings.join(', ')}` : ''
        }. ${petName} se encuentra en estado "${mimo?.mood_state || 'calm'}" en el nivel ${
          mimo?.level ?? 1
        }.`
      : `Aún no registras check-ins recientes; hacer uno cuando te apetezca ayuda a observar cómo va cambiando tu ánimo y tu energía. ${petName} está en estado "${
          mimo?.mood_state || 'calm'
        }".`;

    const careLine = `En bienestar suave, marcaste ${completedTasksCount} de ${WELLNESS_TASKS.length} micro-tareas y guardaste ${journalEntries.length} entrada(s) en tu diario. Recuerda que el progreso en bienestar no es lineal ni exige perfección.`;

    return { habitLine, moodLine, careLine };
  }

  async function handleExportPdf() {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const { habitLine, moodLine, careLine } = buildExpandedSummary();
      const checkinsHtml = checkins.length
        ? checkins
            .map((c) => {
              const m = MOOD_META[c.mood] || { emoji: '🙂', label: c.mood || 'Registro' };
              return `<div class="item"><strong>${m.emoji} ${m.label}</strong> · <span>${c.date || ''}</span>${
                c.feelings?.length ? `<div class="sub">Matices: ${c.feelings.join(', ')}</div>` : ''
              }${c.note ? `<div class="quote">“${c.note}”</div>` : ''}</div>`;
            })
            .join('')
        : '<p class="muted">Sin check-ins recientes registrados.</p>';

      const journalHtml = journalEntries.length
        ? journalEntries
            .map(
              (j) =>
                `<div class="item"><p>${j.text}</p><span class="sub">${
                  j.createdAt?.toDate ? j.createdAt.toDate().toLocaleDateString() : j.localDate || 'Hoy'
                }</span></div>`
            )
            .join('')
        : '<p class="muted">Sin entradas guardadas en el diario todavía.</p>';

      const html = `
        <html>
          <head>
            <meta charset="utf-8" />
            <style>
              body { font-family: -apple-system, Helvetica, Arial, sans-serif; padding: 24px; color: #221c2a; line-height: 1.5; }
              h1 { color: #6d4aff; margin-bottom: 4px; }
              .muted { color: #6e667a; font-size: 13px; }
              h2 { margin-top: 22px; font-size: 17px; border-bottom: 1px solid #e5dff0; padding-bottom: 4px; }
              .box { background: #f8f5fc; border-radius: 10px; padding: 14px; margin-top: 10px; }
              .item { margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px dashed #e2daef; }
              .sub { color: #6e667a; font-size: 12px; }
              .quote { font-style: italic; margin-top: 4px; }
            </style>
          </head>
          <body>
            <h1>Resumen de Bienestar — MimoCare</h1>
            <p class="muted">Generado el ${new Date().toLocaleDateString()} · Compañero: ${mimo?.name || 'Mimo'}</p>

            <h2>Resumen amplio del momento</h2>
            <div class="box">
              <p><strong>Hábitos y ritmo:</strong> ${habitLine}</p>
              <p><strong>Seguimiento emocional:</strong> ${moodLine}</p>
              <p><strong>Cuidado y diario:</strong> ${careLine}</p>
            </div>

            <h2>Check-ins recientes</h2>
            ${checkinsHtml}

            <h2>Notas de diario</h2>
            ${journalHtml}
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
      } else {
        Alert.alert('PDF generado', `Guardado en: ${uri}`);
      }
    } catch (e) {
      Alert.alert('No se pudo generar el PDF', e?.message || 'Intenta de nuevo.');
    } finally {
      setExportingPdf(false);
    }
  }

  const expanded = buildExpandedSummary();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={theme.primary} />
              <Text style={[styles.backText, { color: theme.primary }]}>Volver</Text>
            </TouchableOpacity>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: theme.primary }]}>Resúmenes y bienestar</Text>
              <TouchableOpacity
                onPress={handleExportPdf}
                disabled={exportingPdf}
                style={[styles.pdfBtn, { backgroundColor: theme.primary, opacity: exportingPdf ? 0.7 : 1 }]}
              >
                <Ionicons name="document-text-outline" size={16} color={theme.onPrimary || '#fff'} />
                <Text style={[styles.pdfBtnText, { color: theme.onPrimary || '#fff' }]}>
                  {exportingPdf ? 'PDF...' : 'Ver en PDF'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Resumen amplio */}
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Resumen amplio</Text>
            <Text style={[styles.bodyText, { color: theme.text }]}>{expanded.habitLine}</Text>
            <Text style={[styles.bodyText, { color: theme.textMuted }]}>{expanded.moodLine}</Text>
            <Text style={[styles.bodyText, { color: theme.textMuted }]}>{expanded.careLine}</Text>
            <Text style={[styles.gentleNote, { color: theme.primary }]}>
              Cada pequeño paso cuenta. No necesitas hacerlo todo para que tu día valga.
            </Text>
          </View>

          {/* Seguimiento del sentir */}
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
                          {info.label} ·{' '}
                          <Text style={{ color: theme.textMuted, fontWeight: '500' }}>{item.date}</Text>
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
          <View style={styles.journalHeaderRow}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Diario de bienestar</Text>
            <TouchableOpacity onPress={() => Keyboard.dismiss()}>
              <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 13 }}>Ocultar teclado</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <TextInput
              value={noteText}
              onChangeText={setNoteText}
              onFocus={() => {
                setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 180);
              }}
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, gap: 12, paddingBottom: 140 },
  topBar: { gap: 4 },
  backBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { fontSize: 15, fontWeight: '700' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  title: { fontSize: 22, fontWeight: '800', flex: 1 },
  pdfBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18,
  },
  pdfBtnText: { fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginTop: 4 },
  card: { borderRadius: 18, borderWidth: 1.5, padding: 16, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  bodyText: { fontSize: 14, lineHeight: 21 },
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
  journalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  input: {
    borderWidth: 1.5, borderRadius: 16, padding: 12, minHeight: 86,
    textAlignVertical: 'top', fontSize: 14,
  },
  saveBtn: { borderRadius: 22, paddingVertical: 12, alignItems: 'center' },
  journalItem: { paddingTop: 10, borderTopWidth: 1, gap: 3 },
  journalText: { fontSize: 14, lineHeight: 20 },
  journalDate: { fontSize: 11.5 },
});