import React, { useEffect, useState } from 'react';
import {
  View, Text, Pressable, TextInput, ScrollView, Alert, ActivityIndicator, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

const MOODS = [
  { key: 'great', label: 'De maravilla', emoji: '😄', score: 5 },
  { key: 'happy', label: 'Bien', emoji: '🙂', score: 4 },
  { key: 'neutral', label: 'Tranquilo/a', emoji: '😐', score: 3 },
  { key: 'sad', label: 'Bajo/a', emoji: '😞', score: 2 },
  { key: 'cry', label: 'Sensible', emoji: '😭', score: 1 },
  { key: 'angry', label: 'Frustrado/a', emoji: '😡', score: 2 },
];

const ENERGIES = [
  { value: 1, label: 'Poca energía' },
  { value: 2, label: 'Normal' },
  { value: 3, label: 'Con pila' },
];

const FEELINGS = ['En calma', 'Agradecido/a', 'Cansado/a', 'Con dudas', 'Enfocado/a'];

export default function CheckInScreen({ navigation }) {
  const { theme, userId, setMimo, refreshAll } = useApp();
  const [mood, setMood] = useState('happy');
  const [energy, setEnergy] = useState(2);
  const [feelings, setFeelings] = useState([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const uid = userId || api.getCurrentUserId?.();
    if (!uid) return;
    api.getCheckIn(uid).then((existing) => {
      if (!existing) return;
      if (existing.mood) setMood(existing.mood);
      if (existing.energy) setEnergy(existing.energy);
      if (Array.isArray(existing.feelings)) setFeelings(existing.feelings);
      if (typeof existing.note === 'string') setNote(existing.note);
    }).catch(() => {});
  }, [userId]);

  function toggleFeeling(tag) {
    setFeelings((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSave() {
    if (saving) return;
    const uid = userId || api.getCurrentUserId?.();
    if (!uid) {
      Alert.alert('Sesión no encontrada', 'Vuelve a iniciar sesión.');
      return;
    }

    const picked = MOODS.find((m) => m.key === mood) || MOODS[1];
    setSaving(true);
    try {
      const res = await api.checkIn(uid, {
        mood: picked.key,
        score: picked.score,
        energy,
        feelings,
        note: note.trim(),
      });
      if (res?.mimo) setMimo((prev) => ({ ...prev, ...res.mimo }));
      await refreshAll(uid);

      if (res?.showHelpLines) {
        Alert.alert(
          'Estamos contigo',
          'Notamos que estos días han estado pesados. Recuerda que no tienes que cargar todo solo/a; si necesitas hablar con alguien de confianza o apoyo profesional, buscar ayuda también es cuidarte.',
          [{ text: 'Entendido', onPress: () => navigation.goBack() }]
        );
      } else {
        navigation.goBack();
      }
    } catch (e) {
      Alert.alert('No se pudo guardar', e?.message || 'Error desconocido');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: theme.text }]}>¿Cómo estás hoy?</Text>
        <Text style={[styles.sub, { color: theme.textMuted }]}>
          Un registro rápido y sin juicios para acompañar tu día.
        </Text>

        <View style={styles.moodGrid}>
          {MOODS.map((m) => {
            const active = mood === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setMood(m.key)}
                style={[
                  styles.moodCard,
                  {
                    backgroundColor: active ? (theme.selectedBg || theme.card) : theme.card,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={styles.emoji}>{m.emoji}</Text>
                <Text style={[styles.moodLabel, { color: theme.text }]}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Nivel de energía</Text>
        <View style={styles.row}>
          {ENERGIES.map((en) => {
            const active = energy === en.value;
            return (
              <Pressable
                key={en.value}
                onPress={() => setEnergy(en.value)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primary : theme.card,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ color: active ? (theme.onPrimary || '#fff') : theme.text, fontWeight: '700', fontSize: 13 }}>
                  {en.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Matices del momento (opcional)</Text>
        <View style={styles.wrapRow}>
          {FEELINGS.map((tag) => {
            const active = feelings.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => toggleFeeling(tag)}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: active ? (theme.selectedBg || theme.card) : theme.card,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ color: active ? theme.primary : theme.textMuted, fontWeight: '600', fontSize: 13 }}>
                  {tag}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Nota breve (opcional)</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Escribe lo que quieras soltar hoy..."
          placeholderTextColor={theme.textMuted}
          multiline
          maxLength={240}
          style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
        />

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={[styles.btn, { backgroundColor: theme.primary, opacity: saving ? 0.7 : 1 }]}
        >
          {saving ? (
            <ActivityIndicator color={theme.onPrimary || '#fff'} />
          ) : (
            <Text style={[styles.btnText, { color: theme.onPrimary || '#fff' }]}>Guardar check-in</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 22, paddingBottom: 40, gap: 14 },
  title: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 13.5, lineHeight: 19 },
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  moodCard: {
    width: '31.5%', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6,
    borderRadius: 16, borderWidth: 1.5, gap: 6,
  },
  emoji: { fontSize: 24 },
  moodLabel: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  label: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  row: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, paddingVertical: 11, borderRadius: 16, borderWidth: 1.5, alignItems: 'center' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5 },
  input: {
    borderWidth: 1.5, borderRadius: 18, padding: 14, minHeight: 86,
    textAlignVertical: 'top', fontSize: 14,
  },
  btn: { marginTop: 10, borderRadius: 28, paddingVertical: 15, alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
});