import { ChevronLeft, LockKeyhole } from 'lucide-react-native';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Character, type CharacterName } from '@/components/Character';
import { Dots } from '@/components/Dots';
import { Glow } from '@/components/Glow';
import { PanicButton } from '@/components/PanicButton';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { minTapSize, spacing, type GlowTone } from '@/theme';

/** How many steps joining takes, from age to the final yes. */
export const JOIN_STEPS = 12;
const BAR = 52;
const native = Platform.OS !== 'web';

type Head = {
  /** Colour of the glow at the top */
  tone: GlowTone;
  title: string;
  subtitle?: string;
  /** The character leaning in from the right. Leave out for a shorter header, when the answers are pictures. */
  art?: CharacterName;
  /** One wide picture instead of words. The title then sits at the top of the page below. */
  scene?: CharacterName;
};
type Props = Head & {
  /** Position in joining, from 1. Leave out where there is no progress to show. */
  step?: number;
  /** Position among screens that share this frame, so going back slides the other way */
  order?: number;
  /** One line about who sees the answer */
  note?: string;
  onBack?: () => void;
  onSkip?: () => void;
  /** Inside the app: the shield, so there is always a way out */
  shield?: boolean;
  children?: ReactNode;
  /** Buttons pinned to the bottom */
  footer?: ReactNode;
};

/** How far each character is tucked into the corner. */
const PLACE: Partial<Record<CharacterName, { size: number; right: number; bottom: number }>> = {
  peri: { size: 236, right: -52, bottom: -50 },
  mint: { size: 228, right: -44, bottom: -54 },
  think: { size: 226, right: -52, bottom: -46 },
  shy: { size: 252, right: -74, bottom: -54 },
};
const FACE = { size: 220, right: -52, bottom: -50 };

/** The last header shown, so it can slide away even when the next question is a new screen. */
let last: { head: Head; step?: number } | null = null;

/**
 * Signing up and signing in. A glow at the top holds the question and a
 * character; the answers sit under it on the black dots. Moving on slides the
 * glow away like a card and shows the next one beneath.
 */
export function StepScreen({ step, order = step ?? 0, note, onBack, onSkip, shield, children, footer, ...head }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollView>(null);
  const [cards, setCards] = useState<{ now: Head; order: number; leaving: Head | null; back: boolean }>(() => {
    const beside = step && last?.step && Math.abs(last.step - step) === 1;
    return { now: head, order, leaving: beside ? last!.head : null, back: beside ? last!.step! > step : false };
  });
  if (cards.now.title !== head.title) {
    setCards({ now: head, order, leaving: cards.now, back: order < cards.order });
  } else if (cards.now.subtitle !== head.subtitle || cards.now.tone !== head.tone || cards.now.art !== head.art) {
    setCards({ ...cards, now: head });
  }
  const [slide] = useState(() => new Animated.Value(0));
  const [enter] = useState(() => new Animated.Value(0));

  const { tone, title, subtitle, art, scene } = head;
  useEffect(() => {
    last = { head: { tone, title, subtitle, art, scene }, step };
  }, [tone, title, subtitle, art, scene, step]);

  useLayoutEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    slide.setValue(reduced ? 1 : 0);
    enter.setValue(reduced ? 1 : 0);
    if (reduced) return;
    const moves = Animated.parallel([
      Animated.timing(slide, {
        toValue: 1,
        duration: 440,
        easing: Easing.bezier(0.5, 0, 0.75, 0.4),
        useNativeDriver: native,
      }),
      Animated.spring(enter, {
        toValue: 1,
        delay: 120,
        damping: 22,
        stiffness: 210,
        mass: 0.9,
        useNativeDriver: native,
      }),
    ]);
    moves.start(({ finished }) => {
      if (finished) setCards((now) => ({ ...now, leaving: null }));
    });
    return () => moves.stop();
  }, [title, slide, enter, reduced]);

  const away = cards.back ? 1 : -1;
  return (
    <View style={styles.fill}>
      <Dots />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <View style={styles.top}>
          <Animated.View
            style={{ transform: [{ scale: slide.interpolate({ inputRange: [0, 1], outputRange: [0.93, 1] }) }] }}>
            <Header {...head} />
          </Animated.View>
          {cards.leaving && !reduced ? (
            <Animated.View
              aria-hidden
              pointerEvents="none"
              style={[
                styles.leaving,
                {
                  transform: [
                    { translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, away * width * 1.2] }) },
                    { rotate: slide.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${away * 9}deg`] }) },
                  ],
                },
              ]}>
              <Header {...cards.leaving} />
            </Animated.View>
          ) : null}
          <View style={[styles.bar, { top: insets.top + spacing.xs }]}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel={strings.common.back}
                style={[styles.back, { backgroundColor: theme.wash }]}>
                <ChevronLeft size={24} color={theme.text} strokeWidth={2.4} />
              </Pressable>
            ) : (
              <View style={styles.space} />
            )}
            {step ? (
              <View
                style={styles.track}
                accessibilityRole="progressbar"
                accessibilityLabel={strings.join.progress(step, JOIN_STEPS)}
                accessibilityValue={{ min: 0, max: JOIN_STEPS, now: step }}>
                {Array.from({ length: JOIN_STEPS }, (_, i) => (
                  <View key={i} style={[styles.part, i < step && { backgroundColor: theme.text }]} />
                ))}
              </View>
            ) : (
              <View style={styles.fill} />
            )}
            {onSkip ? (
              <Pressable onPress={onSkip} accessibilityRole="button" style={styles.skip}>
                <AppText variant="bodyStrong">{strings.join.skip}</AppText>
              </Pressable>
            ) : shield ? (
              <PanicButton />
            ) : (
              <View style={styles.space} />
            )}
          </View>
        </View>

        <ScrollView
          ref={scroll}
          style={styles.fill}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <Animated.View
            style={[
              styles.inner,
              {
                opacity: enter.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
                transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
              },
            ]}>
            {scene ? (
              <AppText variant="display" accessibilityRole="header" style={styles.title}>
                {title}
              </AppText>
            ) : null}
            {children}
          </Animated.View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          {note ? (
            <View style={styles.note}>
              <LockKeyhole size={13} color={theme.textSecondary} strokeWidth={2.4} />
              <AppText variant="label" color={theme.textSecondary} style={styles.noteText}>
                {note}
              </AppText>
            </View>
          ) : null}
          {footer}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function Header({ tone, title, subtitle, art, scene }: Head) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const typing = useKeyboardOpen();
  const small = height < 720;
  const scale = small ? 0.78 : 1;
  const place = art ? (PLACE[art] ?? FACE) : null;
  const tall = (art || scene) && !typing;
  return (
    <Glow
      tone={tone}
      style={[
        styles.header,
        {
          minHeight: insets.top + (tall ? 254 * scale : 0),
          paddingTop: insets.top + BAR + (tall ? spacing.md : spacing.lg),
        },
      ]}>
      {scene && !typing ? (
        <Character name={scene} size={Math.min(330, width * 0.84) * scale} style={styles.scene} />
      ) : null}
      {place && !typing ? (
        <Character
          name={art!}
          size={place.size * scale}
          style={{ position: 'absolute', right: place.right * scale, bottom: place.bottom * scale }}
        />
      ) : null}
      {scene ? null : (
        <View style={art && !typing ? styles.beside : null}>
          <AppText variant="display" accessibilityRole="header" style={[styles.title, small && styles.smallTitle]}>
            {title}
          </AppText>
          {subtitle ? <AppText style={[styles.subtitle, art && !typing ? styles.narrow : null]}>{subtitle}</AppText> : null}
        </View>
      )}
    </Glow>
  );
}

/** On a phone the keyboard takes half the screen, so the header gives way to the field. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!native) return;
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  top: {
    zIndex: 1,
  },
  leaving: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  header: {
    borderRadius: 0,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    borderTopWidth: 0,
    paddingHorizontal: spacing.lg + 4,
    paddingBottom: spacing.xl - 4,
    justifyContent: 'flex-end',
  },
  scene: {
    alignSelf: 'center',
    marginBottom: -spacing.lg,
  },
  beside: {
    width: '61%',
  },
  title: {
    fontSize: 31,
    lineHeight: 34,
    letterSpacing: -1.4,
  },
  smallTitle: {
    fontSize: 26,
    lineHeight: 29,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: spacing.sm,
  },
  // Keeps the small text clear of the character.
  narrow: {
    maxWidth: 172,
  },
  bar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    height: minTapSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md + 2,
  },
  back: {
    width: minTapSize,
    height: minTapSize,
    borderRadius: minTapSize / 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 2,
  },
  space: {
    width: 30,
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  part: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  skip: {
    height: minTapSize,
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl - 4,
    paddingBottom: spacing.md,
  },
  inner: {
    flexGrow: 1,
    gap: spacing.lg,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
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
