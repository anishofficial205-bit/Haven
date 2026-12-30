import { useQuery } from '@tanstack/react-query';
import { router, usePathname } from 'expo-router';
import { Check, Shuffle, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Option } from '@/components/Option';
import { StepScreen } from '@/components/StepScreen';
import { TextField } from '@/components/TextField';
import { AVATAR_COUNT, USERNAME_MAX, USERNAME_MIN } from '@/config';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import {
  checkUsername,
  isUsernameWellFormed,
  passwordStrength,
  suggestUsernames,
  type AgeBand,
  type UsernameStatus,
} from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { goBack } from '@/lib/nav';
import { isSupabaseConfigured } from '@/lib/supabase';
import { minTapSize, radii, spacing } from '@/theme';

const copy = strings.join;
const BANDS: AgeBand[] = ['under_16', '16_17', '18_22', '23_plus'];
const AVATAR_IDS = Array.from({ length: AVATAR_COUNT }, (_, i) => i + 1);
type Step = 'ask' | 'age' | 'name' | 'face' | 'password';
const ORDER: Step[] = ['ask', 'age', 'name', 'face', 'password'];

/**
 * Joining, one question at a time. It starts by asking permission to ask,
 * and "not right now" gets a kind answer instead of a nudge.
 */
export default function JoinScreen() {
  const theme = useTheme();
  const pathname = usePathname();
  const { signUp } = useAuth();
  const [step, setStep] = useState<Step | 'declined'>('ask');
  const [band, setBand] = useState<AgeBand | null>(null);
  const [username, setUsername] = useState('');
  const [checkedName, setCheckedName] = useState('');
  const [ideasRound, setIdeasRound] = useState(0);
  const [avatarId, setAvatarId] = useState(1);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const number = ORDER.indexOf(step as Step) + 1;
  const back = () => {
    setFormError(null);
    if (number <= 1) goBack(pathname);
    else setStep(ORDER[number - 2]);
  };

  // Ask the database about the name a moment after typing stops.
  useEffect(() => {
    const timer = setTimeout(() => setCheckedName(username), 400);
    return () => clearTimeout(timer);
  }, [username]);

  const wellFormed = isUsernameWellFormed(username);
  const settled = checkedName === username;
  const check = useQuery({
    queryKey: ['username-check', checkedName],
    enabled: wellFormed && settled && isSupabaseConfigured,
    gcTime: 0,
    retry: 1,
    queryFn: async () => {
      const result = await checkUsername(checkedName);
      const needsIdeas = result === 'taken' || result === 'blocked';
      return {
        status: result,
        suggestions: needsIdeas ? await suggestUsernames(checkedName, result === 'blocked') : [],
      };
    },
  });
  const ideas = useQuery({
    queryKey: ['username-ideas', ideasRound],
    enabled: step === 'name' && isSupabaseConfigured,
    retry: 1,
    staleTime: Infinity,
    queryFn: () => suggestUsernames('', true),
  });

  let status: UsernameStatus | 'checking' | 'idle' = 'idle';
  if (username.length >= USERNAME_MIN && !wellFormed) status = 'invalid';
  else if (wellFormed && isSupabaseConfigured) {
    status = !settled || check.isFetching ? 'checking' : (check.data?.status ?? 'idle');
  }
  const rejected = status === 'taken' || status === 'blocked';
  const suggestions = (rejected ? check.data?.suggestions : ideas.data) ?? [];
  // Without an answer about the name nobody can sign up, so say why instead of leaving a dead button.
  const unreachable = wellFormed && settled && check.isError && !check.isFetching;

  const strength = passwordStrength(password);
  const strengthColor = { tooShort: theme.danger, weak: theme.warning, okay: theme.primary, strong: theme.success }[strength];
  const strengthSteps = { tooShort: 0, weak: 1, okay: 2, strong: 3 }[strength];

  const onSubmit = async () => {
    if (!band || band === 'under_16' || strength === 'tooShort') return;
    setFormError(null);
    if (!isSupabaseConfigured) return setFormError(strings.common.notConfigured);
    setSubmitting(true);
    try {
      await signUp({ username, password, avatarId, ageBand: band });
    } catch {
      // The name may have been taken in the last few seconds: check again, and
      // go back to that question if so.
      const latest = await check.refetch();
      setSubmitting(false);
      if (latest.data?.status === 'taken' || latest.data?.status === 'blocked') setStep('name');
      else setFormError(strings.common.genericError);
    }
  };

  if (step === 'declined') {
    return (
      <StepScreen
        title={copy.declined.title}
        subtitle={copy.declined.body}
        footer={
          <>
            <Button label={copy.declined.back} onPress={() => goBack(pathname)} />
            <Button variant="text" label={strings.helplines.link} onPress={() => router.push('/helplines')} />
          </>
        }
      />
    );
  }

  if (step === 'ask') {
    return (
      <StepScreen
        step={number}
        onBack={back}
        title={copy.ask.title}
        subtitle={copy.ask.body}
        footer={
          <>
            <Button label={copy.ask.yes} onPress={() => setStep('age')} />
            <Button variant="secondary" label={copy.ask.no} onPress={() => setStep('declined')} />
          </>
        }>
        <View style={[styles.lists, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <AppText variant="label" color={theme.textSecondary}>
            {copy.ask.willLabel}
          </AppText>
          {copy.ask.will.map((item) => (
            <View key={item} style={styles.listRow}>
              <Check size={18} color={theme.success} strokeWidth={2.6} />
              <AppText variant="bodyStrong" style={styles.flex}>
                {item}
              </AppText>
            </View>
          ))}
          <View style={[styles.rule, { backgroundColor: theme.border }]} />
          <AppText variant="label" color={theme.textSecondary}>
            {copy.ask.neverLabel}
          </AppText>
          {copy.ask.never.map((item) => (
            <View key={item} style={styles.listRow}>
              <X size={18} color={theme.danger} strokeWidth={2.6} />
              <AppText variant="bodyStrong" style={styles.flex}>
                {item}
              </AppText>
            </View>
          ))}
        </View>
      </StepScreen>
    );
  }

  if (step === 'age') {
    return (
      <StepScreen
        step={number}
        onBack={back}
        title={strings.age.title}
        subtitle={strings.age.body}
        audience="you"
        footer={
          <Button
            label={strings.age.continue}
            disabled={!band}
            onPress={() => (band === 'under_16' ? router.push('/not-yet') : setStep('name'))}
          />
        }>
        <View accessibilityRole="radiogroup" style={styles.options}>
          {BANDS.map((option) => (
            <Option key={option} role="radio" label={strings.age.bands[option]} selected={option === band} onPress={() => setBand(option)} />
          ))}
        </View>
      </StepScreen>
    );
  }

  if (step === 'name') {
    return (
      <StepScreen
        step={number}
        onBack={back}
        title={copy.name.title}
        subtitle={copy.name.body}
        audience="you"
        footer={
          <>
            {unreachable ? (
              <>
                <AppText variant="label" color={theme.danger} accessibilityLiveRegion="polite">
                  {strings.common.offline}
                </AppText>
                <Button variant="secondary" label={strings.common.retry} onPress={() => check.refetch()} />
              </>
            ) : null}
            <Button label={strings.age.continue} disabled={status !== 'ok'} onPress={() => setStep('face')} />
          </>
        }>
        <TextField
          label={strings.createAccount.usernameLabel}
          value={username}
          onChangeText={(text) => setUsername(text.replace(/\s/g, ''))}
          maxLength={USERNAME_MAX}
          autoComplete="off"
          onSubmitEditing={() => status === 'ok' && setStep('face')}
          help={
            status === 'checking' ? strings.createAccount.usernameChecking
            : status === 'ok' ? strings.createAccount.usernameOk
            : strings.createAccount.usernameHelp
          }
          error={
            status === 'invalid' ? strings.createAccount.usernameInvalid
            : status === 'taken' ? strings.createAccount.usernameTaken
            : status === 'blocked' ? strings.createAccount.usernameBlocked
            : undefined
          }
        />
        <View style={styles.ideas}>
          {rejected ? null : (
            <AppText variant="label" color={theme.textSecondary}>
              {copy.name.ideas}
            </AppText>
          )}
          <View style={styles.chips}>
            {suggestions.map((name) => (
              <Pressable
                key={name}
                onPress={() => setUsername(name)}
                accessibilityRole="button"
                style={[styles.idea, { borderColor: name === username ? theme.primary : 'rgba(255, 255, 255, 0.4)' }]}>
                <AppText variant="label">{name}</AppText>
              </Pressable>
            ))}
            {rejected ? null : (
              <Pressable
                onPress={() => setIdeasRound(ideasRound + 1)}
                accessibilityRole="button"
                accessibilityLabel={copy.name.more}
                style={[styles.idea, styles.shuffle, { backgroundColor: theme.surfaceAlt }]}>
                <Shuffle size={17} color={theme.text} />
              </Pressable>
            )}
          </View>
        </View>
      </StepScreen>
    );
  }

  if (step === 'face') {
    return (
      <StepScreen
        step={number}
        onBack={back}
        title={copy.face.title}
        subtitle={copy.face.body}
        audience="you"
        footer={<Button label={strings.age.continue} onPress={() => setStep('password')} />}>
        <View style={styles.chosen}>
          <Avatar id={avatarId} size={132} />
          <AppText variant="heading">{username}</AppText>
        </View>
        <View accessibilityRole="radiogroup" style={styles.avatars}>
          {AVATAR_IDS.map((id) => (
            <Pressable
              key={id}
              onPress={() => setAvatarId(id)}
              accessibilityRole="radio"
              accessibilityLabel={strings.createAccount.avatarOption(id)}
              accessibilityState={{ selected: id === avatarId }}
              style={[styles.avatar, { borderColor: id === avatarId ? theme.primary : 'transparent' }]}>
              <Avatar id={id} size={44} />
            </Pressable>
          ))}
        </View>
      </StepScreen>
    );
  }

  return (
    <StepScreen
      step={number}
      onBack={submitting ? undefined : back}
      title={copy.password.title}
      subtitle={copy.password.body}
      audience="nobody"
      footer={
        <>
          {formError ? (
            <AppText variant="label" color={theme.danger} accessibilityLiveRegion="polite">
              {formError}
            </AppText>
          ) : null}
          <Button label={strings.createAccount.submit} disabled={strength === 'tooShort'} loading={submitting} onPress={onSubmit} />
        </>
      }>
      <View style={styles.ideas}>
        <TextField
          label={strings.createAccount.passwordLabel}
          value={password}
          onChangeText={setPassword}
          password
          autoComplete="new-password"
          onSubmitEditing={onSubmit}
          help={strings.createAccount.passwordHelp}
        />
        {password.length > 0 ? (
          <View
            style={styles.meterRow}
            accessibilityRole="text"
            accessibilityLabel={strings.createAccount.strengthLabel(strings.createAccount.strength[strength])}>
            <View style={styles.meter}>
              {[1, 2, 3].map((part) => (
                <View
                  key={part}
                  style={[styles.meterStep, { backgroundColor: part <= strengthSteps ? strengthColor : theme.border }]}
                />
              ))}
            </View>
            <AppText variant="label" color={strengthColor}>
              {strings.createAccount.strength[strength]}
            </AppText>
          </View>
        ) : null}
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  lists: {
    borderRadius: radii.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rule: {
    height: 1,
    marginVertical: spacing.xs,
  },
  options: {
    gap: spacing.md,
  },
  ideas: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  idea: {
    minHeight: minTapSize,
    paddingHorizontal: spacing.lg - 4,
    borderRadius: radii.pill,
    borderWidth: 1.3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shuffle: {
    borderWidth: 0,
    width: minTapSize,
    paddingHorizontal: 0,
  },
  chosen: {
    alignItems: 'center',
    gap: spacing.md,
  },
  avatars: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  avatar: {
    padding: 3,
    borderWidth: 2.5,
    borderRadius: radii.pill,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  meter: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  meterStep: {
    flex: 1,
    height: 6,
    borderRadius: radii.pill,
  },
});
