import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { fonts, minTapSize, spacing } from '@/theme';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Hide the label on screen when the question above already says it */
  quietLabel?: boolean;
  help?: string;
  error?: string;
  password?: boolean;
};

/** One big field, ringed in yellow while typing. Used for signing up and signing in. */
export function BigInput({ label, quietLabel, help, error, password, ...rest }: Props) {
  const theme = useTheme();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const Icon = hidden ? Eye : EyeOff;
  return (
    <View style={styles.wrap}>
      {quietLabel ? null : <AppText variant="bodyStrong">{label}</AppText>}
      <View
        style={[
          styles.row,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.danger : focused ? theme.primary : 'rgba(255, 255, 255, 0.28)',
          },
        ]}>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          {...rest}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          secureTextEntry={password && hidden}
          placeholderTextColor="rgba(255, 255, 255, 0.45)"
          selectionColor={theme.primary}
          style={[styles.input, { color: theme.text }]}
        />
        {password ? (
          <Pressable
            onPress={() => setHidden(!hidden)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? strings.common.showPassword : strings.common.hidePassword}
            style={styles.eye}>
            <Icon size={24} color={theme.text} />
          </Pressable>
        ) : null}
      </View>
      {error || help ? (
        <AppText
          variant="label"
          color={error ? theme.danger : theme.textSecondary}
          accessibilityLiveRegion={error ? 'polite' : 'none'}>
          {error ?? help}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.6,
    borderRadius: 22,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: 60,
    fontFamily: fonts.bold,
    fontSize: 20,
    letterSpacing: -0.5,
    padding: 0,
    outlineStyle: 'none',
  } as object,
  eye: {
    width: minTapSize,
    height: minTapSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
