import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/hooks/useTheme';
import { minTapSize, spacing } from '@/theme';

/** A big, tappable answer. */
export function Option({
  label,
  selected,
  onPress,
  role,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  role: 'radio' | 'checkbox';
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
      style={[
        styles.option,
        {
          backgroundColor: selected ? theme.surfaceAlt : theme.surface,
          borderColor: selected ? theme.primary : theme.border,
        },
      ]}>
      <AppText variant="bodyStrong" style={styles.flex}>
        {label}
      </AppText>
      <View
        style={[
          styles.tick,
          role === 'checkbox' && styles.tickSquare,
          { borderColor: selected ? theme.primary : theme.textSecondary, backgroundColor: selected ? theme.primary : 'transparent' },
        ]}>
        {selected ? <Check size={14} color={theme.onPrimary} strokeWidth={3.4} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  option: {
    minHeight: minTapSize + 16,
    borderRadius: 22,
    borderWidth: 1.5,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickSquare: {
    borderRadius: 8,
  },
});
