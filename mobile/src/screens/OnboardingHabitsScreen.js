import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

const PRESET_HABITS = [
  { id: 'water', title: 'Beber agua', subtitle: 'Un vaso, una pausa para ti', icon: 'water-outline', badgeBg: '#E3F4EC' },
  { id: 'move', title: 'Mover mi cuerpo', subtitle: '10 minutos a mi ritmo', icon: 'leaf-outline', badgeBg: '#FFE5D4' },
  { id: 'sleep', title: 'Dormir mejor', subtitle: 'Desconectar para descansar', icon: 'moon-outline', badgeBg: '#E8E4F8' },
  { id: 'pause', title: 'Hacer una pausa', subtitle: 'Respirar y volver a mí', icon: 'heart-outline', badgeBg: '#FBE4E6' },
];

export default function OnboardingHabitsScreen({ navigation }) {
  const { theme, userId, setHabits, refreshAll } = useApp();
  const [selected, setSelected] = useState(['water', 'move', 'sleep']);

  function toggleHabit(id) {
    if (selected.includes(id)) {
      setSelected(selected.filter((item) => item !== id));
    } else {
      if (selected.length >= 3) {
        Alert.alert('Máximo 3 hábitos', 'Empieza con hasta 3 hábitos para ir sin presión. Luego podrás agregar más.');
        return;
      }
      setSelected([...selected, id]);
    }
  }

  async function handleFinish() {
    if (selected.length === 0) {
      Alert.alert('Elige al menos 1', 'Selecciona un hábito pequeño para empezar juntos.');
      return;
    }
    const chosen = PRESET_HABITS.filter((h) => selected.includes(h.id)).map(({ title, subtitle, icon }) => ({
      title,
      subtitle,
      icon,
    }));

    try {
      await api.createHabits(userId, chosen);
      await refreshAll(userId);
    } catch (_) {
      setHabits(chosen.map((h, i) => ({ ...h, id: i + 1, status: 'pending' })));
    }
    navigation.replace('MainTabs');
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backRow}>
        <Ionicons name="chevron-back" size={20} color={theme.primaryDark} />
        <Text style={[styles.stepTag, { color: theme.primaryDark }]}>TU PRIMER PASO</Text>
      </TouchableOpacity>

      <Text style={[styles.title, { color: theme.text }]}>Cuidarte empieza{'\n'}por algo pequeño</Text>
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>
        Elige hasta 3 hábitos para comenzar. Siempre puedes cambiarlos después.
      </Text>

      <View style={styles.list}>
        {PRESET_HABITS.map((item) => {
          const active = selected.includes(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => toggleHabit(item.id)}
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: active ? theme.primary : theme.border },
              ]}
            >
              <View style={[styles.iconBox, { backgroundColor: item.badgeBg }]}>
                <Ionicons name={item.icon} size={22} color={theme.primaryDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
                <Text style={[styles.cardSub, { color: theme.textMuted }]}>{item.subtitle}</Text>
              </View>
              <Ionicons
                name={active ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={active ? theme.primary : theme.border}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.counter, { color: theme.textMuted }]}>
        {selected.length} hábitos elegidos · sin presión, sin prisa
      </Text>

      <TouchableOpacity style={[styles.ctaBtn, { backgroundColor: theme.accentMint }]} onPress={handleFinish}>
        <Text style={[styles.ctaText, { color: theme.text }]}>Listo, vamos juntos  →</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'space-between' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepTag: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  title: { fontSize: 28, fontWeight: '800', lineHeight: 34 },
  subtitle: { fontSize: 14, lineHeight: 20 },
  list: { gap: 12 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 20, borderWidth: 1.5, gap: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSub: { fontSize: 13 },
  counter: { textAlign: 'center', fontSize: 13 },
  ctaBtn: { borderRadius: 26, paddingVertical: 16, alignItems: 'center' },
  ctaText: { fontSize: 16, fontWeight: '700' },
});