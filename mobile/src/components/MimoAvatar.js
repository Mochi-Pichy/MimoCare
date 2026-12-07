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

const ORIGINAL_THEMES = {
  classic: {
    top: '#A5E5D0',
    bottom: '#76CBB0',
    accent: '#58B397',
    belly: '#FFFDF8',
    leaf: '#68B984',
    outline: '#3E4A44',
    cheek: '#FF9AA9',
    earInner: '#D8F5EA',
  },
  mint: {
    top: '#8AD9C0',
    bottom: '#59B89A',
    accent: '#429B80',
    belly: '#F7FEFA',
    leaf: '#479E6B',
    outline: '#27423A',
    cheek: '#FF9AA9',
    earInner: '#D4F4E7',
  },
  peach: {
    top: '#FFA987',
    bottom: '#E87A56',
    accent: '#C95D3B',
    belly: '#FFF9F5',
    leaf: '#68A357',
    outline: '#422520',
    cheek: '#FF859B',
    earInner: '#FFD6DC',
  },
  cosmic: {
    top: '#A99CF2',
    bottom: '#7B6BD6',
    accent: '#5C4DB8',
    belly: '#F8F7FF',
    leaf: '#58A888',
    outline: '#2C254D',
    cheek: '#F59AC6',
    earInner: '#E2DCFF',
  },
};

const STYLE_THEMES = {
  classic: {
    top: '#F7A95C',
    bottom: '#E68A3E',
    accent: '#C96D25',
    belly: '#FFFDF8',
    leaf: '#4E8F3D',
    outline: '#3E2216',
    cheek: '#FF8FA3',
    earInner: '#F9C9D1',
  },
  mint: {
    top: '#8AD9C0',
    bottom: '#59B89A',
    accent: '#429B80',
    belly: '#F7FEFA',
    leaf: '#479E6B',
    outline: '#27423A',
    cheek: '#FF9AA9',
    earInner: '#D4F4E7',
  },
  peach: {
    top: '#FFA987',
    bottom: '#E87A56',
    accent: '#C95D3B',
    belly: '#FFF9F5',
    leaf: '#68A357',
    outline: '#422520',
    cheek: '#FF859B',
    earInner: '#FFD6DC',
  },
  cosmic: {
    top: '#A99CF2',
    bottom: '#7B6BD6',
    accent: '#5C4DB8',
    belly: '#F8F7FF',
    leaf: '#58A888',
    outline: '#2C254D',
    cheek: '#F59AC6',
    earInner: '#E2DCFF',
  },
};

const PANDA_THEMES = {
  classic: {
    top: '#FFFFFF',
    bottom: '#F3F2F7',
    accent: '#2E2B36',
    belly: '#FFFFFF',
    leaf: '#5AA446',
    outline: '#2B2833',
    cheek: '#FF92A5',
    earInner: '#3E3A4A',
  },
  mint: {
    top: '#FFFFFF',
    bottom: '#F2F5F4',
    accent: '#2C3833',
    belly: '#FFFFFF',
    leaf: '#479E6B',
    outline: '#27332E',
    cheek: '#FF9AA9',
    earInner: '#3B4A44',
  },
  peach: {
    top: '#FFFFFF',
    bottom: '#F7F3F1',
    accent: '#3B2E2B',
    belly: '#FFFFFF',
    leaf: '#68A357',
    outline: '#362A27',
    cheek: '#FF859B',
    earInner: '#4F3E3A',
  },
  cosmic: {
    top: '#FFFFFF',
    bottom: '#F4F3F8',
    accent: '#312C45',
    belly: '#FFFFFF',
    leaf: '#58A888',
    outline: '#2B263D',
    cheek: '#F59AC6',
    earInner: '#443D5E',
  },
};

const SPECIES_MAP = {
  original: 'original',
  gatito: 'gatito',
  cat: 'gatito',
  perrito: 'perrito',
  dog: 'perrito',
  tortuga: 'tortuga',
  turtle: 'tortuga',
  conejito: 'conejito',
  bunny: 'conejito',
  rabbit: 'conejito',
  conejo: 'conejito',
  panda: 'panda',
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
  const normalizedSpecies = SPECIES_MAP[species] || 'original';
  const isOriginal = normalizedSpecies === 'original';
  const isPanda = normalizedSpecies === 'panda';
  const isBunny = normalizedSpecies === 'conejito';

  const pal = isOriginal
    ? ORIGINAL_THEMES[styleKey] || ORIGINAL_THEMES.classic
    : isPanda
      ? PANDA_THEMES[styleKey] || PANDA_THEMES.classic
      : normalizedSpecies === 'tortuga' && styleKey === 'classic'
        ? {
            top: '#67B868',
            bottom: '#4A994C',
            accent: '#39753B',
            belly: '#FFFFFF',
            leaf: '#5AA446',
            outline: '#1F3B20',
            cheek: '#FF8FA3',
            earInner: '#A5DC9E',
          }
        : normalizedSpecies === 'conejito' && styleKey === 'classic'
          ? {
              top: '#FFFFFF',
              bottom: '#F4F5F6',
              accent: '#E8C8CE',
              belly: '#FFFFFF',
              leaf: '#78B85C',
              outline: '#25382C',
              cheek: '#FF9AA8',
              earInner: '#EBD0D5',
            }
          : STYLE_THEMES[styleKey] || STYLE_THEMES.classic;

  const stroke = pal.outline;
  const eyesClosed = Boolean(isPetting);
  const isSad = mood === 'sad';
  const isTired = mood === 'tired';

  const breath = useRef(new Animated.Value(0)).current;
  const hopX = useRef(new Animated.Value(0)).current;
  const hopY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: 1350, useNativeDriver: true }),
        Animated.timing(breath, { toValue: -1, duration: 1350, useNativeDriver: true }),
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

  const leafOriginY = isBunny ? '26px' : '34px';
  const leafStemTop = isBunny ? 18 : 27;
  const leafEllipseY = isBunny ? 15 : 24;
  const bodyTop = isBunny ? 46 : 38;
  const eyeY = isBunny ? 82 : 77;
  const cheekY = isBunny ? 94 : 89;
  const mouthY = isBunny ? 94 : 89;

  const gradId = `bodyGrad_${normalizedSpecies}_${styleKey}`;
  const bellyId = `bellyGrad_${normalizedSpecies}_${styleKey}`;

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
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={pal.top} />
            <Stop offset="100%" stopColor={pal.bottom} />
          </LinearGradient>
          <RadialGradient id={bellyId} cx="50%" cy="35%" r="60%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <Stop offset="100%" stopColor={pal.belly} stopOpacity="1" />
          </RadialGradient>
        </Defs>

        {/* Hojita superior */}
        <AnimatedG style={{ transform: [{ rotate: leafDeg }], transformOrigin: `86px ${leafOriginY}` }}>
          <Path d={`M 86 ${bodyTop} L 86 ${leafStemTop}`} stroke={stroke} strokeWidth="3.8" strokeLinecap="round" />
          <Ellipse
            cx="74"
            cy={leafEllipseY}
            rx="13"
            ry="8.5"
            transform={`rotate(-14 74 ${leafEllipseY})`}
            fill={pal.leaf}
            stroke={stroke}
            strokeWidth="3.8"
          />
          <Ellipse
            cx="98"
            cy={leafEllipseY}
            rx="13"
            ry="8.5"
            transform={`rotate(14 98 ${leafEllipseY})`}
            fill={pal.leaf}
            stroke={stroke}
            strokeWidth="3.8"
          />
        </AnimatedG>

        {normalizedSpecies === 'gatito' && (
          <G>
            <Path
              d="M 124 132 C 148 134, 156 108, 148 84 C 143 70, 127 72, 128 86 C 129 96, 139 98, 145 92"
              fill="none"
              stroke={stroke}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <Path
              d="M 124 132 C 148 134, 156 108, 148 84 C 143 70, 127 72, 128 86"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <Path d="M 134 128 L 140 124" stroke={pal.accent} strokeWidth="2.8" strokeLinecap="round" />
            <Path d="M 144 114 L 150 112" stroke={pal.accent} strokeWidth="2.8" strokeLinecap="round" />
            <Path d="M 145 98 L 151 97" stroke={pal.accent} strokeWidth="2.8" strokeLinecap="round" />

            <Path d="M 46 58 L 43 29 L 71 42 Z" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4" strokeLinejoin="round" />
            <Path d="M 50 52 L 49 36 L 64 43 Z" fill={pal.earInner} />
            <Path d="M 126 58 L 129 29 L 101 42 Z" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4" strokeLinejoin="round" />
            <Path d="M 122 52 L 123 36 L 108 43 Z" fill={pal.earInner} />

            <AnimatedG style={{ transform: [{ rotate: leftHandDeg }], transformOrigin: '44px 106px' }}>
              <Ellipse cx="34" cy="108" rx="11" ry="8" transform="rotate(-18 34 108)" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>
            <AnimatedG style={{ transform: [{ rotate: rightHandDeg }], transformOrigin: '128px 106px' }}>
              <Ellipse cx="138" cy="108" rx="11" ry="8" transform="rotate(18 138 108)" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>

            <Rect x="42" y="38" width="88" height="110" rx="44" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4.2" />

            <Path d="M 86 41 L 86 54" stroke={pal.accent} strokeWidth="3.6" strokeLinecap="round" />
            <Path d="M 74 43 L 77 52" stroke={pal.accent} strokeWidth="3.2" strokeLinecap="round" />
            <Path d="M 98 43 L 95 52" stroke={pal.accent} strokeWidth="3.2" strokeLinecap="round" />
            <Path d="M 45 84 L 54 87" stroke={pal.accent} strokeWidth="3" strokeLinecap="round" />
            <Path d="M 45 112 L 55 110" stroke={pal.accent} strokeWidth="3" strokeLinecap="round" />
            <Path d="M 127 84 L 118 87" stroke={pal.accent} strokeWidth="3" strokeLinecap="round" />
            <Path d="M 127 112 L 117 110" stroke={pal.accent} strokeWidth="3" strokeLinecap="round" />

            <Path d="M 55 68 C 56 56, 65 48, 75 46" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
            <Ellipse cx="86" cy="118" rx="23" ry="20" fill={`url(#${bellyId})`} />
            <Ellipse cx="68" cy="150" rx="12" ry="7" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            <Ellipse cx="104" cy="150" rx="12" ry="7" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />

            <Path d="M 45 78 L 31 75" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
            <Path d="M 45 86 L 31 89" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
            <Path d="M 127 78 L 141 75" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
            <Path d="M 127 86 L 141 89" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
          </G>
        )}

        {normalizedSpecies === 'perrito' && (
          <G>
            <Path
              d="M 124 130 C 144 134, 152 118, 146 106 C 141 112, 134 114, 128 112"
              fill={pal.belly}
              stroke={stroke}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path d="M 136 125 C 143 125, 147 118, 145 111" fill="none" stroke={pal.accent} strokeWidth="5.5" strokeLinecap="round" />

            <Ellipse cx="41" cy="64" rx="15" ry="20" transform="rotate(-14 41 64)" fill={pal.accent} stroke={stroke} strokeWidth="4" />
            <Ellipse cx="131" cy="64" rx="15" ry="20" transform="rotate(14 131 64)" fill={pal.belly} stroke={stroke} strokeWidth="4" />
            <Circle cx="133" cy="57" r="6" fill={pal.accent} />
            <Circle cx="128" cy="72" r="3.5" fill={pal.accent} />

            <AnimatedG style={{ transform: [{ rotate: leftHandDeg }], transformOrigin: '44px 106px' }}>
              <Ellipse cx="34" cy="108" rx="11" ry="8" transform="rotate(-18 34 108)" fill={pal.belly} stroke={stroke} strokeWidth="3.8" />
              <Circle cx="31" cy="111" r="4" fill={pal.accent} />
            </AnimatedG>
            <AnimatedG style={{ transform: [{ rotate: rightHandDeg }], transformOrigin: '128px 106px' }}>
              <Ellipse cx="138" cy="108" rx="11" ry="8" transform="rotate(18 138 108)" fill={pal.belly} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>

            <Rect x="42" y="38" width="88" height="110" rx="44" fill={`url(#${bellyId})`} stroke={stroke} strokeWidth="4.2" />
            <Path d="M 80 40 C 56 42, 44 62, 45 84 C 54 88, 65 82, 68 72 C 70 62, 78 52, 82 40 Z" fill={`url(#${gradId})`} />
            <Ellipse cx="108" cy="75" rx="12" ry="10" fill={`url(#${gradId})`} />
            <Path d="M 126 98 C 118 102, 118 114, 124 120 C 122 126, 126 132, 130 132 C 131 120, 131 108, 126 98 Z" fill={`url(#${gradId})`} />

            <Path d="M 55 68 C 56 56, 65 48, 75 46" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
            <Ellipse cx="68" cy="150" rx="12" ry="7" fill={pal.belly} stroke={stroke} strokeWidth="3.8" />
            <Ellipse cx="104" cy="150" rx="12" ry="7" fill={pal.belly} stroke={stroke} strokeWidth="3.8" />
            <Circle cx="106" cy="151" r="5" fill={pal.accent} />
          </G>
        )}

        {normalizedSpecies === 'tortuga' && (
          <G>
            <Path
              d="M 124 84 C 146 86, 152 114, 132 130 C 125 134, 120 126, 122 112 Z"
              fill={pal.accent}
              stroke={stroke}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <Circle cx="136" cy="100" r="5.5" fill="none" stroke={stroke} strokeWidth="2.8" />
            <Circle cx="135" cy="116" r="5" fill="none" stroke={stroke} strokeWidth="2.8" />

            <Path
              d="M 124 134 C 138 136, 142 143, 132 144 C 126 144, 123 139, 122 136 Z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="3.6"
              strokeLinejoin="round"
            />

            <AnimatedG style={{ transform: [{ rotate: leftHandDeg }], transformOrigin: '44px 108px' }}>
              <Ellipse cx="34" cy="110" rx="11" ry="8" transform="rotate(-18 34 110)" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>
            <AnimatedG style={{ transform: [{ rotate: rightHandDeg }], transformOrigin: '128px 108px' }}>
              <Ellipse cx="136" cy="110" rx="10" ry="7.5" transform="rotate(16 136 110)" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>

            <Rect x="42" y="38" width="88" height="110" rx="44" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4.2" />
            <Path d="M 55 68 C 56 56, 65 48, 75 46" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
            <Ellipse cx="86" cy="116" rx="23" ry="20" fill={`url(#${bellyId})`} />
            <Ellipse cx="68" cy="150" rx="12" ry="7" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            <Ellipse cx="104" cy="150" rx="12" ry="7" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
          </G>
        )}

        {normalizedSpecies === 'conejito' && (
          <G>
            <Ellipse cx="63" cy="34" rx="12.5" ry="28" transform="rotate(-14 63 34)" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4" />
            <Ellipse cx="63" cy="35" rx="6.5" ry="19" transform="rotate(-14 63 35)" fill={pal.earInner} />
            <Ellipse cx="109" cy="34" rx="12.5" ry="28" transform="rotate(14 109 34)" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4" />
            <Ellipse cx="109" cy="35" rx="6.5" ry="19" transform="rotate(14 109 35)" fill={pal.earInner} />

            <AnimatedG style={{ transform: [{ rotate: leftHandDeg }], transformOrigin: '44px 112px' }}>
              <Ellipse cx="34" cy="113" rx="11" ry="8" transform="rotate(-18 34 113)" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>
            <AnimatedG style={{ transform: [{ rotate: rightHandDeg }], transformOrigin: '128px 112px' }}>
              <Ellipse cx="138" cy="113" rx="11" ry="8" transform="rotate(18 138 113)" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>

            <Rect x="42" y="46" width="88" height="104" rx="43" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4.2" />
            <Path d="M 55 72 C 56 61, 65 54, 75 52" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
            <Ellipse cx="86" cy="122" rx="23" ry="19" fill={`url(#${bellyId})`} />
            <Ellipse cx="68" cy="151" rx="12" ry="7" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
            <Ellipse cx="104" cy="151" rx="12" ry="7" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="3.8" />
          </G>
        )}

        {normalizedSpecies === 'panda' && (
          <G>
            <Circle cx="51" cy="46" r="14.5" fill={pal.accent} stroke={stroke} strokeWidth="3.8" />
            <Circle cx="121" cy="46" r="14.5" fill={pal.accent} stroke={stroke} strokeWidth="3.8" />

            <AnimatedG style={{ transform: [{ rotate: leftHandDeg }], transformOrigin: '44px 108px' }}>
              <Ellipse cx="34" cy="108" rx="12" ry="8.5" transform="rotate(-18 34 108)" fill={pal.accent} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>
            <AnimatedG style={{ transform: [{ rotate: rightHandDeg }], transformOrigin: '128px 108px' }}>
              <Ellipse cx="138" cy="108" rx="12" ry="8.5" transform="rotate(18 138 108)" fill={pal.accent} stroke={stroke} strokeWidth="3.8" />
            </AnimatedG>

            <Rect x="42" y="38" width="88" height="110" rx="44" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4.2" />
            <Ellipse cx="67" cy="77" rx="12" ry="10.5" transform="rotate(-12 67 77)" fill={pal.accent} />
            <Ellipse cx="105" cy="77" rx="12" ry="10.5" transform="rotate(12 105 77)" fill={pal.accent} />

            <Path d="M 55 68 C 56 56, 65 48, 75 46" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
            <Ellipse cx="86" cy="118" rx="23" ry="20" fill={`url(#${bellyId})`} />

            <Ellipse cx="68" cy="150" rx="12.5" ry="7.5" fill={pal.accent} stroke={stroke} strokeWidth="3.8" />
            <Ellipse cx="104" cy="150" rx="12.5" ry="7.5" fill={pal.accent} stroke={stroke} strokeWidth="3.8" />
          </G>
        )}

        {normalizedSpecies === 'original' && (
          <G>
            <Circle cx="52" cy="46" r="14" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4" />
            <Circle cx="120" cy="46" r="14" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4" />
            <AnimatedG style={{ transform: [{ rotate: leftHandDeg }], transformOrigin: '44px 104px' }}>
              <Path d="M 44 100 C 22 88, 18 108, 36 116 C 41 118, 44 112, 46 108" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4" strokeLinecap="round" />
            </AnimatedG>
            <AnimatedG style={{ transform: [{ rotate: rightHandDeg }], transformOrigin: '128px 104px' }}>
              <Path d="M 128 100 C 150 88, 154 108, 136 116 C 131 118, 128 112, 126 108" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4" strokeLinecap="round" />
            </AnimatedG>
            <Rect x="42" y="38" width="88" height="110" rx="44" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="4.2" />
            <Ellipse cx="86" cy="118" rx="26" ry="22" fill={`url(#${bellyId})`} />
            <Ellipse cx="68" cy="150" rx="12" ry="7" fill={pal.belly} stroke={stroke} strokeWidth="3.8" />
            <Ellipse cx="104" cy="150" rx="12" ry="7" fill={pal.belly} stroke={stroke} strokeWidth="3.8" />
          </G>
        )}

        {/* Hocico claro ovalado */}
        <Ellipse cx="86" cy={mouthY} rx="14" ry="10.5" fill={pal.belly} />

        {/* Mejillas rosadas */}
        <Ellipse cx="60" cy={cheekY} rx="8" ry="5" fill={pal.cheek} opacity={isPetting ? 0.95 : 0.78} />
        <Ellipse cx="112" cy={cheekY} rx="8" ry="5" fill={pal.cheek} opacity={isPetting ? 0.95 : 0.78} />

        {/* Ojos: párpados delgados en blanco cuando es panda y cierra los ojos */}
        {eyesClosed ? (
          <G>
            <Path
              d={`M 62 ${eyeY + 1} Q 68 ${eyeY - 5} 74 ${eyeY + 1}`}
              fill="none"
              stroke={isPanda ? '#FFFFFF' : stroke}
              strokeWidth={isPanda ? '2.4' : '3.4'}
              strokeLinecap="round"
            />
            <Path
              d={`M 98 ${eyeY + 1} Q 104 ${eyeY - 5} 110 ${eyeY + 1}`}
              fill="none"
              stroke={isPanda ? '#FFFFFF' : stroke}
              strokeWidth={isPanda ? '2.4' : '3.4'}
              strokeLinecap="round"
            />
          </G>
        ) : isTired ? (
          <G>
            <Path
              d={`M 62 ${eyeY} L 74 ${eyeY}`}
              stroke={isPanda ? '#FFFFFF' : stroke}
              strokeWidth={isPanda ? '2.4' : '3.4'}
              strokeLinecap="round"
            />
            <Path
              d={`M 98 ${eyeY} L 110 ${eyeY}`}
              stroke={isPanda ? '#FFFFFF' : stroke}
              strokeWidth={isPanda ? '2.4' : '3.4'}
              strokeLinecap="round"
            />
          </G>
        ) : (
          <G>
            <Circle cx="68" cy={eyeY} r="5.5" fill={isPanda ? '#FFFFFF' : stroke} />
            <Circle cx="66.2" cy={eyeY - 2.2} r="2" fill={isPanda ? stroke : '#FFFFFF'} />
            <Circle cx="104" cy={eyeY} r="5.5" fill={isPanda ? '#FFFFFF' : stroke} />
            <Circle cx="102.2" cy={eyeY - 2.2} r="2" fill={isPanda ? stroke : '#FFFFFF'} />
          </G>
        )}

        {/* Naricita y boca */}
        <Ellipse cx="86" cy={mouthY - 3} rx="4.5" ry="3" fill={stroke} />
        {eyesClosed ? (
          <G>
            <Path d={`M 77 ${mouthY + 3} Q 86 ${mouthY + 14} 95 ${mouthY + 3} Z`} fill="#FF8FA3" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
            <Path d={`M 76 ${mouthY + 3} Q 86 ${mouthY + 13} 96 ${mouthY + 3}`} fill="none" stroke={stroke} strokeWidth="3.6" strokeLinecap="round" />
          </G>
        ) : isSad ? (
          <Path d={`M 79 ${mouthY + 6} Q 86 ${mouthY} 93 ${mouthY + 6}`} fill="none" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" />
        ) : (
          <Path d={`M 77 ${mouthY + 2} Q 81.5 ${mouthY + 7.5} 86 ${mouthY + 2} Q 90.5 ${mouthY + 7.5} 95 ${mouthY + 2}`} fill="none" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" />
        )}

        {/* ACCESORIOS */}
        {accessory === 'crown' && (
          <G>
            <Path
              d={`M 65 ${bodyTop + 2} L 71 ${bodyTop - 18} L 86 ${bodyTop - 6} L 101 ${bodyTop - 18} L 107 ${bodyTop + 2} Z`}
              fill="#FFD166"
              stroke={stroke}
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <Circle cx="86" cy={bodyTop - 4} r="3.2" fill="#FF5D8F" />
          </G>
        )}

        {accessory === 'hat' && (
          <G>
            <Ellipse cx="86" cy={bodyTop - 1} rx="32" ry="5.5" fill="#3D405B" stroke={stroke} strokeWidth="3.6" />
            <Rect x="68" y={bodyTop - 22} width="36" height="21" rx="5" fill="#3D405B" stroke={stroke} strokeWidth="3.6" />
            <Rect x="69" y={bodyTop - 8} width="34" height="4.5" fill="#E63946" />
          </G>
        )}

        {accessory === 'glasses' && (
          <G>
            <Rect
              x="54"
              y={eyeY - 9}
              width="26"
              height="18"
              rx="6"
              fill="#1F242D"
              stroke={stroke}
              strokeWidth="3.4"
            />
            <Rect
              x="92"
              y={eyeY - 9}
              width="26"
              height="18"
              rx="6"
              fill="#1F242D"
              stroke={stroke}
              strokeWidth="3.4"
            />
            <Path d={`M 80 ${eyeY - 2} L 92 ${eyeY - 2}`} stroke={stroke} strokeWidth="3.6" />
            <Path d={`M 59 ${eyeY - 4} L 66 ${eyeY - 4}`} stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
            <Path d={`M 97 ${eyeY - 4} L 104 ${eyeY - 4}`} stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          </G>
        )}

        {accessory === 'scarf' && (
          <G>
            <Path
              d={`M 99 ${isBunny ? 115 : 110} L 106 ${isBunny ? 136 : 131} L 118 ${isBunny ? 132 : 127} L 111 ${isBunny ? 114 : 109} Z`}
              fill="#E63946"
              stroke={stroke}
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <Path
              d={`M 41 ${isBunny ? 104 : 99} Q 86 ${isBunny ? 111 : 106} 131 ${isBunny ? 104 : 99} L 130 ${isBunny ? 115 : 110} Q 86 ${isBunny ? 122 : 117} 42 ${isBunny ? 115 : 110} Z`}
              fill="#E63946"
              stroke={stroke}
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <Rect
              x="97"
              y={isBunny ? 103 : 98}
              width="16"
              height="13"
              rx="5"
              fill="#D62839"
              stroke={stroke}
              strokeWidth="3.2"
            />
          </G>
        )}

        {accessory === 'bow' && (
          <G transform={`translate(114, ${bodyTop + 6})`}>
            <Path d="M 0 0 L -15 -9 L -12 9 Z" fill="#FF758F" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
            <Path d="M 0 0 L 15 -9 L 12 9 Z" fill="#FF758F" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
            <Circle cx="0" cy="0" r="5" fill="#FF4D6D" stroke={stroke} strokeWidth="3" />
          </G>
        )}

        {accessory === 'flower' && (
          <G transform={`translate(58, ${bodyTop + 6})`}>
            <Circle cx="0" cy="-7" r="5.5" fill="#FF8FAB" stroke={stroke} strokeWidth="2.8" />
            <Circle cx="6.6" cy="-2.2" r="5.5" fill="#FF8FAB" stroke={stroke} strokeWidth="2.8" />
            <Circle cx="4.1" cy="5.7" r="5.5" fill="#FF8FAB" stroke={stroke} strokeWidth="2.8" />
            <Circle cx="-4.1" cy="5.7" r="5.5" fill="#FF8FAB" stroke={stroke} strokeWidth="2.8" />
            <Circle cx="-6.6" cy="-2.2" r="5.5" fill="#FF8FAB" stroke={stroke} strokeWidth="2.8" />
            <Circle cx="0" cy="0" r="4" fill="#FFD166" />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}