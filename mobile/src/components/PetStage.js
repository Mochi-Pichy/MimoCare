import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import PetAvatar from './PetAvatar';
import { getDecor } from '../utils/catalog';

export default function PetStage({
  petId, mood, accessory, decor, styleKey = 'classic', size = 150, isPetting = false, children,
}) {
  const { theme } = useApp();
  const d = getDecor(decor);

  return (
    <View
      style={[
        styles.stage,
        { backgroundColor: d ? d.bg : theme.card, borderColor: theme.border },
      ]}
    >
      {d && <Text style={styles.scene}>{d.scene}</Text>}
      <PetAvatar
        petId={petId}
        mood={mood}
        accessory={accessory}
        styleKey={styleKey}
        isPetting={isPetting}
        size={size}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    borderWidth: 1.5,
    paddingVertical: 22,
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  scene: { fontSize: 22, letterSpacing: 8, marginBottom: 10, opacity: 0.9 },
});