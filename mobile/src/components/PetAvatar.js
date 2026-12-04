import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Easing } from 'react-native';
import { getPet } from '../utils/pets';
import { useApp } from '../context/AppContext';
import MimoAvatar from './MimoAvatar';

export default function PetAvatar({
  petId,
  size = 120,
  animated = true,
  circle = true,
  mood = 'calm',
  accessory = null,
  styleKey = 'classic',
  isPetting = false,
}) {
  const { theme } = useApp();
  const float = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const wiggle = useRef(new Animated.Value(0)).current;

  const duration = mood === 'tired' ? 1800 : mood === 'happy' ? 800 : 1100;

  // Respiración continua
  useEffect(() => {
    if (!animated) {
      float.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [animated, duration, float]);

  // Saltito al cambiar de mascota
  useEffect(() => {
    pop.setValue(0.85);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
  }, [petId, pop]);

  // Meneo al acariciar
  useEffect(() => {
    if (!isPetting) return;
    Animated.sequence([
      Animated.timing(wiggle, { toValue: 1, duration: 120, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: -1, duration: 240, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 0, duration: 120, useNativeDriver: true }),
    ]).start();
  }, [isPetting, wiggle]);

  // La criatura original usa tu dibujo de siempre
  if (petId === 'original') {
    return (
      <MimoAvatar
        species="original"
        mood={mood}
        accessory={accessory}
        styleKey={styleKey}
        isPetting={isPetting}
        size={size}
      />
    );
  }

  const pet = getPet(petId);
  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.05] });
  const scaleY = float.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });
  const scaleX = float.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] });
  const rotate = wiggle.interpolate({ inputRange: [-1, 1], outputRange: ['-8deg', '8deg'] });

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: circle ? theme.accentLilac : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {pet.image ? (
        <Animated.Image
          source={pet.image}
          resizeMode="contain"
          style={{
            width: size * 0.85,
            height: size * 0.85,
            transform: [{ translateY }, { scaleX }, { scaleY }, { scale: pop }, { rotate }],
          }}
        />
      ) : (
        <Text style={{ fontSize: size * 0.5 }}>{pet.emoji}</Text>
      )}
    </View>
  );
}