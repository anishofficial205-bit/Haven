import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/hooks/useTheme';
import { radii, spacing } from '@/theme';

const HOLD_MS = 1200;

type Props = {
  label: string;
  /** Shown while the finger is down */
  holdingLabel: string;
  doneLabel: string;
  done: boolean;
  onDone: () => void;
};

/**
 * A yes you have to mean: it only counts if you keep holding, and letting go
 * early takes it back. Screen readers and keyboards can simply press it.
 */
export function HoldButton({ label, holdingLabel, doneLabel, done, onDone }: Props) {
  const theme = useTheme();
  const [fill] = useState(() => new Animated.Value(0));
  const [holding, setHolding] = useState(false);
  const [width, setWidth] = useState(0);

  const start = () => {
    if (done) return;
    setHolding(true);
    Animated.timing(fill, { toValue: 1, duration: HOLD_MS, useNativeDriver: false }).start(({ finished }) => {
      if (!finished) return;
      setHolding(false);
      onDone();
    });
  };
  const letGo = () => {
    if (done || !holding) return;
    setHolding(false);
    fill.stopAnimation();
    Animated.timing(fill, { toValue: 0, duration: 180, useNativeDriver: false }).start();
  };

  const words = (color: string) => (
    <View style={styles.row}>
      {done ? <Check size={20} color={color} strokeWidth={3} /> : null}
      <AppText variant="bodyStrong" color={color} numberOfLines={1}>
        {done ? doneLabel : holding ? holdingLabel : label}
      </AppText>
    </View>
  );

  return (
    <Pressable
      onPressIn={start}
      onPressOut={letGo}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: done }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={onDone}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.button, { borderColor: theme.primary }]}>
      {words(theme.text)}
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: theme.primary,
            width: done ? '100%' : fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          },
        ]}>
        {/* The same words in black, revealed as the yellow passes over them. */}
        <View style={{ width, height: '100%' }}>{words(theme.onPrimary)}</View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 58,
    borderRadius: radii.pill,
    borderWidth: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(232, 255, 42, 0.1)',
    userSelect: 'none',
  } as object,
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  row: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
