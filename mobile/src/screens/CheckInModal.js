import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, TextInput, ScrollView, Alert, Linking,
  ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api, saveCache } from '../services/api';
import { buildCheckInPhrase } from '../utils/mimoPhrases';
import PetAvatar from '../components/PetAvatar';
import BreathingCard from '../components/BreathingCard';

const MOODS = [
  { key: 'angry',   score: 2, emoji: '😡', label: 'Enojo' },
  { key: 'cry',     score: 1, emoji: '😭', label: 'Muy triste' },
  { key: 'sad',     score: 2, emoji: '😞', label: 'Triste' },
  { key: 'neutral', score: 3, emoji: '😐', label: 'Regular' },
  { key: 'happy',   score: 4, emoji: '🙂', label: 'Bien' },
  { key: 'great',   score: 5, emoji: '😄', label: 'Muy bien' },
];

const ENERGY = [
  { level: 1, icon: 'battery-dead', color: '#E5534B', label: 'Baja' },
  { level: 2, icon: 'battery-half', color: '#E8A33D', label: 'Media' },
  { level: 3, icon: 'battery-full', color: '#4CAF7A', label: 'Alta' },
];

const FEELINGS = ['Cansado', 'Agotado', 'Calmado', 'Feliz', 'Triste', 'Hambriento'];

export default function CheckInModal({ navigation }) {
  const { theme, userId, mimo, setMimo, setMimoQuote, refreshAll } = useApp();
  const [step, setStep] = useState('form'); // 'form' | 'result'
  const [mood, setMood] = useState(null);
  const [energy, setEnergy] = useState(null);
  const [feelings, setFeelings] = useState([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [editing, setEditing] = useState(false);

  const uid = userId || api.getCurrentUserId?.();
  const onPrimary = theme.onPrimary || '#fff';
  const name = mimo?.name || 'MIMO';

  useEffect(() => {
    if (!uid) return;
    api.getCheckIn(uid)
      .then((c) => {
        if (!c) return;
        setMood(c.mood || null);
        setEnergy(c.energy ?? null);
        setFeelings(Array.isArray(c.feelings) ? c.feelings : []);
        setNote(c.note || '');
        setEditing(true);
      })
      .catch(() => {});
  }, [uid]);

  function toggleFeeling(f) {
    setFeelings((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  }

  async function handleSave() {
    if (saving) return;
    if (!uid) {
      Alert.alert('Sesión no encontrada', 'Vuelve a iniciar sesión para guardar tu check-in.');
      return;
    }
    if (!mood || !energy) {
      Alert.alert('Falta un poco', 'Elige cómo te sientes y tu nivel de energía.');
      return;
    }
    setSaving(true);

    const moodObj = MOODS.find((m) => m.key === mood) || MOODS[3];
    const text = buildCheckInPhrase({
      mood: moodObj.label,
      intensity: energy === 1 ? 1 : energy === 2 ? 3 : 5,
      context: feelings.length ? feelings.join(', ') : 'Personal',
      mimoName: name,
    });

    try {
      const res = await api.checkIn(uid, {
        mood,
        score: moodObj.score,
        energy,
        feelings,
        note: note.trim(),
      });
      if (res?.mimo) setMimo((prev) => ({ ...prev, ...res.mimo }));
      setPhrase(text);
      setMimoQuote(text);
      await saveCache({ mimoQuote: text });
      setShowHelp(res?.showHelpLines === true || moodObj.score <= 2);
      await refreshAll(uid);
      setStep('result');
    } catch (e) {
      Alert.alert('No se pudo guardar', e?.message || 'Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  function openHelp() {
    Alert.alert(
      'Buscar ayuda profesional',
      'Línea de la Vida: 800 911 2000. Es gratuita y atiende las 24 horas.\n\nSi estás en peligro inmediato, llama al 911.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Llamar a la Línea de la Vida', onPress: () => Linking.openURL('tel:8009112000') },
      ]
    );
  }

  // ---------------- Resultado ----------------
  if (step === 'result') {
    const moodObj = MOODS.find((m) => m.key === mood) || MOODS[3];
    const energyObj = ENERGY.find((e) => e.level === energy) || ENERGY[1];
    const gentle = moodObj.score <= 3 || energy === 1;

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.title, { color: theme.primary }]}>Check-In</Text>
          <Text style={[styles.heading, { color: theme.text }]}>
            {gentle ? 'Descansa un poco' : '¡Qué bien!'}
          </Text>
          <Text style={[styles.heading, { color: theme.text }]}>Gracias por contarlo</Text>

          <View style={[styles.card, styles.phraseCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <PetAvatar
              petId={mimo?.species}
              mood={mimo?.mood_state}
              accessory={mimo?.equipped_accessory}
              styleKey={mimo?.style_key || 'classic'}
              size={56}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardLabel, { color: theme.textMuted }]}>{name} te dice</Text>
              <Text style={[styles.phrase, { color: theme.text }]}>“{phrase}”</Text>
            </View>
          </View>

          <View style={[styles.card, styles.energyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View>
              <Text style={[styles.cardLabel, { color: theme.textMuted }]}>Energía base</Text>
              <Text style={[styles.energyText, { color: theme.text }]}>{energyObj.label}</Text>
            </View>
            <Ionicons name={energyObj.icon} size={44} color={energyObj.color} />
          </View>

          <BreathingCard petId={mimo?.species} mood="calm" />

          <Text style={[styles.note, { color: theme.textMuted }]}>
            Si te incomoda, regresa a tu respiración normal.
          </Text>

          <View style={styles.help}>
            <Text style={[styles.helpText, { color: theme.text, fontWeight: showHelp ? '800' : '600' }]}>
              ¿Te sientes mal?{'\n'}{name} te puede ayudar a buscar ayuda
            </Text>
            <TouchableOpacity
              onPress={openHelp}
              style={[styles.helpBtn, { backgroundColor: showHelp ? theme.primary : theme.card, borderColor: theme.primary }]}
            >
              <Text style={{ color: showHelp ? onPrimary : theme.primary, fontWeight: '700', fontSize: 14 }}>
                Buscar ayuda profesional ↗
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.done}>
            <Text style={{ color: theme.textMuted, fontWeight: '700' }}>Terminar</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------------- Formulario ----------------
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: theme.primary }]}>Check-In</Text>
          <Text style={[styles.heading, { color: theme.primary }]}>¿Cómo te sientes hoy?</Text>
          {editing && (
            <Text style={[styles.editingBadge, { color: theme.success || theme.primary }]}>
              Ya hiciste tu check-in de hoy ✓ Puedes modificarlo.
            </Text>
          )}

          {/* Ánimo */}
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.cardLabel, { color: theme.textMuted }]}>Ánimo</Text>
            <View style={styles.moodRow}>
              {MOODS.map((m) => {
                const on = mood === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    onPress={() => setMood(m.key)}
                    accessibilityLabel={m.label}
                    style={[
                      styles.moodBtn,
                      on && { backgroundColor: theme.selectedBg || theme.border, borderColor: theme.primary },
                    ]}
                  >
                    <Text style={{ fontSize: on ? 30 : 26, opacity: !mood || on ? 1 : 0.45 }}>{m.emoji}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Energía */}
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.cardLabel, { color: theme.textMuted }]}>Energía</Text>
            <View style={styles.energyRow}>
              {ENERGY.map((e) => {
                const on = energy === e.level;
                return (
                  <TouchableOpacity
                    key={e.level}
                    onPress={() => setEnergy(e.level)}
                    accessibilityLabel={`Energía ${e.label}`}
                    style={[
                      styles.energyBtn,
                      on && { backgroundColor: theme.selectedBg || theme.border, borderColor: theme.primary },
                    ]}
                  >
                    <Ionicons name={e.icon} size={36} color={e.color} style={{ opacity: !energy || on ? 1 : 0.4 }} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Cómo te sientes */}
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.cardLabel, { color: theme.textMuted }]}>¿Cómo te sientes?</Text>
            <View style={styles.chips}>
              {FEELINGS.map((f) => {
                const on = feelings.includes(f);
                return (
                  <TouchableOpacity
                    key={f}
                    onPress={() => toggleFeeling(f)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: on ? theme.primary : 'transparent',
                        borderColor: on ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ color: on ? onPrimary : theme.textMuted, fontWeight: '600', fontSize: 13 }}>{f}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Texto libre */}
          <Text style={[styles.cardLabel, { color: theme.textMuted, marginTop: 4 }]}>Descríbelo con tus palabras</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
            multiline
            value={note}
            onChangeText={setNote}
            placeholder="Escribe aquí si quieres..."
            placeholderTextColor={theme.textMuted}
          />

          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: theme.primary, opacity: saving ? 0.7 : 1 }]}
          >
            {saving ? (
              <ActivityIndicator color={onPrimary} />
            ) : (
              <Text style={[styles.saveText, { color: onPrimary }]}>{editing ? 'Actualizar' : 'Guardar'}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.done}>
            <Text style={{ color: theme.textMuted, fontWeight: '700' }}>Cancelar</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 22, gap: 12, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '800' },
  heading: { fontSize: 20, fontWeight: '700' },
  editingBadge: { fontSize: 12.5, fontWeight: '700' },
  card: { borderRadius: 18, borderWidth: 1.5, padding: 14, gap: 10 },
  cardLabel: { fontSize: 13, fontWeight: '700' },
  moodRow: { flexDirection: 'row', justifyContent: 'space-between' },
  moodBtn: {
    width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: 'transparent',
    alignItems: 'center', justifyContent: 'center',
  },
  energyRow: { flexDirection: 'row', justifyContent: 'space-around' },
  energyBtn: {
    width: 70, height: 56, borderRadius: 16, borderWidth: 1.5, borderColor: 'transparent',
    alignItems: 'center', justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 16, borderWidth: 1.5, paddingVertical: 8, paddingHorizontal: 14 },
  input: {
    borderRadius: 16, borderWidth: 1.5, padding: 12, fontSize: 14,
    minHeight: 100, textAlignVertical: 'top',
  },
  saveBtn: { borderRadius: 26, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  saveText: { fontSize: 15, fontWeight: '700' },
  done: { alignItems: 'center', paddingVertical: 10 },
  phraseCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  phrase: { fontSize: 14, fontStyle: 'italic', fontWeight: '600', lineHeight: 20 },
  energyCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  energyText: { fontSize: 18, fontWeight: '800' },
  note: { fontSize: 12, textAlign: 'center', fontStyle: 'italic' },
  help: { alignItems: 'center', gap: 10, marginTop: 4 },
  helpText: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  helpBtn: { borderRadius: 22, borderWidth: 1.5, paddingVertical: 10, paddingHorizontal: 22 },
});