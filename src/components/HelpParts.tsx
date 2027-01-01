import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Character } from '@/components/Character';
import { HelplineList } from '@/components/HelplineList';
import { PressableScale } from '@/components/PressableScale';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { FEATURE_TONE, minTapSize, radii, shades, spacing, typography } from '@/theme';

/** The pieces the Help screens share, all in shades of mint. */
const M = shades[FEATURE_TONE.help];

/** One answer in a list. Yellow once picked. */
export function ChoiceRow({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={[styles.row, selected && { backgroundColor: theme.primary, borderColor: theme.primary }]}>
      <AppText variant="bodyStrong" color={selected ? theme.onPrimary : theme.text} style={styles.flex}>
        {label}
      </AppText>
    </PressableScale>
  );
}

/** A detail that is shared only when switched on. */
export function ShareSwitch({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      style={styles.row}>
      <AppText variant="bodyStrong" style={styles.flex}>
        {label}
      </AppText>
      <View style={[styles.track, on && { backgroundColor: M[3] }]}>
        <View style={[styles.knob, on && styles.knobOn]} />
      </View>
    </PressableScale>
  );
}

/** An icon, a bold line and a quieter one. */
export function ActionRow({ icon: Icon, title, body, onPress }: {
  icon: LucideIcon;
  title: string;
  body: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      style={[styles.row, styles.action]}>
      <Icon size={20} color={M[0]} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="label" color={M[2]}>
          {body}
        </AppText>
      </View>
    </PressableScale>
  );
}

/** Initials in a circle. Never a photo, until there are real, consenting professionals. */
export function Monogram({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .filter((part) => !['Dr.', 'Adv.'].includes(part))
    .map((part) => part[0])
    .join('');
  return (
    <View style={styles.monogram} aria-hidden>
      <AppText variant="heading" color={M[7]}>
        {initials}
      </AppText>
    </View>
  );
}

export function Panel({ children, filled }: { children: React.ReactNode; filled?: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.panel,
        filled ? { backgroundColor: M[6], borderColor: M[6] } : { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      {children}
    </View>
  );
}

export function HelpInput({ style, ...props }: TextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      {...props}
      placeholderTextColor={theme.textSecondary}
      style={[
        styles.input,
        typography.body,
        { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border },
        style,
      ]}
    />
  );
}

/** Offered when a message sounds urgent. Sending it is always still possible. */
export function UrgentSheet({ visible, under18, onClose, onSend }: {
  visible: boolean;
  under18: boolean;
  onClose: () => void;
  onSend: () => void;
}) {
  const copy = strings.help.urgent;
  return (
    <BottomSheet visible={visible} title={copy.title} onClose={onClose}>
      <View style={styles.urgent}>
        <Character name="face-4" size={72} />
        <AppText style={styles.flex}>{copy.body}</AppText>
      </View>
      <HelplineList ids={under18 ? ['emergency', 'childline', 'telemanas'] : ['emergency', 'telemanas', 'women']} />
      <Button variant="text" label={copy.anyway} onPress={onSend} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  row: {
    minHeight: 52,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: M[6],
    backgroundColor: M[8],
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg - 4,
  },
  action: {
    minHeight: 72,
  },
  track: {
    width: 46,
    height: 27,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  knob: {
    width: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  knobOn: {
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-end',
  },
  monogram: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: M[1],
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    borderRadius: radii.card,
    borderWidth: 1,
    padding: spacing.lg - 2,
    gap: spacing.md,
  },
  input: {
    minHeight: minTapSize + 6,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.md,
    textAlignVertical: 'top',
    outlineStyle: 'none',
  } as object,
  urgent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
