import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import Svg, {
  Path,
  Circle,
  Ellipse,
  Rect,
  G,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { useApp } from '../context/AppContext';

const MIMO_THEMES = {
  classic: {
    top: '#A5E5D0',
    bottom: '#76CBB0',
    belly: '#FFFDF8',
    leaf: '#7AC2A4',
    outline: '#424D48',
    cheek: '#F59E9B',
  },
  mint: {
    top: '#8AD9C0',
    bottom: '#59B89A',
    belly: '#F6FEFA',
    leaf: '#4DA88C',
    outline: '#354A43',
    cheek: '#F59E9B',
  },
  peach: {
    top: '#F9C49E',
    bottom: '#EB9D6D',
    belly: '#FFF9F4',
    leaf: '#89C9A8',
    outline: '#4D3F37',
    cheek: '#F28B82',
  },
  cosmic: {
    top: '#B4A9F5',
    bottom: '#8476DC',
    belly: '#F8F7FF',
    leaf: '#7AC2A4',
    outline: '#3B3759',
    cheek: '#F39AC6',
  },
};

const DOG_THEMES = {
  classic: {
    top: '#FFB347',
    bottom: '#E68A2E',
    belly: '#FFF6E5',
    ear: '#D47B24',
    outline: '#3D2331',
    cheek: '#FF9E9E',
  },
  mint: {
    top: '#8AD9C0',
    bottom: '#59B89A',
    belly: '#F4FCF8',
    ear: '#4DA88C',
    outline: '#27423A',
    cheek: '#FF9E9E',
  },
  peach: {
    top: '#FF9E7A',
    bottom: '#E3744D',
    belly: '#FFF3EC',
    ear: '#CC613B',
    outline: '#422520',
    cheek: '#FF8FA3',
  },
  cosmic: {
    top: '#9B8CF2',
    bottom: '#6F5ED4',
    belly: '#F4F1FF',
    ear: '#5B4BC2',
    outline: '#29224D',
    cheek: '#F49AC2',
  },
};

const AnimatedG = Animated.createAnimatedComponent(G);

export default function MimoAvatar({
  size = 164,
  species = 'original',
  mood = 'calm',
  accessory = null,
  styleKey = 'classic',
  isPetting = false,
}) {
  const { theme } = useApp();
  const isDog = species === 'dog' || species === 'perrito';

  const pal = isDog
    ? DOG_THEMES[styleKey] || DOG_THEMES.classic
    : MIMO_THEMES[styleKey] || MIMO_THEMES.classic;

  const stroke = pal.outline;
  const eyesClosed = isPetting || mood === 'happy' || mood === 'excited';
  const isSad = mood === 'sad';
  const isTired = mood === 'tired';

  const breath = useRef(new Animated.Value(0)).current;
  const hopX = useRef(new Animated.Value(0)).current;
  const hopY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 1350,
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: -1,
          duration: 1350,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [breath]);

  useEffect(() => {
    if (!isPetting) return;
    hopX.setValue(0);
    hopY.setValue(0);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(hopX, { toValue: -11, duration: 160, useNativeDriver: true }),
        Animated.timing(hopX, { toValue: 11, duration: 220, useNativeDriver: true }),
        Animated.timing(hopX, { toValue: -7, duration: 180, useNativeDriver: true }),
        Animated.timing(hopX, { toValue: 7, duration: 180, useNativeDriver: true }),
        Animated.timing(hopX, { toValue: 0, duration: 160, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(hopY, { toValue: -9, duration: 150, useNativeDriver: true }),
        Animated.timing(hopY, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.timing(hopY, { toValue: -11, duration: 160, useNativeDriver: true }),
        Animated.timing(hopY, { toValue: 0, duration: 160, useNativeDriver: true }),
        Animated.timing(hopY, { toValue: -7, duration: 150, useNativeDriver: true }),
        Animated.timing(hopY, { toValue: 0, duration: 150, useNativeDriver: true }),
      ]),
    ]).start();
  }, [isPetting, hopX, hopY]);

  const leafDeg = breath.interpolate({
    inputRange: [-1, 1],
    outputRange: isPetting ? ['-20deg', '20deg'] : ['-6deg', '6deg'],
  });

  const leftHandDeg = breath.interpolate({
    inputRange: [-1, 1],
    outputRange: isPetting ? ['-28deg', '16deg'] : ['-5deg', '5deg'],
  });

  const rightHandDeg = breath.interpolate({
    inputRange: [-1, 1],
    outputRange: isPetting ? ['28deg', '-16deg'] : ['5deg', '-5deg'],
  });

  const idleScale = breath.interpolate({
    inputRange: [-1, 1],
    outputRange: [0.985, 1.02],
  });

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ translateX: hopX }, { translateY: hopY }, { scale: idleScale }],
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 180 180">
        <Defs>
          <LinearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={pal.top} />
            <Stop offset="100%" stopColor={pal.bottom} />
          </LinearGradient>
          <RadialGradient id="bellyGrad" cx="50%" cy="35%" r="60%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <Stop offset="100%" stopColor={pal.belly} stopOpacity="1" />
          </RadialGradient>
        </Defs>

        {!isDog ? (
          /* MIMO REGORDETE CON HOJITA */
          <G>
            <AnimatedG style={{ transform: [{ rotate: leafDeg }], transformOrigin: '90px 34px' }}>
              <Path d="M 90 34 L 90 22" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
              <Path
                d="M 90 24 C 75 11, 61 19, 73 30 C 79 34, 86 30, 90 24 Z"
                fill={pal.leaf}
                stroke={stroke}
                strokeWidth="3.8"
                strokeLinejoin="round"
              />
              <Path
                d="M 90 24 C 105 11, 119 19, 107 30 C 101 34, 94 30, 90 24 Z"
                fill={pal.leaf}
                stroke={stroke}
                strokeWidth="3.8"
                strokeLinejoin="round"
              />
            </AnimatedG>

            <Circle cx="56" cy="46" r="14" fill="url(#bodyGrad)" stroke={stroke} strokeWidth="4" />
            <Circle cx="124" cy="46" r="14" fill="url(#bodyGrad)" stroke={stroke} strokeWidth="4" />

            <AnimatedG style={{ transform: [{ rotate: leftHandDeg }], transformOrigin: '46px 104px' }}>
              <Path
                d="M 46 100 C 24 88, 20 108, 38 116 C 43 118, 46 112, 48 108"
                fill="url(#bodyGrad)"
                stroke={stroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </AnimatedG>

            <AnimatedG style={{ transform: [{ rotate: rightHandDeg }], transformOrigin: '134px 104px' }}>
              <Path
                d="M 134 100 C 156 88, 160 108, 142 116 C 137 118, 134 112, 132 108"
                fill="url(#bodyGrad)"
                stroke={stroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </AnimatedG>

            <Rect
              x="44"
              y="38"
              width="92"
              height="112"
              rx="44"
              fill="url(#bodyGrad)"
              stroke={stroke}
              strokeWidth="4"
            />

            {/* Brillo superior sutil para volumen */}
            <Ellipse cx="72" cy="52" rx="14" ry="5" fill="#FFFFFF" opacity="0.28" />

            {/* Pancita regordeta con volumen */}
            <Ellipse cx="90" cy="119" rx="29" ry="24" fill="url(#bellyGrad)" />

            <Ellipse cx="70" cy="151" rx="12" ry="7" fill={pal.belly} stroke={stroke} strokeWidth="3.8" />
            <Ellipse cx="110" cy="151" rx="12" ry="7" fill={pal.belly} stroke={stroke} strokeWidth="3.8" />
          </G>
        ) : (
          /* PERRITO GEOMÉTRICO CUTE */
          <G>
            <Path
              d="M 46 124 C 18 124, 16 92, 34 88 C 44 86, 46 98, 36 102"
              fill={pal.belly}
              stroke={stroke}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <Rect
              x="54"
              y="98"
              width="72"
              height="54"
              rx="22"
              fill="url(#bodyGrad)"
              stroke={stroke}
              strokeWidth="4.5"
            />
            <Path d="M 70 104 L 110 104 L 106 148 L 74 148 Z" fill="url(#bellyGrad)" />

            <Rect x="64" y="132" width="20" height="24" rx="10" fill={pal.belly} stroke={stroke} strokeWidth="4.5" />
            <Rect x="96" y="132" width="20" height="24" rx="10" fill={pal.belly} stroke={stroke} strokeWidth="4.5" />

            <Path d="M 46 54 L 40 24 L 68 40 Z" fill={pal.ear} stroke={stroke} strokeWidth="4.5" strokeLinejoin="round" />
            <Path d="M 49 48 L 46 32 L 61 41 Z" fill={pal.belly} />

            <Path d="M 134 54 L 140 24 L 112 40 Z" fill={pal.ear} stroke={stroke} strokeWidth="4.5" strokeLinejoin="round" />
            <Path d="M 131 48 L 134 32 L 119 41 Z" fill={pal.belly} />

            <Rect
              x="38"
              y="38"
              width="104"
              height="74"
              rx="26"
              fill="url(#bodyGrad)"
              stroke={stroke}
              strokeWidth="4.5"
            />
            <Ellipse cx="70" cy="49" rx="16" ry="4.5" fill="#FFFFFF" opacity="0.28" />
            <Ellipse cx="65" cy="56" rx="5.5" ry="3.8" fill={pal.belly} opacity="0.9" />
            <Ellipse cx="115" cy="56" rx="5.5" ry="3.8" fill={pal.belly} opacity="0.9" />
            <Ellipse cx="90" cy="94" rx="22" ry="13" fill="url(#bellyGrad)" />
          </G>
        )}

        {/* Mejillas rosadas */}
        <Ellipse
          cx={isDog ? 56 : 62}
          cy="84"
          rx="7.5"
          ry="4.8"
          fill={pal.cheek}
          opacity={isPetting ? 0.98 : 0.72}
        />
        <Ellipse
          cx={isDog ? 124 : 118}
          cy="84"
          rx="7.5"
          ry="4.8"
          fill={pal.cheek}
          opacity={isPetting ? 0.98 : 0.72}
        />

        {/* Ojos */}
        {eyesClosed ? (
          <G>
            <Path
              d={isDog ? 'M 60 74 Q 68 64 76 74' : 'M 63 74 Q 70 65 77 74'}
              fill="none"
              stroke={stroke}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <Path
              d={isDog ? 'M 104 74 Q 112 64 120 74' : 'M 103 74 Q 110 65 117 74'}
              fill="none"
              stroke={stroke}
              strokeWidth="4"
              strokeLinecap="round"
            />
          </G>
        ) : isTired ? (
          <G>
            <Path d="M 63 72 L 77 72" stroke={stroke} strokeWidth="3.8" strokeLinecap="round" />
            <Path d="M 103 72 L 117 72" stroke={stroke} strokeWidth="3.8" strokeLinecap="round" />
          </G>
        ) : (
          <G>
            <Circle cx={isDog ? 68 : 70} cy="72" r={isDog ? 7 : 5.5} fill={stroke} />
            <Circle cx={isDog ? 65.8 : 68.3} cy="69.8" r={isDog ? 2.4 : 1.9} fill="#FFFFFF" />
            <Circle cx={isDog ? 112 : 110} cy="72" r={isDog ? 7 : 5.5} fill={stroke} />
            <Circle cx={isDog ? 109.8 : 108.3} cy="69.8" r={isDog ? 2.4 : 1.9} fill="#FFFFFF" />
          </G>
        )}

        {/* Nariz y boca */}
        {isDog && <Ellipse cx="90" cy={eyesClosed ? 81 : 84} rx="5" ry="3.5" fill={stroke} />}

        {eyesClosed ? (
          <G>
            <Path
              d={isDog ? 'M 80 90 Q 90 102 100 90 Z' : 'M 80 84 Q 90 96 100 84 Z'}
              fill="#FF8FA3"
              stroke={stroke}
              strokeWidth="3.4"
              strokeLinejoin="round"
            />
            <Path
              d={isDog ? 'M 79 90 Q 90 100 101 90' : 'M 79 84 Q 90 95 101 84'}
              fill="none"
              stroke={stroke}
              strokeWidth="3.8"
              strokeLinecap="round"
            />
          </G>
        ) : isSad ? (
          <Path d="M 83 91 Q 90 85 97 91" fill="none" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
        ) : (
          <Path
            d={isDog ? 'M 81 91 Q 85.5 96 90 91 Q 94.5 96 99 91' : 'M 83 84 Q 90 90 97 84'}
            fill="none"
            stroke={stroke}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}

        {/* Accesorios */}
        {accessory === 'crown' && (
          <Path
            d="M 72 36 L 77 22 L 90 31 L 103 22 L 108 36 Z"
            fill={theme?.accentMint || '#A6E3C8'}
            stroke={stroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}

        {accessory === 'glasses' && (
          <G stroke={theme?.primaryDark || '#2B6CB0'} strokeWidth="3.2" fill="rgba(255,255,255,0.28)">
            <Circle cx={isDog ? 68 : 70} cy="72" r="10.5" />
            <Circle cx={isDog ? 112 : 110} cy="72" r="10.5" />
            <Path d={isDog ? 'M 78.5 72 L 101.5 72' : 'M 80.5 72 L 99.5 72'} />
          </G>
        )}

        {accessory === 'scarf' && (
          <G>
            <Rect
              x="56"
              y="98"
              width="68"
              height="10"
              rx="5"
              fill={theme?.primary || '#7AC2A4'}
              stroke={stroke}
              strokeWidth="3.5"
            />
            <Path
              d="M 102 108 L 109 124 L 118 120 L 112 108 Z"
              fill={theme?.primary || '#7AC2A4'}
              stroke={stroke}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}