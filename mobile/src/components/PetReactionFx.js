import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path, Polygon, Circle, G } from 'react-native-svg';

export default function PetReactionFx({ triggerKey = 0, mode = 'pet' }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!triggerKey) return;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 950,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [triggerKey, mode, anim]);

  if (!triggerKey) return null;

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, -28],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.2, 0.8, 1],
    outputRange: [0, 1, 1, 0],
  });

  const scale = anim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0.65, 1.12, 0.92],
  });

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View style={{ opacity, transform: [{ translateY }, { scale }] }}>
        <Svg width={210} height={120} viewBox="0 0 210 120">
          {/* Izquierda: corazón o estrella */}
          <G transform="translate(38, 56)">
            {mode === 'play' ? (
              <Polygon
                points="0,-12 4,-4 12,0 4,4 0,12 -4,4 -12,0 -4,-4"
                fill="#FFD166"
                stroke="#2B2D42"
                strokeWidth="2"
              />
            ) : (
              <Path
                d="M 0 11 C -11 2, -17 -7, -9 -13 C -4 -17, 0 -11, 0 -8 C 0 -11, 4 -17, 9 -13 C 17 -7, 11 2, 0 11 Z"
                fill="#FF758F"
                stroke="#2B2D42"
                strokeWidth="2"
              />
            )}
          </G>

          {/* Centro arriba: destello */}
          <G transform="translate(105, 24)">
            <Polygon
              points="0,-10 3.2,-3.2 10,0 3.2,3.2 0,10 -3.2,3.2 -10,0 -3.2,-3.2"
              fill={mode === 'play' ? '#72EFDD' : '#FFB3C6'}
              stroke="#2B2D42"
              strokeWidth="1.8"
            />
          </G>

          {/* Derecha: corazón o burbuja */}
          <G transform="translate(172, 52)">
            {mode === 'play' ? (
              <Circle cx="0" cy="0" r="9" fill="#90E0EF" stroke="#2B2D42" strokeWidth="2" />
            ) : (
              <Path
                d="M 0 9 C -9 2, -14 -5, -7 -10 C -3 -13, 0 -9, 0 -6 C 0 -9, 3 -13, 7 -10 C 14 -5, 9 2, 0 9 Z"
                fill="#FF8FA3"
                stroke="#2B2D42"
                strokeWidth="2"
              />
            )}
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 4,
    zIndex: 12,
  },
});