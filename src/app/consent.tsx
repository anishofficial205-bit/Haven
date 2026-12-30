import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ExitPractice, type PracticeStage } from '@/components/ExitPractice';
import { Glow } from '@/components/Glow';
import { HoldButton } from '@/components/HoldButton';
import { Option } from '@/components/Option';
import { StepScreen } from '@/components/StepScreen';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { useAuth } from '@/lib/auth';
import { DOMAINS, scenarios, type Domain } from '@/lib/scenarios';
import { useSaveTopics } from '@/lib/topics';
import { spacing } from '@/theme';

const copy = strings.join;
const TOPICS = DOMAINS.filter((domain) => scenarios.some((scenario) => scenario.domain === domain));

/**
 * The last part of joining, shown once (and again only if CONSENT_VERSION
 * changes): what you'd like to practise, a go at the quick exit, and a yes
 * that both sides give.
 */
export default function ConsentScreen() {
  const theme = useTheme();
  const { profile, acceptConsent } = useAuth();
  const saveTopics = useSaveTopics();
  const [step, setStep] = useState<'topics' | 'exit' | 'deal'>('topics');
  const [topics, setTopics] = useState<Domain[]>([]);
  const [practice, setPractice] = useState<PracticeStage>('app');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (step === 'topics') {
    const next = async (chosen: Domain[]) => {
      await saveTopics(chosen);
      setStep('exit');
    };
    return (
      <StepScreen
        step={7}
        title={copy.topics.title}
        subtitle={copy.topics.body}
        audience="phone"
        footer={
          <>
            <Button label={strings.age.continue} disabled={topics.length === 0} onPress={() => next(topics)} />
            <Button variant="text" label={copy.topics.skip} onPress={() => next([])} />
          </>
        }>
        <View style={styles.options}>
          {TOPICS.map((domain) => (
            <Option
              key={domain}
              role="checkbox"
              label={copy.topics.options[domain]}
              selected={topics.includes(domain)}
              onPress={() =>
                setTopics(topics.includes(domain) ? topics.filter((item) => item !== domain) : [...topics, domain])
              }
            />
          ))}
        </View>
      </StepScreen>
    );
  }

  if (step === 'exit') {
    return (
      <StepScreen
        step={8}
        onBack={() => setStep('topics')}
        title={copy.exit.title}
        subtitle={copy.exit.body}
        footer={
          <>
            <Button label={strings.age.continue} disabled={practice !== 'done'} onPress={() => setStep('deal')} />
            {practice === 'done' ? null : (
              <Button variant="text" label={copy.exit.skip} onPress={() => setStep('deal')} />
            )}
          </>
        }>
        <View style={styles.practice}>
          <AppText variant="bodyStrong" accessibilityLiveRegion="polite">
            {{ app: copy.exit.tap, calculator: copy.exit.hold, done: copy.exit.done }[practice]}
          </AppText>
          <ExitPractice stage={practice} onStage={setPractice} />
        </View>
      </StepScreen>
    );
  }

  const onAgree = () => {
    setAgreed(true);
    setError(null);
    // A moment to see that the yes landed, then in.
    setTimeout(() => {
      acceptConsent().catch(() => {
        setAgreed(false);
        setError(strings.common.genericError);
      });
    }, 1300);
  };

  if (agreed) {
    return (
      <View style={[styles.arrival, { backgroundColor: theme.background }]} accessibilityLiveRegion="polite">
        <Glow tone="lilac" style={styles.arrivalGlow}>
          <Avatar id={profile?.avatar_id ?? 1} size={184} />
          <View style={styles.arrivalWords}>
            <AppText variant="display" style={styles.arrivalTitle}>
              {copy.deal.welcome(profile?.username ?? '')}
            </AppText>
            <AppText style={styles.note}>{copy.deal.welcomeBody}</AppText>
          </View>
        </Glow>
      </View>
    );
  }

  return (
    <StepScreen
      step={9}
      onBack={() => setStep('exit')}
      title={copy.deal.title}
      subtitle={copy.deal.body}
      footer={
        <>
          {error ? (
            <AppText variant="label" color={theme.danger} accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : null}
          <HoldButton
            label={copy.deal.hold}
            holdingLabel={copy.deal.holding}
            doneLabel={copy.deal.agreed}
            done={agreed}
            onDone={onAgree}
          />
          <AppText variant="label" color={theme.textSecondary} style={styles.note}>
            {copy.deal.takeBack}
          </AppText>
        </>
      }>
      {[copy.deal.ours, copy.deal.yours].map((side) => (
        <Card key={side.title}>
          <AppText variant="heading">{side.title}</AppText>
          {side.points.map((point) => (
            <AppText key={point} color="#D5D5DF">
              {point}
            </AppText>
          ))}
        </Card>
      ))}
      <Button variant="text" label={strings.consent.readPolicy} onPress={() => router.push('/policy')} />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: spacing.md,
  },
  practice: {
    gap: spacing.md,
  },
  arrival: {
    flex: 1,
  },
  arrivalGlow: {
    flex: 1,
    borderRadius: 0,
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  arrivalWords: {
    gap: spacing.sm,
  },
  arrivalTitle: {
    fontSize: 32,
    lineHeight: 36,
    textAlign: 'center',
  },
  note: {
    textAlign: 'center',
  },
});
