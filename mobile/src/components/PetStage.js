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
  transparentBg = true,
  children,
}) {
  const { theme } = useApp();

  return (
    <View
      style={[
        styles.stage,
        {
          backgroundColor: transparentBg ? 'transparent' : theme.card,
          borderColor: 'transparent',
        },
      ]}
    >
      {decor ? <DecorScene decor={decor} fallbackBg="transparent" /> : null}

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
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingVertical: 14,
  },
});