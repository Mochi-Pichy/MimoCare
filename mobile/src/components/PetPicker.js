import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { PETS } from '../utils/pets';
import PetAvatar from './PetAvatar';
import { useApp } from '../context/AppContext';

export default function PetPicker({ value, onChange, options }) {
  const { theme } = useApp();
  const list = Array.isArray(options) && options.length ? options : PETS;

  return (
    <View style={styles.grid}>
      {list.map((p) => {
        const selected = value === p.id;
        return (
          <Pressable
            key={p.id}
            onPress={() => onChange(p.id)}
            style={[
              styles.card,
              {
                backgroundColor: selected ? theme.selectedBg || theme.card : theme.card,
                borderColor: selected ? theme.primary : theme.border,
              },
            ]}
          >
            <PetAvatar petId={p.id} size={64} animated={selected} />
            <Text style={[styles.label, { color: theme.text }]} numberOfLines={1}>
              {p.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: {
    width: '31%',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  label: { marginTop: 8, fontSize: 12, fontWeight: '600' },
});