import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Pool } from '@/components/Character';
import { Avatar, avatarTone } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { ExitPractice, type PracticeStage } from '@/components/ExitPractice';
import { Dots } from '@/components/Dots';
import { Glow } from '@/components/Glow';
import { HoldButton } from '@/components/HoldButton';
import { PERSONAL_COUNT, PersonalSteps } from '@/components/PersonalSteps';
import { StepScreen } from '@/components/StepScreen';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { forYou, NO_ANSWERS, useAnswers } from '@/lib/answers';
import { useAuth } from '@/lib/auth';
import { scenarios } from '@/lib/scenarios';
import { useSpaces } from '@/lib/spaces';
import { spacing, type GlowTone } from '@/theme';

const copy = strings.join;
/** The account questions before this one: age, name, face, password. */
const ACCOUNT_STEPS = 4;

/**
 * The second half of joining, shown once (and again only if CONSENT_VERSION
 * changes): questions that shape the app around you, a go at the quick exit,
 * a yes that both sides give, and what your answers made.
 */
export default function ConsentScreen() {
  const { profile, acceptConsent } = useAuth();
  const theme = useTheme();
  const answers = useAnswers();
  const [part, setPart] = useState<'personal' | 'exit' | 'deal' | 'ready'>('personal');
  const [resumeAt, setResumeAt] = useState(0);
  const [practice, setPractice] = useState<PracticeStage>('app');
  const [agreed, setAgreed] = useState(false);
  const username = profile?.username ?? '';

  if (!answers.data) return null;

  if (part === 'personal') {
    return (
      <PersonalSteps
        initial={answers.data}
        firstStep={ACCOUNT_STEPS + 1}
        startAt={resumeAt}
        onDone={() => {
          setResumeAt(PERSONAL_COUNT - 1);
          setPart('exit');
        }}
      />
    );
  }

  if (part === 'exit') {
    return (
      <StepScreen
        tone="orange"
        art="face-6"
        step={11}
        title={copy.exit.title}
        subtitle={{ app: copy.exit.tap, calculator: copy.exit.hold, done: copy.exit.done }[practice]}
        onBack={() => setPart('personal')}
        onSkip={practice === 'done' ? undefined : () => setPart('deal')}
        footer={<Button label={copy.next} disabled={practice !== 'done'} onPress={() => setPart('deal')} />}>
        <ExitPractice stage={practice} onStage={setPractice} />
      </StepScreen>
    );
  }

  if (part === 'deal') {
    return (
      <StepScreen
        tone="lilac"
        scene="five"
        step={12}
        title={copy.deal.title}
        onBack={() => setPart('exit')}
        footer={
          <>
            <AppText variant="label" color={theme.textSecondary} style={styles.center}>
              {copy.deal.takeBack}
            </AppText>
            <HoldButton
              label={copy.deal.hold}
              holdingLabel={copy.deal.holding}
              doneLabel={copy.deal.agreed}
              done={agreed}
              onDone={() => {
                setAgreed(true);
                // A moment to see that the yes landed.
                setTimeout(() => setPart('ready'), 700);
              }}
            />
          </>
        }>
        {[copy.deal.ours, copy.deal.yours].map((side) => (
          <View key={side.title} style={[styles.side, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <AppText variant="heading">{side.title}</AppText>
            {side.points.map((point) => (
              <AppText key={point} style={styles.point}>
                {point}
              </AppText>
            ))}
          </View>
        ))}
        <Button variant="text" label={strings.consent.readPolicy} onPress={() => router.push('/policy')} />
      </StepScreen>
    );
  }

  return <Ready username={username} avatarId={profile?.avatar_id ?? 1} onOpen={acceptConsent} />;
}

/** What the answers turned into, on the app's own black for the first time. */
function Ready({ username, avatarId, onOpen }: { username: string; avatarId: number; onOpen: () => Promise<void> }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const answers = useAnswers().data ?? NO_ANSWERS;
  const spaces = useSpaces().data?.filter((space) => space.joined) ?? [];
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = forYou(scenarios, answers)[0];

  const open = async () => {
    setOpening(true);
    setError(null);
    try {
      await onOpen();
    } catch {
      setOpening(false);
      setError(strings.common.genericError);
    }
  };

  const blocks: { tone: GlowTone; label: string; text: string }[] = [];
  if (first) blocks.push({ tone: 'lilac', label: copy.ready.first, text: first.title });
  if (answers.hard) blocks.push({ tone: 'orange', label: copy.ready.line, text: copy.hard.lines[answers.hard] });
  if (spaces.length > 0) {
    blocks.push({ tone: 'peri', label: copy.ready.spaces, text: spaces.map((space) => space.name).join(', ') });
  }
  if (answers.avoid.length > 0) {
    blocks.push({
      tone: 'pink',
      label: copy.ready.avoid,
      text: answers.avoid.map((warning) => strings.triggerWarnings[warning]).join(', '),
    });
  }

  return (
    <View style={styles.ready}>
      <Dots />
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.readyContent, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.stage}>
          <Pool tone={avatarTone(avatarId)} size={360} style={styles.pool} />
          <Avatar id={avatarId} size={200} />
        </View>
        <AppText variant="display" accessibilityRole="header" style={styles.readyTitle}>
          {copy.ready.title(username)}
        </AppText>
        <View style={styles.blocks}>
          {blocks.map((block) => (
            <Glow key={block.label} tone={block.tone} style={styles.block}>
              <AppText variant="label">{block.label}</AppText>
              <AppText variant="title">{block.text}</AppText>
            </Glow>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.readyFoot, { paddingBottom: insets.bottom + spacing.md }]}>
        {error ? (
          <AppText variant="label" color={theme.danger} accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
        <AppText variant="label" color={theme.textSecondary} style={styles.center}>
          {copy.ready.change}
        </AppText>
        <Button label={copy.ready.open} loading={opening} onPress={open} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  side: {
    gap: spacing.sm - 2,
    borderRadius: 24,
    borderWidth: 1,
    padding: spacing.lg - 2,
  },
  ready: {
    flex: 1,
  },
  readyContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 220,
  },
  pool: {
    position: 'absolute',
    top: -70,
  },
  point: {
    fontSize: 15,
    lineHeight: 21,
  },
  readyTitle: {
    fontSize: 31,
    lineHeight: 34,
    letterSpacing: -1.4,
    textAlign: 'center',
  },
  blocks: {
    gap: spacing.sm + 2,
    paddingTop: spacing.sm,
  },
  block: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    gap: 2,
  },
  readyFoot: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  center: {
    textAlign: 'center',
  },
});
