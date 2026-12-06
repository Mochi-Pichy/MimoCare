import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Circle,
  Ellipse,
  Path,
  G,
} from 'react-native-svg';

const DECOR_ALIASES = {
  garden: 'garden',
  jardin: 'garden',
  jardín: 'garden',
  flowers: 'garden',
  flores: 'garden',
  sky: 'sky',
  cielo: 'sky',
  sunset: 'sunset',
  atardecer: 'sunset',
  night: 'night',
  noche: 'night',
  snow: 'snow',
  nevado: 'snow',
  beach: 'beach',
  playa: 'beach',
};

const AnimatedG = Animated.createAnimatedComponent(G);

export default function DecorScene({ decor, fallbackBg = '#F7EFE6' }) {
  const key = DECOR_ALIASES[decor] || null;
  const drift = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    drift.setValue(0);
    pulse.setValue(0);

    const driftLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: -1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    driftLoop.start();
    pulseLoop.start();

    return () => {
      driftLoop.stop();
      pulseLoop.stop();
    };
  }, [key, drift, pulse]);

  if (!key) {
    return <View style={[StyleSheet.absoluteFill, { backgroundColor: fallbackBg }]} />;
  }

  const cloudX = drift.interpolate({
    inputRange: [-1, 1],
    outputRange: [-8, 8],
  });

  const swayDeg = drift.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-4.5deg', '4.5deg'],
  });

  const snowFallY = drift.interpolate({
    inputRange: [-1, 1],
    outputRange: [-10, 14],
  });

  const starOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#CBEFFF" />
            <Stop offset="100%" stopColor="#EAF8FF" />
          </LinearGradient>
          <LinearGradient id="gardenGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#E3F7E8" />
            <Stop offset="62%" stopColor="#F5FBF5" />
            <Stop offset="100%" stopColor="#AEE3B8" />
          </LinearGradient>
          <LinearGradient id="sunsetGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FF9E7D" />
            <Stop offset="55%" stopColor="#FFD180" />
            <Stop offset="100%" stopColor="#FFE8B3" />
          </LinearGradient>
          <LinearGradient id="nightGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#2B2D5C" />
            <Stop offset="65%" stopColor="#46498A" />
            <Stop offset="100%" stopColor="#696BB0" />
          </LinearGradient>
          <LinearGradient id="snowGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#D6ECFF" />
            <Stop offset="65%" stopColor="#F2F9FF" />
            <Stop offset="100%" stopColor="#DCEEFF" />
          </LinearGradient>
          <LinearGradient id="beachGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#B8ECFF" />
            <Stop offset="58%" stopColor="#E6F9FF" />
            <Stop offset="60%" stopColor="#7AD7E8" />
            <Stop offset="76%" stopColor="#58C4D8" />
            <Stop offset="78%" stopColor="#FDE6B8" />
            <Stop offset="100%" stopColor="#F6D192" />
          </LinearGradient>
        </Defs>

        {/* Jardín de flores unificado */}
        {key === 'garden' && (
          <G>
            <Rect x="0" y="0" width="320" height="220" fill="url(#gardenGrad)" />
            <Ellipse cx="65" cy="212" rx="140" ry="42" fill="#A5DCAC" />
            <Ellipse cx="255" cy="214" rx="145" ry="44" fill="#8FD198" />

            <AnimatedG style={{ transform: [{ translateX: cloudX }] }}>
              <Circle cx="72" cy="46" r="15" fill="#FFFFFF" opacity="0.85" />
              <Circle cx="88" cy="42" r="18" fill="#FFFFFF" opacity="0.85" />
              <Circle cx="104" cy="47" r="14" fill="#FFFFFF" opacity="0.85" />
            </AnimatedG>

            <AnimatedG style={{ transform: [{ rotate: swayDeg }], transformOrigin: '48px 182px' }}>
              <Path d="M 48 182 L 48 156" stroke="#4D8B56" strokeWidth="3" strokeLinecap="round" />
              <Circle cx="48" cy="152" r="8.5" fill="#FF9EBB" />
              <Circle cx="48" cy="152" r="3.2" fill="#FFD166" />
            </AnimatedG>

            <AnimatedG style={{ transform: [{ rotate: swayDeg }], transformOrigin: '84px 192px' }}>
              <Path d="M 84 192 L 84 170" stroke="#4D8B56" strokeWidth="2.8" strokeLinecap="round" />
              <Circle cx="84" cy="167" r="7" fill="#CDB4DB" />
              <Circle cx="84" cy="167" r="2.8" fill="#FFF3B0" />
            </AnimatedG>

            <AnimatedG style={{ transform: [{ rotate: swayDeg }], transformOrigin: '240px 192px' }}>
              <Path d="M 240 192 L 240 170" stroke="#4D8B56" strokeWidth="2.8" strokeLinecap="round" />
              <Circle cx="240" cy="167" r="7" fill="#FFC2D1" />
              <Circle cx="240" cy="167" r="2.8" fill="#FFD166" />
            </AnimatedG>

            <AnimatedG style={{ transform: [{ rotate: swayDeg }], transformOrigin: '274px 182px' }}>
              <Path d="M 274 182 L 274 156" stroke="#4D8B56" strokeWidth="3" strokeLinecap="round" />
              <Circle cx="274" cy="152" r="8.5" fill="#FFAFCC" />
              <Circle cx="274" cy="152" r="3.2" fill="#FFD166" />
            </AnimatedG>
          </G>
        )}

        {key === 'sky' && (
          <G>
            <Rect x="0" y="0" width="320" height="220" fill="url(#skyGrad)" />
            <Circle cx="265" cy="46" r="22" fill="#FFE58F" opacity="0.9" />
            <AnimatedG style={{ transform: [{ translateX: cloudX }] }}>
              <Circle cx="75" cy="56" r="18" fill="#FFFFFF" />
              <Circle cx="94" cy="50" r="22" fill="#FFFFFF" />
              <Circle cx="114" cy="57" r="17" fill="#FFFFFF" />
              <Rect x="75" y="54" width="39" height="20" rx="10" fill="#FFFFFF" />
            </AnimatedG>
            <AnimatedG style={{ transform: [{ translateX: cloudX }] }}>
              <Circle cx="215" cy="156" r="15" fill="#FFFFFF" opacity="0.9" />
              <Circle cx="231" cy="152" r="18" fill="#FFFFFF" opacity="0.9" />
              <Circle cx="247" cy="157" r="14" fill="#FFFFFF" opacity="0.9" />
            </AnimatedG>
          </G>
        )}

        {key === 'sunset' && (
          <G>
            <Rect x="0" y="0" width="320" height="220" fill="url(#sunsetGrad)" />
            <Circle cx="242" cy="78" r="30" fill="#FFF1A8" opacity="0.85" />
            <Path d="M 0 185 Q 85 155 170 182 T 320 172 L 320 220 L 0 220 Z" fill="#C97B84" opacity="0.65" />
            <Path d="M 0 198 Q 110 175 220 196 T 320 188 L 320 220 L 0 220 Z" fill="#9E5A63" opacity="0.75" />
          </G>
        )}

        {key === 'night' && (
          <G>
            <Rect x="0" y="0" width="320" height="220" fill="url(#nightGrad)" />
            <Circle cx="256" cy="48" r="18" fill="#FFF3B0" />
            <Circle cx="264" cy="43" r="16" fill="#36386E" />
            <AnimatedG style={{ opacity: starOpacity }}>
              <Circle cx="56" cy="44" r="3" fill="#FFF8D6" />
              <Circle cx="128" cy="34" r="2.4" fill="#FFF8D6" />
              <Circle cx="196" cy="48" r="3.2" fill="#FFF8D6" />
              <Circle cx="74" cy="138" r="2.5" fill="#FFF8D6" />
              <Circle cx="252" cy="134" r="2.8" fill="#FFF8D6" />
            </AnimatedG>
            <Ellipse cx="160" cy="218" rx="200" ry="30" fill="#23244A" />
          </G>
        )}

        {/* Escena Nevado */}
        {key === 'snow' && (
          <G>
            <Rect x="0" y="0" width="320" height="220" fill="url(#snowGrad)" />
            <Ellipse cx="75" cy="212" rx="145" ry="42" fill="#FFFFFF" />
            <Ellipse cx="245" cy="214" rx="150" ry="44" fill="#EBF5FF" />
            <AnimatedG style={{ transform: [{ translateY: snowFallY }, { translateX: cloudX }] }}>
              <Circle cx="54" cy="42" r="4" fill="#FFFFFF" />
              <Circle cx="118" cy="28" r="3.2" fill="#FFFFFF" />
              <Circle cx="182" cy="52" r="4.2" fill="#FFFFFF" />
              <Circle cx="252" cy="36" r="3.5" fill="#FFFFFF" />
              <Circle cx="86" cy="118" r="3.2" fill="#FFFFFF" />
              <Circle cx="236" cy="112" r="4" fill="#FFFFFF" />
            </AnimatedG>
          </G>
        )}

        {key === 'beach' && (
          <G>
            <Rect x="0" y="0" width="320" height="220" fill="url(#beachGrad)" />
            <Circle cx="56" cy="42" r="20" fill="#FFE066" />
            <AnimatedG style={{ transform: [{ translateX: cloudX }] }}>
              <Path
                d="M 185 142 Q 210 137 235 142 T 285 142"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.8"
              />
            </AnimatedG>
          </G>
        )}
      </Svg>
    </View>
  );
}