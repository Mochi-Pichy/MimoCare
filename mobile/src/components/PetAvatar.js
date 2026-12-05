import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Easing } from 'react-native';
import { getPet, PETS } from '../utils/pets';
import { getAccessory, NATIVE_ORIGINAL_ACCESSORIES } from '../utils/catalog';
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

  useEffect(() => {
    pop.setValue(0.85);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
  }, [petId, pop]);

  useEffect(() => {
    if (!isPetting) return;
    Animated.sequence([
      Animated.timing(wiggle, { toValue: 1, duration: 120, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: -1, duration: 240, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.timing(wiggle, { toValue: 0, duration: 120, useNativeDriver: true }),
    ]).start();
  }, [isPetting, wiggle]);

  const fallbackPet = PETS?.[0] || { id: 'original', label: 'Original', emoji: '✨' };
  const pet = getPet(petId) || fallbackPet;
  const isOriginal = pet.id === 'original';
  const acc = getAccessory(accessory);
  const nativeAcc = isOriginal && NATIVE_ORIGINAL_ACCESSORIES.includes(accessory);

  const badge =
    acc && !nativeAcc ? (
      <Text style={{ position: 'absolute', top: size * 0.02, right: size * 0.02, fontSize: size * 0.26 }}>
        {acc.emoji}
      </Text>
    ) : null;

  if (isOriginal) {
    const avatar = (
      <MimoAvatar
        species="original"
        mood={mood}
        accessory={nativeAcc ? accessory : null}
        styleKey={styleKey}
        isPetting={isPetting}
        size={size}
      />
    );
    if (!badge) return avatar;
    return (
      <View style={{ width: size, height: size }}>
        {avatar}
        {badge}
      </View>
    );
  }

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
        backgroundColor: circle ? (theme.accentLilac || theme.card) : 'transparent',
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
        <Text style={{ fontSize: size * 0.5 }}>{pet.emoji || '✨'}</Text>
      )}
      {badge}
    </View>
  );
}