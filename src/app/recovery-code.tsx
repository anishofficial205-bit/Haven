import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { StepScreen } from '@/components/StepScreen';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { formatRecoveryCode } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { fonts, radii, spacing } from '@/theme';

const copy = strings.recoveryCode;

/** Shown once, straight after sign-up. Only a hash of the code is stored. */
export default function RecoveryCodeScreen() {
  const theme = useTheme();
  const { recoveryCode, acknowledgeRecoveryCode } = useAuth();
  const [copied, setCopied] = useState(false);

  if (!recoveryCode) {
    return (
      <StepScreen
        step={6}
        title={copy.title}
        subtitle={copy.failed}
        footer={<Button label={copy.continueAnyway} onPress={acknowledgeRecoveryCode} />}>
        {null}
      </StepScreen>
    );
  }

  const formatted = formatRecoveryCode(recoveryCode);
  return (
    <StepScreen
        step={6}
      title={copy.title}
      subtitle={copy.body}
      footer={<Button label={copy.confirm} onPress={acknowledgeRecoveryCode} />}>
      <View style={[styles.codeBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.primary }]}>
        <AppText variant="label" color={theme.textSecondary}>
          {copy.codeLabel}
        </AppText>
        <AppText
          selectable
          style={styles.code}
          accessibilityLabel={formatted.split('').join(' ')}>
          {formatted}
        </AppText>
      </View>
      <Button
        variant="secondary"
        label={copied ? copy.copied : copy.copy}
        onPress={async () => {
          await Clipboard.setStringAsync(formatted);
          setCopied(true);
        }}
      />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  codeBox: {
    borderRadius: radii.card,
    borderWidth: 2,
    borderStyle: 'dashed',
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  code: {
    fontFamily: fonts.extrabold,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: 2,
    textAlign: 'center',
  },
});
