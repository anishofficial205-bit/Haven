import { router } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Dots } from '@/components/Dots';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { useAuth } from '@/lib/auth';
import { usePanic } from '@/lib/panic';
import { FEATURE_TONE, fonts, radii, shades, spacing, type Feature } from '@/theme';

type Props = {
  /** The tab's name, shown in the chip */
  label: string;
  /** Which area's colour the chip's dot takes. Leave out on Home, which uses yellow. */
  feature?: Feature;
};

const ME = shades[FEATURE_TONE.profile];

/**
 * The bar on every tab: where you are as a small chip in that area's colour,
 * then your initial (opens Profile) and the panic shield, styled as a pair.
 */
export function AppHeader({ label, feature }: Props) {
  const theme = useTheme();
  const { profile } = useAuth();
  const { quickExit, openHelp } = usePanic();
  const insets = useSafeAreaInsets();
  const dot = feature ? shades[FEATURE_TONE[feature]][2] : theme.primary;
  const initial = (profile?.username ?? '').charAt(0).toUpperCase();

  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.md }]}>
      <Dots />
      <View
        accessibilityRole="header"
        style={[styles.chip, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[styles.dot, { backgroundColor: dot }]} />
        <AppText variant="label" numberOfLines={1} style={styles.chipText}>
          {label}
        </AppText>
      </View>
      <View style={styles.flex} />
      <Pressable
        onPress={() => router.push('/profile')}
        accessibilityRole="button"
        accessibilityLabel={strings.header.openProfile}
        hitSlop={4}
        style={[styles.button, { backgroundColor: ME[7], borderColor: ME[6] }]}>
        <AppText color={ME[1]} style={styles.initial}>
          {initial}
        </AppText>
      </Pressable>
      <Pressable
        onPress={quickExit}
        onLongPress={openHelp}
        accessibilityRole="button"
        accessibilityLabel={strings.header.panicButton}
        accessibilityHint={strings.header.panicHint}
        hitSlop={4}
        style={[styles.button, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <ShieldCheck size={18} color={theme.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  flex: {
    flex: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 40,
    paddingLeft: 14,
    paddingRight: spacing.lg - 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexShrink: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    fontSize: 15,
    lineHeight: 20,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 20,
  },
});
