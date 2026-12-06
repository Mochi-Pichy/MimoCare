import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import PetAvatar from './PetAvatar';
import DecorScene from './DecorScene';
import PetReactionFx from './PetReactionFx';

export default function PetStage({
  petId,
  size = 150,
  mood = 'calm',
  accessory = null,
  decor = null,
  styleKey = 'classic',
  isPetting = false,
  reactionKey = 0,
  reactionMode = 'pet',
  children,
}) {
  const { theme } = useApp();

  return (
    <View
      style={[
        styles.stage,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      <DecorScene decor={decor} fallbackBg={theme.card} />

      <PetReactionFx triggerKey={reactionKey} mode={reactionMode} />

      <PetAvatar
        petId={petId}
        size={size}
        mood={mood}
        accessory={accessory}
        styleKey={styleKey}
        isPetting={isPetting}
        circle={false}
      />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    minHeight: 190,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingVertical: 14,
  },
});