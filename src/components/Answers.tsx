import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Character, type CharacterName } from '@/components/Character';
import { Glow } from '@/components/Glow';
import { PressableScale } from '@/components/PressableScale';
import { useTheme } from '@/hooks/useTheme';
import { radii, spacing, type GlowTone } from '@/theme';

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

/** A full-width row with a round tick, for picking one from a short list. */
export function RowAnswer(props: AnswerProps) {
  const theme = useTheme();
  const { label, selected, onPress } = props;
  return (
    <PressableScale
      {...a11y(props)}
      onPress={onPress}
      style={[styles.row, { backgroundColor: theme.surface, borderColor: selected ? theme.primary : theme.border }]}>
      <AppText variant="heading" style={styles.rowText}>
        {label}
      </AppText>
      <View
        style={[
          styles.tick,
          selected
            ? { backgroundColor: theme.primary, borderColor: theme.primary }
            : { borderColor: 'rgba(255, 255, 255, 0.35)' },
        ]}>
        {selected ? <Check size={15} color={theme.onPrimary} strokeWidth={3.4} /> : null}
      </View>
    </PressableScale>
  );
}

/** A pill in a cloud, for picking several from many. */
export function TagAnswer(props: AnswerProps) {
  const theme = useTheme();
  const { label, selected, onPress } = props;
  return (
    <PressableScale
      {...a11y(props)}
      onPress={onPress}
      style={[
        styles.tag,
        selected
          ? { backgroundColor: theme.primary, borderColor: theme.primary }
          : { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <AppText variant="bodyStrong" color={selected ? theme.onPrimary : theme.text}>
        {label}
      </AppText>
    </PressableScale>
  );
}

/** A glowing tile with its own character. Only for a handful of short answers. */
export function TileAnswer({
  tone,
  art,
  artSize,
  ...props
}: AnswerProps & { tone: GlowTone; art: CharacterName; artSize: number }) {
  const theme = useTheme();
  const { label, selected, onPress } = props;
  return (
    <PressableScale
      {...a11y(props)}
      onPress={onPress}
      outerStyle={styles.cell}
      style={[styles.ring, { borderColor: selected ? theme.primary : 'transparent' }]}>
      <Glow tone={tone} style={styles.tile}>
        <Character name={art} size={artSize} style={styles.art} />
        <AppText variant="heading" style={styles.tileText}>
          {label}
        </AppText>
        {selected ? (
          <View style={[styles.check, { backgroundColor: theme.primary }]}>
            <Check size={16} color={theme.onPrimary} strokeWidth={3.4} />
          </View>
        ) : null}
      </Glow>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    borderRadius: 24,
    borderWidth: 1.5,
    paddingLeft: spacing.lg,
    paddingRight: spacing.lg - 4,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowText: {
    flex: 1,
  },
  tick: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    minHeight: 44,
    borderRadius: radii.pill,
    borderWidth: 1.2,
    paddingHorizontal: spacing.lg - 3,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cell: {
    flex: 1,
    minWidth: 0,
  },
  // The yellow ring sits just outside the tile, with a sliver of black between.
  ring: {
    flex: 1,
    borderRadius: 32,
    borderWidth: 3,
    padding: 3,
  },
  tile: {
    flex: 1,
    borderRadius: 26,
    padding: spacing.lg - 5,
  },
  art: {
    position: 'absolute',
    right: -16,
    bottom: -16,
  },
  tileText: {
    lineHeight: 21,
  },
  check: {
    position: 'absolute',
    left: 13,
    bottom: 13,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
