import { Image } from 'expo-image';
import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { glows, type GlowTone } from '@/theme';

/** The 3D characters. face-1 to face-12 are the avatars, in the order the database stores them. */
const ART = {
  crew: require('../../assets/characters/crew.webp'),
  five: require('../../assets/characters/five.webp'),
  shy: require('../../assets/characters/shy.webp'),
  think: require('../../assets/characters/think.webp'),
  peri: require('../../assets/characters/peri.webp'),
  mint: require('../../assets/characters/mint.webp'),
  yellow: require('../../assets/characters/yellow.webp'),
  'mood-good': require('../../assets/characters/mood-good.webp'),
  'mood-okay': require('../../assets/characters/mood-okay.webp'),
  'mood-low': require('../../assets/characters/mood-low.webp'),
  'mood-rough': require('../../assets/characters/mood-rough.webp'),
  'face-1': require('../../assets/characters/face-1.webp'),
  'face-2': require('../../assets/characters/face-2.webp'),
  'face-3': require('../../assets/characters/face-3.webp'),
  'face-4': require('../../assets/characters/face-4.webp'),
  'face-5': require('../../assets/characters/face-5.webp'),
  'face-6': require('../../assets/characters/face-6.webp'),
  'face-7': require('../../assets/characters/face-7.webp'),
  'face-8': require('../../assets/characters/face-8.webp'),
  'face-9': require('../../assets/characters/face-9.webp'),
  'face-10': require('../../assets/characters/face-10.webp'),
  'face-11': require('../../assets/characters/face-11.webp'),
  'face-12': require('../../assets/characters/face-12.webp'),
} as const;
export type CharacterName = keyof typeof ART;

/** Width divided by height, for the two group pictures. The rest are square. */
const RATIO: Partial<Record<CharacterName, number>> = { crew: 1300 / 1150, five: 1200 / 800 };

type Props = {
  name: CharacterName;
  /** Width */
  size: number;
  style?: StyleProp<ViewStyle>;
};

/** One of the characters. Decoration only: hidden from screen readers. */
export function Character({ name, size, style }: Props) {
  return (
    <View style={[{ width: size, height: size / (RATIO[name] ?? 1) }, style]} pointerEvents="none" aria-hidden>
      <Image source={ART[name]} style={styles.fill} contentFit="contain" />
    </View>
  );
}

/** Loads every character out of sight, so none pops in late on the next screens. */
export function CharacterPreload() {
  return (
    <View style={styles.preload} pointerEvents="none" aria-hidden>
      {(Object.keys(ART) as CharacterName[]).map((name) => (
        <Image key={name} source={ART[name]} style={styles.dot} />
      ))}
    </View>
  );
}

/** A soft pool of coloured light for a character to stand in. */
export function Pool({ tone, size, style }: { tone: GlowTone; size: number; style?: StyleProp<ViewStyle> }) {
  const id = useId().replace(/:/g, '');
  const color = glows[tone][1];
  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.95} />
            <Stop offset="0.45" stopColor={color} stopOpacity={0.6} />
            <Stop offset="0.75" stopColor={color} stopOpacity={0.18} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    width: '100%',
    height: '100%',
  },
  preload: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
  dot: {
    position: 'absolute',
    width: 1,
    height: 1,
  },
});
