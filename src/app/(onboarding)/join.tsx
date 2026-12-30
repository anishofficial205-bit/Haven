import { useQuery } from '@tanstack/react-query';
import { router, usePathname } from 'expo-router';
import { Shuffle } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PillAnswer, TagAnswer } from '@/components/Answers';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { BigInput } from '@/components/BigInput';
import { Button } from '@/components/Button';
import { StepScreen } from '@/components/StepScreen';
import { AVATAR_COUNT, USERNAME_MAX, USERNAME_MIN } from '@/config';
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
import { floodPalette, radii, spacing, type GlowTone } from '@/theme';

const copy = strings.join;
const BANDS: AgeBand[] = ['under_16', '16_17', '18_22', '23_plus'];
const AVATAR_IDS = Array.from({ length: AVATAR_COUNT }, (_, i) => i + 1);
type Step = 'age' | 'name' | 'face' | 'password';
const ORDER: Step[] = ['age', 'name', 'face', 'password'];

const TONES: Record<Step, GlowTone> = { age: 'lilac', name: 'peri', face: 'orange', password: 'mint' };

/**
 * The first half of joining: the account. The questions about you come right
 * after it, in src/app/consent.tsx.
 */
export default function JoinScreen() {
  const pathname = usePathname();
  const { signUp } = useAuth();
  const [step, setStep] = useState<Step>('age');
  const palette = floodPalette(TONES[step]);
  const [band, setBand] = useState<AgeBand | null>(null);
  const [username, setUsername] = useState('');
  const [checkedName, setCheckedName] = useState('');
  const [ideasRound, setIdeasRound] = useState(0);
  const [avatarId, setAvatarId] = useState(1);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const number = ORDER.indexOf(step) + 1;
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

  if (step === 'age') {
    return (
      <StepScreen
        tone={TONES.age}
        step={number}
        onBack={back}
        title={strings.age.title}
        subtitle={strings.age.body}
        footer={
          <Button
            label={copy.next}
            disabled={!band}
            onPress={() => (band === 'under_16' ? router.push('/not-yet') : setStep('name'))}
          />
        }>
        <View accessibilityRole="radiogroup" style={styles.pills}>
          {BANDS.map((option) => (
            <PillAnswer
              key={option}
              label={strings.age.bands[option]}
              selected={option === band}
              onPress={() => setBand(option)}
            />
          ))}
        </View>
      </StepScreen>
    );
  }

  if (step === 'name') {
    const said = {
      idle: strings.createAccount.usernameHelp,
      checking: strings.createAccount.usernameChecking,
      ok: strings.createAccount.usernameOk,
      invalid: strings.createAccount.usernameInvalid,
      taken: strings.createAccount.usernameTaken,
      blocked: strings.createAccount.usernameBlocked,
    }[status];
    const wrong = status === 'invalid' || rejected;
    return (
      <StepScreen
        tone={TONES.name}
        step={number}
        onBack={back}
        title={copy.name.title}
        subtitle={copy.name.body}
        note={copy.name.note}
        footer={
          <>
            {unreachable ? (
              <>
                <AppText variant="label" color={palette.danger} accessibilityLiveRegion="polite">
                  {strings.common.offline}
                </AppText>
                <Button variant="secondary" label={strings.common.retry} onPress={() => check.refetch()} />
              </>
            ) : null}
            <Button label={copy.next} disabled={status !== 'ok'} onPress={() => setStep('face')} />
          </>
        }>
        <BigInput
          quietLabel
          label={strings.createAccount.usernameLabel}
          placeholder={copy.name.placeholder}
          value={username}
          onChangeText={(text) => setUsername(text.replace(/\s/g, ''))}
          maxLength={USERNAME_MAX}
          autoComplete="off"
          onSubmitEditing={() => status === 'ok' && setStep('face')}
          help={wrong ? undefined : said}
          error={wrong ? said : undefined}
        />
        <View style={styles.chips}>
          {suggestions.map((name) => (
            <TagAnswer key={name} label={name} selected={name === username} onPress={() => setUsername(name)} />
          ))}
          {rejected ? null : (
            <Pressable
              onPress={() => setIdeasRound(ideasRound + 1)}
              accessibilityRole="button"
              accessibilityLabel={copy.name.more}
              style={[styles.shuffle, { backgroundColor: palette.wash }]}>
              <Shuffle size={19} color={palette.text} strokeWidth={2.4} />
            </Pressable>
          )}
        </View>
      </StepScreen>
    );
  }

  if (step === 'face') {
    return (
      <StepScreen
        tone={TONES.face}
        step={number}
        onBack={back}
        title={copy.face.title}
        subtitle={copy.face.body}
        footer={<Button label={copy.next} onPress={() => setStep('password')} />}>
        <View style={styles.chosen}>
          <Avatar id={avatarId} size={196} />
        </View>
        <View accessibilityRole="radiogroup" style={styles.avatars}>
          {AVATAR_IDS.map((id) => (
            <Pressable
              key={id}
              onPress={() => setAvatarId(id)}
              accessibilityRole="radio"
              accessibilityLabel={strings.createAccount.avatarOption(id)}
              accessibilityState={{ selected: id === avatarId }}
              style={[styles.avatar, { borderColor: id === avatarId ? palette.text : 'transparent' }]}>
              <Avatar id={id} size={42} />
            </Pressable>
          ))}
        </View>
      </StepScreen>
    );
  }

  return (
    <StepScreen
      tone={TONES.password}
      step={number}
      onBack={submitting ? undefined : back}
      title={copy.password.title}
      subtitle={copy.password.body}
      note={copy.password.note}
      footer={
        <>
          {formError ? (
            <AppText variant="label" color={palette.danger} accessibilityLiveRegion="polite">
              {formError}
            </AppText>
          ) : null}
          <Button
            label={strings.createAccount.submit}
            disabled={strength === 'tooShort'}
            loading={submitting}
            onPress={onSubmit}
          />
        </>
      }>
      <View style={styles.ideas}>
        <BigInput
          quietLabel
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
                  style={[styles.meterStep, { backgroundColor: part <= strengthSteps ? palette.text : palette.border }]}
                />
              ))}
            </View>
            <AppText variant="label" color={palette.text}>
              {strings.createAccount.strength[strength]}
            </AppText>
          </View>
        ) : null}
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  pills: {
    gap: spacing.md,
  },
  ideas: {
    gap: spacing.lg,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  shuffle: {
    width: 46,
    height: 46,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chosen: {
    alignItems: 'center',
  },
  avatars: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    rowGap: spacing.xs,
  },
  avatar: {
    padding: 4,
    borderWidth: 2.5,
    borderRadius: 20,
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
