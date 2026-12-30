import { ArrowLeft, Eye, EyeOff, Smartphone } from 'lucide-react-native';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { Dots } from '@/components/Dots';
import { RoundButton } from '@/components/RoundButton';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { glows, minTapSize, radii, spacing, type GlowTone } from '@/theme';

/** How many steps joining takes, from the first question to the pledge. */
export const JOIN_STEPS = 9;

/** The light behind each step walks through the app's own colours. */
const STEP_TONES: GlowTone[] = ['lilac', 'lilac', 'peri', 'peri', 'pink', 'pink', 'orange', 'mint', 'lilac'];

/** Who can see an answer. Shown right where the question is asked. */
export type Audience = 'you' | 'nobody' | 'phone';
const AUDIENCE_ICONS = { you: Eye, nobody: EyeOff, phone: Smartphone };

type Props = {
  title: string;
  subtitle?: string;
  /** Position in the joining flow, from 1. Leave out where there is no progress to show. */
  step?: number;
  audience?: Audience;
  onBack?: () => void;
  children?: ReactNode;
  /** Buttons pinned under the content */
  footer?: ReactNode;
};

/** One question to a page: the layout for joining and signing in. */
export function StepScreen({ title, subtitle, step, audience, onBack, children, footer }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const scroll = useRef<ScrollView>(null);
  const [enter] = useState(() => new Animated.Value(0));

  // Each new question slides in a little, so it's clear the page changed.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    enter.setValue(reduced ? 1 : 0);
    if (!reduced) Animated.timing(enter, { toValue: 1, duration: 240, useNativeDriver: true }).start();
  }, [title, enter, reduced]);

  const AudienceIcon = audience ? AUDIENCE_ICONS[audience] : null;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.page, { backgroundColor: theme.background, paddingTop: insets.top + spacing.sm }]}>
      <Dots />
      <TopLight tone={step ? STEP_TONES[step - 1] : 'lilac'} />
      <View style={styles.bar}>
        {onBack ? (
          <RoundButton icon={ArrowLeft} label={strings.common.back} onPress={onBack} />
        ) : (
          <View style={styles.barSpace} />
        )}
        {step ? (
          <View
            style={styles.track}
            accessibilityRole="progressbar"
            accessibilityLabel={strings.join.progress(step, JOIN_STEPS)}
            accessibilityValue={{ min: 0, max: JOIN_STEPS, now: step }}>
            <View style={[styles.done, { width: `${(step / JOIN_STEPS) * 100}%` }]} />
          </View>
        ) : null}
        <View style={styles.barSpace} />
      </View>

      <ScrollView ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Animated.View
          style={[
            styles.inner,
            {
              opacity: enter,
              transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
            },
          ]}>
          <View style={styles.heading}>
            <AppText variant="display" accessibilityRole="header" style={styles.title}>
              {title}
            </AppText>
            {subtitle ? <AppText color={theme.textSecondary}>{subtitle}</AppText> : null}
          </View>
          {children}
          {audience && AudienceIcon ? (
            <View style={styles.audience}>
              <AudienceIcon size={15} color={theme.textSecondary} />
              <AppText variant="label" color={theme.textSecondary} style={styles.audienceText}>
                {strings.join.audience[audience]}
              </AppText>
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

/** A soft light falling from the top of the page. */
function TopLight({ tone }: { tone: GlowTone }) {
  const id = useId().replace(/:/g, '');
  return (
    <View style={styles.light} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id={id} cx="18%" cy="0%" rx="105%" ry="100%" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={glows[tone][1]} stopOpacity={0.85} />
            <Stop offset="0.5" stopColor={glows[tone][2]} stopOpacity={0.55} />
            <Stop offset="1" stopColor={glows[tone][2]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  light: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 380,
  },
  page: {
    flex: 1,
  },
  bar: {
    minHeight: minTapSize,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  barSpace: {
    width: 40,
  },
  track: {
    flex: 1,
    height: 5,
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  done: {
    height: 5,
    borderRadius: radii.pill,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  inner: {
    gap: spacing.xl,
  },
  heading: {
    gap: spacing.md,
  },
  title: {
    fontSize: 30,
    lineHeight: 34,
  },
  audience: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  audienceText: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
});
