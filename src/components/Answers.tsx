import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PressableScale } from '@/components/PressableScale';
import { useTheme } from '@/hooks/useTheme';
import { radii, spacing } from '@/theme';

type AnswerProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Can several be picked, or just one? */
  many?: boolean;
};

const a11y = ({ label, selected, many }: AnswerProps) =>
  ({
    accessibilityLabel: label,
    accessibilityRole: many ? 'checkbox' : 'radio',
    accessibilityState: many ? { checked: selected } : { selected },
  }) as const;

/** A full-width pill, for a short list of short answers. */
export function PillAnswer(props: AnswerProps) {
  const theme = useTheme();
  const { label, selected, onPress } = props;
  return (
    <PressableScale
      {...a11y(props)}
      onPress={onPress}
      style={[styles.pill, { borderColor: theme.text, backgroundColor: selected ? theme.text : 'transparent' }]}>
      <AppText variant="heading" color={selected ? theme.background : theme.text}>
        {label}
      </AppText>
    </PressableScale>
  );
}

/** A tag in a cloud, for picking several from many. */
export function TagAnswer(props: AnswerProps) {
  const theme = useTheme();
  const { label, selected, onPress } = props;
  return (
    <PressableScale
      {...a11y(props)}
      onPress={onPress}
      style={[styles.tag, { borderColor: theme.text, backgroundColor: selected ? theme.text : 'transparent' }]}>
      <AppText variant="bodyStrong" color={selected ? theme.background : theme.text}>
        {label}
      </AppText>
    </PressableScale>
  );
}

/** A line of large type with a rule under it, for sentences worth reading. */
export function LineAnswer(props: AnswerProps) {
  const theme = useTheme();
  const { label, selected, onPress } = props;
  return (
    <PressableScale {...a11y(props)} onPress={onPress} style={[styles.line, { borderColor: theme.border }]}>
      <AppText variant="title" style={styles.lineText}>
        {label}
      </AppText>
      <View style={[styles.tick, { borderColor: theme.text, backgroundColor: selected ? theme.text : 'transparent' }]}>
        {selected ? <Check size={16} color={theme.background} strokeWidth={3.4} /> : null}
      </View>
    </PressableScale>
  );
}

/** A square with a picture, two to a row. */
export function TileAnswer({ picture, short, ...props }: AnswerProps & { picture: ReactNode; short?: boolean }) {
  const theme = useTheme();
  const { label, selected, onPress } = props;
  return (
    <PressableScale
      {...a11y(props)}
      onPress={onPress}
      style={[styles.tile, short && styles.short, { backgroundColor: selected ? theme.text : theme.surface }]}>
      {picture}
      <AppText variant="bodyStrong" color={selected ? theme.background : theme.text} style={styles.tileText}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 62,
    borderRadius: radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    minHeight: 46,
    borderRadius: radii.pill,
    borderWidth: 1.6,
    paddingHorizontal: spacing.lg - 3,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    minHeight: 72,
    borderBottomWidth: 1.6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  lineText: {
    flex: 1,
    fontSize: 23,
    lineHeight: 28,
    letterSpacing: -0.7,
  },
  tick: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    minHeight: 158,
    borderRadius: 28,
    padding: spacing.lg - 4,
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  short: {
    minHeight: 112,
  },
  tileText: {
    lineHeight: 20,
  },
});
