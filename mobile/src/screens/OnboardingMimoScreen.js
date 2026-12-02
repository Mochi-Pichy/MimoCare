import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import MimoAvatar from '../components/MimoAvatar';

export default function OnboardingMimoScreen({ navigation }) {
  const { theme, userId, mimo, setMimo, refreshAll } = useApp();
  const [name, setName] = useState(mimo.name || 'MIMO');
  const [species, setSpecies] = useState(mimo.species || 'original');
  const [saving, setSaving] = useState(false);

  async function handleStart() {
    if (saving) return;
    setSaving(true);
    const cleanName = name.trim() || 'MIMO';

    setMimo((prev) => ({ ...prev, name: cleanName, species }));
    await api.saveCache({ mimo: { ...mimo, name: cleanName, species } });

    try {
      await api.updateMimo(userId, { name: cleanName, species });
      await refreshAll(userId);
    } catch (_) {}
    setSaving(false);
    navigation.replace('MainTabs');
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={styles.topHeader}>
        <Text style={[styles.brand, { color: theme.primaryDark }]}>mimo</Text>
        <Text style={[styles.tag, { color: theme.textMuted }]}>BIENESTAR A TU RITMO</Text>
      </View>

      <View style={[styles.pillBadge, { backgroundColor: theme.cardMint }]}>
        <Text style={[styles.pillText, { color: theme.primaryDark }]}>HOLA, SOY {name.trim().toUpperCase() || 'MIMO'}</Text>
      </View>

      <View style={styles.avatarWrap}>
        <MimoAvatar species={species} mood="calm" styleKey={mimo.style_key || 'classic'} size={156} />
        <View style={[styles.shadow, { backgroundColor: theme.border }]} />
      </View>

      <Text style={[styles.title, { color: theme.text }]}>Tu nuevo compañero{'\n'}de bienestar</Text>
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>
        MIMO crecerá contigo. No busques la{'\n'}perfección, busca sentirte mejor
      </Text>

      <View style={styles.section}>
        <Text style={[styles.label, { color: theme.text }]}>Ponle un nombre a tu MIMO</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: theme.card, color: theme.text, borderColor: theme.border },
          ]}
          value={name}
          onChangeText={setName}
          placeholder="MIMO"
          placeholderTextColor={theme.textMuted}
          maxLength={16}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: theme.text }]}>Elige su especie</Text>
        <View style={styles.speciesRow}>
          <TouchableOpacity
            onPress={() => setSpecies('original')}
            style={[
              styles.speciesBtn,
              {
                backgroundColor: species === 'original' ? theme.cardMint : theme.card,
                borderColor: species === 'original' ? theme.primary : theme.border,
              },
            ]}
          >
            {species === 'original' ? (
              <Ionicons name="checkmark" size={16} color={theme.primaryDark} />
            ) : (
              <View style={[styles.radioDot, { borderColor: theme.textMuted }]} />
            )}
            <Text style={[styles.speciesText, { color: theme.text }]}>Criatura original</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSpecies('dog')}
            style={[
              styles.speciesBtn,
              {
                backgroundColor: species === 'dog' ? theme.cardMint : theme.card,
                borderColor: species === 'dog' ? theme.primary : theme.border,
              },
            ]}
          >
            {species === 'dog' ? (
              <Ionicons name="checkmark" size={16} color={theme.primaryDark} />
            ) : (
              <View style={[styles.radioDot, { borderColor: theme.textMuted }]} />
            )}
            <Text style={[styles.speciesText, { color: theme.text }]}>Perrito</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.ctaBtn, { backgroundColor: theme.accentMint, opacity: saving ? 0.7 : 1 }]}
        onPress={handleStart}
        disabled={saving}
      >
        <Text style={[styles.ctaText, { color: theme.text }]}>
          {saving ? 'Preparando...' : 'Comenzar mi viaje'}
        </Text>
        <Ionicons name="arrow-forward" size={18} color={theme.text} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingVertical: 14, justifyContent: 'space-between' },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  tag: { fontSize: 10, fontWeight: '700', letterSpacing: 1.1 },
  pillBadge: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
  },
  pillText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  avatarWrap: { alignItems: 'center', justifyContent: 'center' },
  shadow: { width: 88, height: 12, borderRadius: 50, marginTop: 4, opacity: 0.4 },
  title: { fontSize: 25, fontWeight: '800', textAlign: 'center', lineHeight: 31 },
  subtitle: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  section: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  speciesRow: { flexDirection: 'row', gap: 10 },
  speciesBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  radioDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  speciesText: { fontSize: 13, fontWeight: '700' },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 26,
  },
  ctaText: { fontSize: 16, fontWeight: '800' },
});