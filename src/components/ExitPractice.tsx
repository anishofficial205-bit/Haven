import { ShieldCheck } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PaletteContext } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { palettes, radii, shades, spacing } from '@/theme';

export type PracticeStage = 'app' | 'calculator' | 'done';

const KEYS = [
  ['7', '8', '9', '×'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '+'],
  ['0', '.', '%', '='],
];
const P = shades.pink;
const theme = palettes.dark;

type Props = { stage: PracticeStage; onStage: (stage: PracticeStage) => void };

/** A small copy of the app to try the quick exit on, before it's ever needed. */
export function ExitPractice(props: Props) {
  return (
    <PaletteContext value={theme}>
      <Practice {...props} />
    </PaletteContext>
  );
}

function Practice({ stage, onStage }: Props) {
  if (stage === 'calculator') {
    return (
      <View style={[styles.frame, styles.calculator, { borderColor: theme.border }]}>
        <Text style={styles.display}>0</Text>
        {KEYS.map((row) => (
          <View key={row.join('')} style={styles.keys}>
            {row.map((key) => (
              <Pressable
                key={key}
                onLongPress={key === '=' ? () => onStage('done') : undefined}
                delayLongPress={2000}
                accessibilityRole="button"
                accessibilityLabel={key}
                accessibilityHint={key === '=' ? strings.join.exit.hold : undefined}
                style={({ pressed }) => [
                  styles.key,
                  { backgroundColor: '×-+='.includes(key) ? '#FF9F0A' : '#333333', opacity: pressed ? 0.6 : 1 },
                  key === '=' && styles.ring,
                ]}>
                <Text style={styles.keyText}>{key}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={[styles.frame, { borderColor: theme.border, backgroundColor: theme.background }]}>
      <View style={styles.bar}>
        <View style={[styles.chip, { borderColor: theme.border }]}>
          <View style={[styles.dot, { backgroundColor: P[2] }]} />
          <AppText variant="label">{strings.tabs.confess}</AppText>
        </View>
        <Pressable
          onPress={() => onStage('calculator')}
          disabled={stage === 'done'}
          accessibilityRole="button"
          accessibilityLabel={strings.header.panicButton}
          hitSlop={10}
          style={[styles.shield, { borderColor: theme.border }, stage === 'app' && styles.ring]}>
          <ShieldCheck size={20} color={theme.text} />
        </Pressable>
      </View>
      <View style={styles.card} aria-hidden>
        <View style={[styles.line, { width: '88%' }]} />
        <View style={[styles.line, { width: '72%' }]} />
        <View style={[styles.line, { width: '46%' }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 330,
    borderRadius: 28,
    borderWidth: 1,
    padding: spacing.lg - 4,
    gap: spacing.md,
    overflow: 'hidden',
  },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chip: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  shield: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Points at the one thing to touch.
  ring: {
    borderWidth: 2,
    borderColor: '#E8FF2A',
  },
  card: {
    flex: 1,
    borderRadius: 22,
    padding: spacing.lg,
    gap: spacing.md,
    justifyContent: 'flex-end',
    backgroundColor: P[5],
  },
  line: {
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  calculator: {
    backgroundColor: '#000000',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  display: {
    color: '#FFFFFF',
    fontSize: 42,
    lineHeight: 50,
    textAlign: 'right',
    fontWeight: '300',
  },
  keys: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  key: {
    flex: 1,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    userSelect: 'none',
  } as object,
  keyText: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 24,
  },
});
