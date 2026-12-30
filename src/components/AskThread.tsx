import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Glow } from '@/components/Glow';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { strings } from '@/i18n/en';
import { spacing, type GlowTone } from '@/theme';

const TONES: GlowTone[] = ['lilac', 'pink', 'peri'];
const BUBBLE_EVERY = 1300;
const PAUSE = 2600;

/**
 * The welcome picture: small, real moments where someone asks, someone
 * answers, and the answer is respected. Plays like messages arriving.
 */
export function AskThread() {
  const reduced = useReducedMotion();
  const scenes = strings.welcome.scenes;
  const [at, setAt] = useState({ scene: 0, shown: 1 });
  const scene = scenes[at.scene];
  const shown = reduced ? scene.lines.length : at.shown;

  useEffect(() => {
    if (reduced) return;
    const complete = at.shown >= scene.lines.length;
    const timer = setTimeout(
      () => setAt(complete ? { scene: (at.scene + 1) % scenes.length, shown: 1 } : { ...at, shown: at.shown + 1 }),
      complete ? PAUSE : BUBBLE_EVERY,
    );
    return () => clearTimeout(timer);
  }, [at, reduced, scene.lines.length, scenes.length]);

  return (
    <View
      style={styles.fill}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${scenes[0].place}. ${scenes[0].lines.join(' ')}`}>
      <Glow tone={TONES[at.scene % TONES.length]} style={styles.card}>
        <AppText variant="strip" style={styles.place}>
          {scene.place.toUpperCase()}
        </AppText>
        <View style={styles.thread}>
          {scene.lines.slice(0, shown).map((line, index) => (
            <Bubble key={`${at.scene}-${index}`} text={line} reply={index === 1} still={reduced} />
          ))}
        </View>
      </Glow>
    </View>
  );
}

function Bubble({ text, reply, still }: { text: string; reply: boolean; still: boolean }) {
  const [enter] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [enter]);
  return (
    <Animated.View
      style={[
        styles.bubble,
        reply ? styles.reply : styles.ask,
        {
          opacity: enter,
          transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}>
      <AppText variant="heading" color={reply ? '#120A2E' : '#FFFFFF'} style={styles.words}>
        {text}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    minHeight: 250,
  },
  card: {
    flex: 1,
    borderRadius: 32,
    padding: spacing.lg,
  },
  place: {
    opacity: 0.9,
  },
  thread: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: spacing.sm + 2,
  },
  bubble: {
    maxWidth: '84%',
    borderRadius: 22,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.md,
  },
  ask: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 6,
    backgroundColor: 'rgba(8, 5, 24, 0.5)',
  },
  reply: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 6,
    backgroundColor: '#FFFFFF',
  },
  words: {
    lineHeight: 23,
    letterSpacing: -0.3,
  },
});
