import React, { useMemo, useState, useEffect } from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';

const PHRASES_BY_MOOD = {
  happy: [
    '¡Qué bonito verte por aquí! Vamos paso a paso, a tu ritmo.',
    'Hoy no se trata de perfección, sino de cuidarte con cariño.',
    'Cada pequeño avance cuenta. Estoy contigo.',
  ],
  tired: [
    'Si hoy traes poca energía, bajar el ritmo también es cuidarte.',
    'No tienes que hacerlo todo hoy; con un detalle pequeño basta.',
    'Respira suave. Aquí no hay presión ni juicios.',
  ],
  sad: [
    'Hoy puede sentirse pesadito, y está bien ir despacio.',
    'No estás solo/a. Hacemos lo que se pueda hoy, sin exigencias.',
    'Un paso chiquito y amable contigo hoy ya es suficiente.',
  ],
  neutral: [
    'Aquí estoy para acompañarte hoy, sin prisas.',
    'Elige lo que se sienta más amable contigo en este momento.',
    'A tu ritmo siempre; lo importante es cómo te sientes.',
  ],
};

function resolveMoodKey(mimo) {
  const raw = String(mimo?.mood || mimo?.mood_state || mimo?.state || '').toLowerCase();
  if (raw.includes('sad') || raw.includes('triste') || raw.includes('down')) {
    return 'sad';
  }
  if (raw.includes('tired') || raw.includes('cansad') || raw.includes('sleep')) {
    return 'tired';
  }
  if (raw.includes('happy') || raw.includes('feliz') || raw.includes('joy')) {
    return 'happy';
  }
  if (typeof mimo?.energy === 'number' && mimo.energy <= 30) {
    return 'tired';
  }
  return 'happy';
}

export default function PetSupportBubble({ mimo, theme, customPhrase, onCycle }) {
  const moodKey = resolveMoodKey(mimo);
  const pool = PHRASES_BY_MOOD[moodKey] || PHRASES_BY_MOOD.neutral;
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [moodKey, customPhrase]);

  const phrase = useMemo(() => {
    if (customPhrase && idx === 0) return customPhrase;
    return pool[idx % pool.length];
  }, [customPhrase, idx, pool]);

  const petName = mimo?.name || 'Mimo';

  function handlePress() {
    if (customPhrase && idx === 0 && typeof onCycle === 'function') {
      onCycle();
    }
    setIdx((prev) => prev + 1);
  }

  return (
    <Pressable
      onPress={handlePress}
      style={[
        styles.bubble,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: theme.primaryDark || theme.primary },
        ]}
      >
        {petName} te dice · toca para cambiar
      </Text>
      <Text style={[styles.text, { color: theme.text }]}>“{phrase}”</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bubble: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 4,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
  },
});