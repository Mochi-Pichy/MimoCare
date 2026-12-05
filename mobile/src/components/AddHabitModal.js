import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';

const KINDS = {
  vez:  { label: 'Por vez',  unit: 'vez',  plural: 'veces', icon: 'sparkles-outline' },
  hora: { label: 'Por hora', unit: 'hora', plural: 'horas', icon: 'time-outline' },
};

export default function AddHabitModal({ visible, onClose, onSave }) {
  const { theme } = useApp();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [kind, setKind] = useState('vez');
  const [goal, setGoal] = useState(1);

  const k = KINDS[kind];
  const max = kind === 'hora' ? 24 : 20;
  const onPrimary = theme.onPrimary || '#fff';

  function reset() {
    setTitle('');
    setSubtitle('');
    setKind('vez');
    setGoal(1);
  }

  function close() {
    reset();
    onClose();
  }

  function changeKind(next) {
    setKind(next);
    setGoal(1);
  }

  async function save() {
    if (!title.trim()) return;
    const ok = await onSave({
      title: title.trim(),
      subtitle: subtitle.trim() || 'A mi propio ritmo',
      icon: k.icon,
      goal,
      unit: k.unit,
      unitPlural: k.plural,
      step: 1,
    });
    if (ok) reset();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.title, { color: theme.text }]}>Nuevo hábito</Text>

          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            placeholder="Ej. Leer, meditar, caminar"
            placeholderTextColor={theme.textMuted}
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            placeholder="Subtítulo opcional (ej. Antes de dormir)"
            placeholderTextColor={theme.textMuted}
            value={subtitle}
            onChangeText={setSubtitle}
          />

          <Text style={[styles.label, { color: theme.textMuted }]}>¿Cómo lo vas a medir?</Text>
          <View style={styles.segment}>
            {Object.entries(KINDS).map(([key, v]) => {
              const on = kind === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => changeKind(key)}
                  style={[
                    styles.segBtn,
                    { backgroundColor: on ? theme.primary : 'transparent', borderColor: on ? theme.primary : theme.border },
                  ]}
                >
                  <Ionicons name={v.icon} size={16} color={on ? onPrimary : theme.textMuted} />
                  <Text style={{ color: on ? onPrimary : theme.textMuted, fontWeight: '700' }}>{v.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.goalRow}>
            <Text style={[styles.label, { color: theme.text, marginBottom: 0 }]}>Meta diaria</Text>
            <View style={styles.stepper}>
              <TouchableOpacity onPress={() => setGoal((g) => Math.max(1, g - 1))} hitSlop={8}>
                <Ionicons name="remove-circle-outline" size={28} color={theme.primary} />
              </TouchableOpacity>
              <Text style={[styles.goalText, { color: theme.text }]}>
                {goal} {goal === 1 ? k.unit : k.plural}
              </Text>
              <TouchableOpacity onPress={() => setGoal((g) => Math.min(max, g + 1))} hitSlop={8}>
                <Ionicons name="add-circle-outline" size={28} color={theme.primary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.btns}>
            <TouchableOpacity onPress={close} style={styles.cancel}>
              <Text style={{ color: theme.textMuted, fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={save} style={[styles.confirm, { backgroundColor: theme.primary }]}>
              <Text style={{ color: onPrimary, fontWeight: '700' }}>Guardar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  card: { borderRadius: 24, padding: 20, gap: 12 },
  title: { fontSize: 18, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 14 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
  segment: { flexDirection: 'row', gap: 10 },
  segBtn: {
    flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, borderRadius: 16, borderWidth: 1.5,
  },
  goalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalText: { fontSize: 14, fontWeight: '700', minWidth: 78, textAlign: 'center' },
  btns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, alignItems: 'center', marginTop: 4 },
  cancel: { paddingVertical: 10, paddingHorizontal: 12 },
  confirm: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 18 },
});