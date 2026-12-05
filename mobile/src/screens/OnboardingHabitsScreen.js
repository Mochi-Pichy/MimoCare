import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import PetAvatar from '../components/PetAvatar';
import { HABIT_PRESETS as HABIT_OPTIONS } from '../utils/habitPresets';

const SUPPORT_PHRASES = [
  'Hoy no se trata de hacerlo perfecto, sino de ir a tu ritmo.',
  'Un pequeño paso cuenta. Aquí estoy para acompañarte sin juicios.',
  'Elige lo que se sienta amable contigo hoy; siempre podrás ajustar después.',
  'Cuidarte también es descansar y avanzar poquito a poquito.',
];

export default function OnboardingHabitsScreen({ navigation }) {
  const { theme, userId, mimo, setHabits, refreshAll } = useApp();
  const [selected, setSelected] = useState(['agua']);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  const activePhrase = useMemo(() => {
    if (selected.length === 0) {
      return 'Si hoy prefieres empezar despacio, está bien. Elige cuando te sientas listo.';
    }
    if (selected.length >= 4) {
      return '¡Qué entusiasmo! Recuerda que puedes empezar con calma y sumar a tu tiempo.';
    }
    return SUPPORT_PHRASES[phraseIndex % SUPPORT_PHRASES.length];
  }, [selected.length, phraseIndex]);

  function cyclePhrase() {
    setPhraseIndex((prev) => (prev + 1) % SUPPORT_PHRASES.length);
  }

  function toggle(key) {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  async function handleStart() {
    if (saving) return;
    if (selected.length === 0) {
      Alert.alert(
        'Elige al menos un hábito',
        'Podrás cambiarlos o agregar más después.'
      );
      return;
    }

    const effectiveUserId = userId || api.getCurrentUserId?.();
    if (!effectiveUserId) {
      Alert.alert(
        'Sesión no encontrada',
        'Vuelve a iniciar sesión o entra como invitado.'
      );
      return;
    }

    setSaving(true);
    try {
      const chosen = HABIT_OPTIONS.filter((h) => selected.includes(h.key)).map(
        ({ key, ...habit }) => habit
      );

      const list = await api.addHabits(effectiveUserId, chosen);
      if (typeof setHabits === 'function') {
        setHabits(list);
      }
      if (typeof refreshAll === 'function') {
        await refreshAll(effectiveUserId);
      }

      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    } catch (e) {
      Alert.alert('No se pudo guardar', e?.message || 'Error desconocido');
    } finally {
      setSaving(false);
    }
  }

  const petName = mimo?.name || 'Tu compañero';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Progreso (paso 2 de 2) */}
        <View style={styles.progress}>
          <View style={[styles.bar, { backgroundColor: theme.primary }]} />
          <View style={[styles.bar, { backgroundColor: theme.primary }]} />
        </View>

        <View style={styles.avatar}>
          <Pressable onPress={cyclePhrase} style={styles.avatarTap}>
            <PetAvatar petId={mimo?.species || 'mimo'} size={100} />
          </Pressable>

          <Pressable
            onPress={cyclePhrase}
            style={[
              styles.quoteBubble,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.quoteAuthor, { color: theme.primaryDark || theme.primary }]}>
              {petName} dice:
            </Text>
            <Text style={[styles.quoteText, { color: theme.text }]}>
              “{activePhrase}”
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.title, { color: theme.text }]}>¡Bienvenido!</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Selecciona los hábitos que quieras mejorar
        </Text>

        {/* Tarjetas de hábitos */}
        <View style={styles.grid}>
          {HABIT_OPTIONS.map((h) => {
            const on = selected.includes(h.key);
            return (
              <Pressable
                key={h.key}
                onPress={() => toggle(h.key)}
                style={[
                  styles.card,
                  {
                    backgroundColor: on
                      ? theme.selectedBg || theme.card
                      : theme.card,
                    borderColor: on ? theme.primary : theme.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.check,
                    {
                      backgroundColor: on
                        ? theme.success || theme.primary
                        : 'transparent',
                      borderColor: on
                        ? theme.success || theme.primary
                        : theme.border,
                    },
                  ]}
                >
                  {on && <Ionicons name="checkmark" size={14} color="#fff" />}
                </View>
                <Ionicons name={h.icon} size={30} color={theme.primary} />
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  {h.title}
                </Text>
                <Text style={[styles.cardSub, { color: theme.textMuted }]}>
                  {h.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={handleStart}
          disabled={saving}
          style={[
            styles.button,
            { backgroundColor: theme.primary, opacity: saving ? 0.7 : 1 },
          ]}
        >
          {saving ? (
            <ActivityIndicator color={theme.onPrimary || '#fff'} />
          ) : (
            <Text
              style={[styles.buttonText, { color: theme.onPrimary || '#fff' }]}
            >
              Empezar
            </Text>
          )}
        </Pressable>

        <Text style={[styles.footer, { color: theme.textMuted }]}>
          Podrás personalizar tus hábitos más adelante...
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingBottom: 40 },
  progress: { flexDirection: 'row', gap: 8 },
  bar: { flex: 1, height: 4, borderRadius: 2 },
  avatar: { alignItems: 'center', marginTop: 22 },
  avatarTap: { borderRadius: 60 },
  quoteBubble: {
    marginTop: 12,
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  quoteAuthor: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 3,
  },
  quoteText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontStyle: 'italic',
  },
  title: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 16,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 14,
    marginTop: 6,
    marginBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  card: {
    width: '48%',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 8,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  check: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { marginTop: 10, fontSize: 14, fontWeight: '700' },
  cardSub: { marginTop: 2, fontSize: 12 },
  button: {
    marginTop: 32,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  footer: { textAlign: 'center', fontSize: 12, marginTop: 16 },
});