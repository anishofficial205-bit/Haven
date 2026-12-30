import { router, usePathname } from 'expo-router';
import { useState } from 'react';

import { AppText } from '@/components/AppText';
import { BigInput } from '@/components/BigInput';
import { Button } from '@/components/Button';
import { StepScreen } from '@/components/StepScreen';
import { PASSWORD_MIN, USERNAME_MAX } from '@/config';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { goBack } from '@/lib/nav';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const copy = strings.forgotPassword;

export default function ForgotPasswordScreen() {
  const pathname = usePathname();
  const theme = useTheme();
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const onSubmit = async () => {
    setError(null);
    if (!isSupabaseConfigured) return setError(strings.common.notConfigured);
    setSubmitting(true);
    const { data, error: failure } = await supabase.rpc('reset_password_with_recovery_code', {
      p_username: username,
      p_code: code,
      p_new_password: password,
    });
    setSubmitting(false);
    if (failure) setError(strings.common.genericError);
    else if (data === 'ok') setDone(true);
    else if (data === 'locked') setError(copy.locked);
    else if (data === 'weak') setError(copy.weak);
    else setError(copy.invalid);
  };

  if (done) {
    return (
      <StepScreen
        tone="peri"
        art="peri"
        title={copy.successTitle}
        subtitle={copy.successBody}
        footer={<Button label={copy.backToSignIn} onPress={() => router.replace('/sign-in')} />}>
        {null}
      </StepScreen>
    );
  }

  return (
    <StepScreen
      tone="peri"
      title={copy.title}
      subtitle={copy.body}
      onBack={() => goBack(pathname)}
      footer={
        <>
          {error ? (
            <AppText variant="label" color={theme.danger} accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : null}
          <Button
            label={copy.submit}
            disabled={!username || !code || password.length < PASSWORD_MIN}
            loading={submitting}
            onPress={onSubmit}
          />
        </>
      }>
      <BigInput
        label={strings.signIn.usernameLabel}
        value={username}
        onChangeText={(text) => setUsername(text.trim())}
        maxLength={USERNAME_MAX}
        autoComplete="username"
      />
      <BigInput
        label={copy.codeLabel}
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={20}
      />
      <BigInput
        label={copy.newPasswordLabel}
        value={password}
        onChangeText={setPassword}
        password
        autoComplete="new-password"
        help={strings.createAccount.passwordHelp}
      />
      <AppText variant="label" color={theme.textSecondary}>
        {copy.lostCode}
      </AppText>
    </StepScreen>
  );
}
