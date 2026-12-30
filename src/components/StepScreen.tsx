import { ChevronLeft, LockKeyhole } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { useDarkStatusBar } from '@/hooks/useFlood';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { PaletteContext } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { floodPalette, minTapSize, spacing, type GlowTone } from '@/theme';

/** How many steps joining takes, from age to the final yes. */
export const JOIN_STEPS = 12;

type Props = {
  /** The colour that fills the whole screen */
  tone: GlowTone;
  title: string;
  subtitle?: string;
  /** Position in joining, from 1. Leave out where there is no progress to show. */
  step?: number;
  /** One line about who sees the answer */
  note?: string;
  onBack?: () => void;
  onSkip?: () => void;
  children?: ReactNode;
  /** Buttons pinned to the bottom */
  footer?: ReactNode;
};

/**
 * Signing up and signing in: one question to a screen, on one flat colour.
 * No cards, dots or glow here. The question is the design, and each kind of
 * answer gets its own shape. Everything inside uses near-black on the colour.
 */
export function StepScreen({ tone, title, subtitle, step, note, onBack, onSkip, children, footer }: Props) {
  useDarkStatusBar();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const palette = floodPalette(tone);
  const scroll = useRef<ScrollView>(null);
  const [enter] = useState(() => new Animated.Value(0));
  const [paint] = useState(() => new Animated.Value(1));
  const [progress] = useState(() => new Animated.Value(step ?? 0));
  const [ground, setGround] = useState({ from: palette.background, to: palette.background });
  if (ground.to !== palette.background) setGround({ from: ground.to, to: palette.background });

  // The next question comes up while the colour changes underneath it.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    enter.setValue(reduced ? 1 : 0);
    if (!reduced) {
      Animated.spring(enter, { toValue: 1, damping: 22, stiffness: 210, mass: 0.9, useNativeDriver: false }).start();
    }
  }, [title, enter, reduced]);
  useEffect(() => {
    paint.setValue(reduced ? 1 : 0);
    if (!reduced) Animated.timing(paint, { toValue: 1, duration: 320, useNativeDriver: false }).start();
  }, [ground.to, paint, reduced]);
  useEffect(() => {
    Animated.timing(progress, { toValue: step ?? 0, duration: reduced ? 0 : 320, useNativeDriver: false }).start();
  }, [step, progress, reduced]);

  return (
    <PaletteContext value={palette}>
      <Animated.View
        style={[
          styles.fill,
          { backgroundColor: paint.interpolate({ inputRange: [0, 1], outputRange: [ground.from, ground.to] }) },
        ]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.fill, { paddingTop: insets.top }]}>
          {step ? (
            <View
              style={[styles.track, { backgroundColor: palette.border }]}
              accessibilityRole="progressbar"
              accessibilityLabel={strings.join.progress(step, JOIN_STEPS)}
              accessibilityValue={{ min: 0, max: JOIN_STEPS, now: step }}>
              <Animated.View
                style={[
                  styles.done,
                  {
                    backgroundColor: palette.text,
                    width: progress.interpolate({ inputRange: [0, JOIN_STEPS], outputRange: ['0%', '100%'] }),
                  },
                ]}
              />
            </View>
          ) : null}
          <View style={styles.bar}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel={strings.common.back}
                style={styles.back}>
                <ChevronLeft size={30} color={palette.text} strokeWidth={2.4} />
              </Pressable>
            ) : (
              <View />
            )}
            {onSkip ? (
              <Pressable onPress={onSkip} accessibilityRole="button" style={styles.skip}>
                <AppText variant="bodyStrong">{strings.join.skip}</AppText>
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            ref={scroll}
            style={styles.fill}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled">
            <Animated.View
              style={[
                styles.inner,
                {
                  opacity: enter.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
                  transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [26, 0] }) }],
                },
              ]}>
              <View style={styles.heading}>
                <AppText variant="display" accessibilityRole="header" style={styles.title}>
                  {title}
                </AppText>
                {subtitle ? <AppText color={palette.textSecondary}>{subtitle}</AppText> : null}
              </View>
              {children}
            </Animated.View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
            {note ? (
              <View style={styles.note}>
                <LockKeyhole size={14} color={palette.textSecondary} strokeWidth={2.4} />
                <AppText variant="label" color={palette.textSecondary} style={styles.noteText}>
                  {note}
                </AppText>
              </View>
            ) : null}
            {footer}
          </View>
        </KeyboardAvoidingView>
      </Animated.View>
    </PaletteContext>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  track: {
    height: 4,
  },
  done: {
    height: 4,
  },
  bar: {
    height: 54,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    width: minTapSize,
    height: minTapSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skip: {
    height: minTapSize,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg + 4,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  inner: {
    flexGrow: 1,
    gap: spacing.xl + 4,
  },
  heading: {
    gap: spacing.md,
  },
  title: {
    fontSize: 38,
    lineHeight: 41,
    letterSpacing: -1.7,
  },
  footer: {
    paddingHorizontal: spacing.lg + 4,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  noteText: {
    flexShrink: 1,
  },
});
