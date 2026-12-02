import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
  Alert,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { buildCheckInPhrase } from '../utils/mimoPhrases';

const MOODS = [
  { key: 'calm', label: 'Tranquila', emoji: '🌿' },
  { key: 'happy', label: 'Feliz', emoji: '✨' },
  { key: 'tired', label: 'Cansada', emoji: '☁️' },
  { key: 'stressed', label: 'Estresada', emoji: '🍃' },
  { key: 'sad', label: 'Triste', emoji: '🌧️' },
];

const CONTEXTS = ['Trabajo', 'Familia', 'Escuela', 'Descanso', 'Personal'];

export default function CheckInModal({ navigation }) {
  const { theme, userId, mimo, setMimo, setMimoQuote, refreshAll } = useApp();
  const [selectedMood, setSelectedMood] = useState('calm');
  const [intensity, setIntensity] = useState(3);
  const [selectedContext, setSelectedContext] = useState('Personal');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (saving) return;
    setSaving(true);

    const moodObj = MOODS.find((item) => item.key === selectedMood) || MOODS[0];
    const combinedContext = note.trim() ? `${selectedContext} (${note.trim()})` : selectedContext;
    const phrase = buildCheckInPhrase({
      mood: moodObj.label,
      intensity,
      context: combinedContext,
      mimoName: mimo.name || 'MIMO',
    });

    setMimoQuote(phrase);
    await api.saveCache({ mimoQuote: phrase });

    const payload = {
      mood: selectedMood,
      intensity,
      context: combinedContext,
      note: note.trim(),
    };

    try {
      const res = await api.submitCheckIn(userId, payload);
      if (res?.mimo) setMimo(res.mimo);
      await refreshAll(userId);
    } catch (_) {
      setMimo((prev) => ({
        ...prev,
        mood_state: selectedMood,
        xp: (prev.xp || 0) + 15,
        coins: (prev.coins || 0) + 5,
      }));
    } finally {
      setSaving(false);
    }

    Alert.alert(`${mimo.name || 'MIMO'} te dice:`, `"${phrase}"`, [
      { text: 'Gracias', onPress: () => navigation.goBack() },
    ]);
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.kicker, { color: theme.primaryDark }]}>MOMENTO DE ESCUCHA</Text>
      <Text style={[styles.title, { color: theme.text }]}>¿Cómo te sientes hoy?</Text>

      <View style={styles.moodGrid}>
        {MOODS.map((m) => {
          const active = m.key === selectedMood;
          return (
            <TouchableOpacity
              key={m.key}
              onPress={() => setSelectedMood(m.key)}
              style={[
                styles.moodChip,
                {
                  backgroundColor: active ? theme.cardMint : theme.card,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 20 }}>{m.emoji}</Text>
              <Text style={[styles.moodLabel, { color: theme.text }]}>{m.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.sectionLabel, { color: theme.text }]}>Intensidad (1 a 5)</Text>
      <View style={styles.scaleRow}>
        {[1, 2, 3, 4, 5].map((num) => {
          const active = intensity === num;
          return (
            <TouchableOpacity
              key={num}
              onPress={() => setIntensity(num)}
              style={[
                styles.numCircle,
                {
                  backgroundColor: active ? theme.accentMint : theme.card,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={[styles.numText, { color: theme.text }]}>{num}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.sectionLabel, { color: theme.text }]}>¿Qué influye hoy?</Text>
      <View style={styles.contextRow}>
        {CONTEXTS.map((ctx) => {
          const active = selectedContext === ctx;
          return (
            <TouchableOpacity
              key={ctx}
              onPress={() => setSelectedContext(ctx)}
              style={[
                styles.ctxPill,
                {
                  backgroundColor: active ? theme.cardPeach : theme.card,
                  borderColor: active ? '#D99B66' : theme.border,
                },
              ]}
            >
              <Text style={[styles.ctxText, { color: theme.text }]}>{ctx}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TextInput
        style={[
          styles.noteInput,
          { backgroundColor: theme.card, color: theme.text, borderColor: theme.border },
        ]}
        placeholder="Nota breve opcional (ej. reunión difícil, tarde en familia)..."
        placeholderTextColor={theme.textMuted}
        value={note}
        onChangeText={setNote}
      />

      <TouchableOpacity
        style={[styles.saveBtn, { backgroundColor: theme.accentMint, opacity: saving ? 0.65 : 1 }]}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={[styles.saveBtnText, { color: theme.text }]}>
          {saving ? 'Guardando...' : 'Guardar check-in'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()} style={{ alignItems: 'center', marginTop: 10 }}>
        <Text style={{ color: theme.textMuted, fontWeight: '700' }}>Cancelar</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 22, justifyContent: 'center' },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  title: { fontSize: 26, fontWeight: '800', marginBottom: 14 },
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  moodLabel: { fontSize: 14, fontWeight: '700' },
  sectionLabel: { fontSize: 14, fontWeight: '800', marginBottom: 8 },
  scaleRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  numCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { fontSize: 15, fontWeight: '800' },
  contextRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  ctxPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1 },
  ctxText: { fontSize: 13, fontWeight: '700' },
  noteInput: { borderWidth: 1, borderRadius: 16, padding: 12, fontSize: 14, marginBottom: 16 },
  saveBtn: { borderRadius: 24, paddingVertical: 15, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontWeight: '700' },
});