import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { WORDMARK } from '@/config';
import { useDarkStatusBar } from '@/hooks/useFlood';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { PaletteContext } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { floodPalette, spacing, type GlowTone } from '@/theme';

const copy = strings.welcome;
/** One colour and one pair of faces for each little exchange. */
const LOOKS: { tone: GlowTone; asks: number; answers: number }[] = [
  { tone: 'lilac', asks: 6, answers: 1 },
  { tone: 'pink', asks: 7, answers: 10 },
  { tone: 'mint', asks: 2, answers: 12 },
];
const EVERY = 4200;

/** The front door: the name, two characters working something out, two ways in. */
export default function WelcomeScreen() {
  useDarkStatusBar();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const small = useWindowDimensions().height < 720;
  const [at, setAt] = useState(0);
  const look = LOOKS[at];
  const palette = floodPalette(look.tone);

  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => setAt((now) => (now + 1) % LOOKS.length), EVERY);
    return () => clearInterval(timer);
  }, [reduced]);

  return (
    <PaletteContext value={palette}>
      <ScrollView
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={[
          styles.page,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.sm },
        ]}>
        <AppText style={[styles.wordmark, small && styles.smallWordmark]} accessibilityRole="header">
          {WORDMARK}
        </AppText>
        <Exchange
          key={at}
          asks={look.asks}
          answers={look.answers}
          lines={copy.exchanges[at]}
          still={reduced}
          small={small}
        />
        <View style={styles.words}>
          <AppText variant="title" style={styles.tagline}>
            {copy.title}
          </AppText>
          <AppText color={palette.textSecondary}>{copy.promise}</AppText>
        </View>
        <View style={styles.actions}>
          <Button label={copy.join} onPress={() => router.push('/join')} />
          <Button variant="secondary" label={copy.signIn} onPress={() => router.push('/sign-in')} />
          <Button variant="text" label={strings.helplines.link} onPress={() => router.push('/helplines')} />
        </View>
      </ScrollView>
    </PaletteContext>
  );
}

/** Someone asks, someone answers. Two faces, two bubbles. */
function Exchange({
  asks,
  answers,
  lines,
  still,
  small,
}: {
  asks: number;
  answers: number;
  lines: readonly string[];
  still: boolean;
  small: boolean;
}) {
  const face = small ? 136 : 184;
  return (
    <View
      style={[styles.scene, small && styles.smallScene]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={lines.join(' ')}>
      <Pop still={still} delay={0} style={styles.left}>
        <Avatar id={asks} size={face} />
      </Pop>
      <Pop still={still} delay={250} style={[styles.leftBubble, small && { left: 82, top: 4 }]}>
        <View style={[styles.bubble, styles.asks]}>
          <AppText variant="title" color="#0C0C0C" style={styles.said}>
            {lines[0]}
          </AppText>
        </View>
      </Pop>
      <Pop still={still} delay={900} style={styles.right}>
        <Avatar id={answers} size={face} />
      </Pop>
      <Pop still={still} delay={1250} style={[styles.rightBubble, small && { right: 82, bottom: 44 }]}>
        <View style={[styles.bubble, styles.answers]}>
          <AppText variant="title" color="#FFFFFF" style={styles.said}>
            {lines[1]}
          </AppText>
        </View>
      </Pop>
    </View>
  );
}

function Pop({
  still,
  delay,
  style,
  children,
}: {
  still: boolean;
  delay: number;
  style: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const [enter] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (still) {
      enter.setValue(1);
      return;
    }
    const pop = Animated.spring(enter, {
      toValue: 1,
      delay,
      damping: 15,
      stiffness: 190,
      mass: 0.9,
      useNativeDriver: false,
    });
    pop.start();
    return () => pop.stop();
  }, [enter, delay, still]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: enter.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
          transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg + 4,
    gap: spacing.lg,
    overflow: 'hidden',
  },
  wordmark: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 78,
    lineHeight: 84,
    letterSpacing: -5,
    marginLeft: -5,
  },
  smallWordmark: {
    fontSize: 58,
    lineHeight: 62,
    letterSpacing: -3.6,
    marginLeft: -3,
  },
  smallScene: {
    minHeight: 206,
  },
  scene: {
    flex: 1,
    minHeight: 300,
    maxHeight: 400,
  },
  left: {
    position: 'absolute',
    left: -58,
    top: 0,
  },
  leftBubble: {
    position: 'absolute',
    left: 112,
    top: 14,
  },
  right: {
    position: 'absolute',
    right: -58,
    bottom: 0,
  },
  rightBubble: {
    position: 'absolute',
    right: 112,
    bottom: 74,
  },
  bubble: {
    maxWidth: 218,
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  asks: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 6,
  },
  answers: {
    backgroundColor: '#0C0C0C',
    borderBottomRightRadius: 6,
  },
  said: {
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.7,
  },
  words: {
    gap: spacing.xs + 2,
  },
  tagline: {
    fontSize: 25,
    lineHeight: 29,
    letterSpacing: -1,
  },
  actions: {
    gap: spacing.sm + 2,
  },
});
