import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import PetAvatar from '../components/PetAvatar';
import PetPicker from '../components/PetPicker';

export const PET_SPECIES = [
  { id: 'original', label: 'Original', emoji: '✨' },
  { id: 'perrito', label: 'Perrito', emoji: '🐶' },
  { id: 'gatito', label: 'Gatito', emoji: '🐱' },
  { id: 'tortuga', label: 'Tortuga', emoji: '🐢' },
  { id: 'panda', label: 'Panda', emoji: '🐼' },
  { id: 'conejito', label: 'Conejito', emoji: '🐰' },
];

export default function OnboardingMimoScreen({ navigation }) {
  const { theme, userId, setMimo } = useApp();
  const [species, setSpecies] = useState('original');
  const [name, setName] = useState('Mimo');
  const [saving, setSaving] = useState(false);

  async function handleContinue() {
    if (saving) return;
    const effectiveUserId = userId || api.getCurrentUserId?.();
    if (!effectiveUserId) {
      Alert.alert('Sesión no encontrada', 'Vuelve a iniciar sesión o entra como invitado.');
      return;
    }

    const finalName = name.trim() || 'Mimo';
    setSaving(true);
    try {
      const updated = await api.updateMimo(effectiveUserId, { name: finalName, species });
      setMimo((prev) => ({ ...prev, ...updated }));
      navigation.navigate('OnboardingHabits');
    } catch (e) {
      Alert.alert('No se pudo guardar', e?.message || 'Error desconocido');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Encabezado y progreso */}
          <View style={styles.header}>
            <Text style={[styles.brand, { color: theme.primary }]}>MIMO</Text>
            <Text style={[styles.tag, { color: theme.textMuted }]}>TU COMPAÑERO DIARIO</Text>
          </View>
          <View style={styles.progress}>
            <View style={[styles.bar, { backgroundColor: theme.primary }]} />
            <View style={[styles.bar, { backgroundColor: theme.border }]} />
          </View>

          {/* Mascota elegida */}
          <View style={styles.avatar}>
            <PetAvatar petId={species} size={130} />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>Hola, ¿nos cuidamos juntos?</Text>

          {/* Elección */}
          <Text style={[styles.label, { color: theme.textMuted }]}>Elige a tu compañero</Text>
          <PetPicker value={species} onChange={setSpecies} options={PET_SPECIES} />

          {/* Nombre */}
          <Text style={[styles.label, { color: theme.textMuted, marginTop: 24 }]}>
            ¿Cómo se llama?
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={20}
            placeholder="Mimo"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { backgroundColor: theme.card, color: theme.text, borderColor: theme.border },
            ]}
          />

          {/* Continuar */}
          <Pressable
            onPress={handleContinue}
            disabled={saving}
            style={[styles.button, { backgroundColor: theme.primary, opacity: saving ? 0.7 : 1 }]}
          >
            {saving ? (
              <ActivityIndicator color={theme.onPrimary || '#fff'} />
            ) : (
              <Text style={[styles.buttonText, { color: theme.onPrimary || '#fff' }]}>
                Continuar  →
              </Text>
            )}
          </Pressable>

          <Text style={[styles.footer, { color: theme.textMuted }]}>
            Podrás cambiar su apariencia más adelante
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 24, fontWeight: '800' },
  tag: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
  progress: { flexDirection: 'row', gap: 8, marginTop: 12 },
  bar: { flex: 1, height: 4, borderRadius: 2 },
  avatar: { alignItems: 'center', marginTop: 28 },
  title: { textAlign: 'center', fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 24 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 10 },
  input: {
    borderWidth: 1.5,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 15,
  },
  button: {
    marginTop: 32,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  footer: { textAlign: 'center', fontSize: 12, marginTop: 16 },
});