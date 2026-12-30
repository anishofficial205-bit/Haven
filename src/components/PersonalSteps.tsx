import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { RowAnswer, TagAnswer, TileAnswer } from '@/components/Answers';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import type { CharacterName } from '@/components/Character';
import { StepScreen } from '@/components/StepScreen';
import { strings } from '@/i18n/en';
import { GOALS, HARDS, MOMENT_IDS, suitsSpace, useSaveAnswers, type Answers, type Goal } from '@/lib/answers';
import { TRIGGER_WARNINGS } from '@/lib/posts';
import { useSpaces, useToggleMembership } from '@/lib/spaces';
import { spacing, type GlowTone } from '@/theme';

const copy = strings.join;
const STEPS = ['goal', 'moments', 'hard', 'avoid', 'spaces', 'writing'] as const;
export const PERSONAL_COUNT = STEPS.length;

type Look = { tone: GlowTone; art: CharacterName };
const GOAL_LOOKS: Record<Goal, Look> = {
  scenarios: { tone: 'orange', art: 'think' },
  confess: { tone: 'lilac', art: 'face-5' },
  spaces: { tone: 'peri', art: 'peri' },
  help: { tone: 'mint', art: 'mint' },
};
const SPACE_LOOKS: Record<string, Look> = {
  'digital-boundaries': { tone: 'lilac', art: 'face-5' },
  'college-workplace': { tone: 'orange', art: 'face-6' },
  relationships: { tone: 'pink', art: 'face-2' },
  'family-pressure': { tone: 'mint', art: 'mint' },
  lgbtq: { tone: 'orange', art: 'yellow' },
  'just-talk': { tone: 'peri', art: 'peri' },
};
const FALLBACK_LOOK: Look = { tone: 'lilac', art: 'face-12' };
const pairs = <T,>(list: T[]) => list.flatMap((_, i) => (i % 2 ? [] : [list.slice(i, i + 2)]));

type Props = {
  initial: Answers;
  /** Progress shown on the first of these questions. Leave out when editing later. */
  firstStep?: number;
  startAt?: number;
  onBack?: () => void;
  onDone: () => void;
};

/**
 * The questions that shape the app around one person. Every one can be
 * skipped, and every one changes something (see src/lib/answers.ts).
 */
export function PersonalSteps({ initial, firstStep, startAt = 0, onBack, onDone }: Props) {
  const small = useWindowDimensions().height < 720;
  const save = useSaveAnswers();
  const spaces = useSpaces();
  const membership = useToggleMembership();
  const [at, setAt] = useState(startAt);
  const [answers, setAnswers] = useState(initial);
  // Null until touched, so spaces already joined show as picked.
  const [picked, setPicked] = useState<string[] | null>(null);
  const joined = spaces.data?.filter((space) => space.joined).map((space) => space.id) ?? [];
  const chosen = picked ?? joined;

  const step = STEPS[at];
  const editing = firstStep === undefined;
  const change = (patch: Partial<Answers>) => setAnswers({ ...answers, ...patch });
  const toggle = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

  const go = (next: Answers) => {
    save(next);
    setAnswers(next);
    if (at + 1 < STEPS.length) setAt(at + 1);
    else onDone();
  };
  const next = () => {
    if (step === 'spaces') {
      for (const space of spaces.data ?? []) {
        if (space.joined !== chosen.includes(space.id)) membership.mutate({ spaceId: space.id, joined: space.joined });
      }
    }
    go(answers);
  };
  const clearing = {
    goal: { goal: null },
    moments: { moments: [] },
    hard: { hard: null },
    avoid: { avoid: [] },
    spaces: {},
    writing: { language: null, time: null },
  }[step];

  const answered = {
    goal: answers.goal !== null,
    moments: answers.moments.length > 0,
    hard: answers.hard !== null,
    avoid: answers.avoid.length > 0,
    spaces: chosen.length > 0 || picked !== null,
    writing: answers.language !== null || answers.time !== null,
  }[step];

  const frame = {
    step: firstStep === undefined ? undefined : firstStep + at,
    order: at,
    onBack: at > 0 ? () => setAt(at - 1) : onBack,
    // When changing answers later there is nothing to skip: untick, or just go on.
    onSkip: editing
      ? undefined
      : () => {
          setPicked(step === 'spaces' ? null : picked);
          go({ ...answers, ...clearing });
        },
    footer: <Button label={copy.next} disabled={!editing && !answered} onPress={next} />,
  };

  if (step === 'goal') {
    return (
      <StepScreen {...frame} tone="pink" title={copy.goal.title} subtitle={copy.goal.body}>
        <View style={styles.tiles} accessibilityRole="radiogroup">
          {pairs(GOALS).map((row) => (
            <View key={row[0]} style={styles.pair}>
              {row.map((goal) => (
                <TileAnswer
                  key={goal}
                  {...GOAL_LOOKS[goal]}
                  artSize={small ? 118 : 158}
                  label={copy.goal.options[goal]}
                  selected={answers.goal === goal}
                  onPress={() => change({ goal: answers.goal === goal ? null : goal })}
                />
              ))}
            </View>
          ))}
        </View>
      </StepScreen>
    );
  }
  if (step === 'moments') {
    return (
      <StepScreen
        {...frame}
        tone="lilac"
        art="face-5"
        note={copy.onPhone}
        title={copy.moments.title}
        subtitle={copy.moments.body}>
        <View style={styles.tags}>
          {MOMENT_IDS.map((moment) => (
            <TagAnswer
              key={moment}
              many
              label={copy.moments.options[moment]}
              selected={answers.moments.includes(moment)}
              onPress={() => change({ moments: toggle(answers.moments, moment) })}
            />
          ))}
        </View>
      </StepScreen>
    );
  }
  if (step === 'hard') {
    return (
      <StepScreen {...frame} tone="orange" art="think" title={copy.hard.title}>
        <View accessibilityRole="radiogroup" style={styles.rows}>
          {HARDS.map((hard) => (
            <RowAnswer
              key={hard}
              label={copy.hard.options[hard]}
              selected={answers.hard === hard}
              onPress={() => change({ hard: answers.hard === hard ? null : hard })}
            />
          ))}
        </View>
      </StepScreen>
    );
  }
  if (step === 'avoid') {
    return (
      <StepScreen
        {...frame}
        tone="pink"
        art="shy"
        note={copy.onPhone}
        title={copy.avoid.title}
        subtitle={copy.avoid.body}>
        <View style={styles.tags}>
          {TRIGGER_WARNINGS.map((warning) => (
            <TagAnswer
              key={warning}
              many
              label={strings.triggerWarnings[warning]}
              selected={answers.avoid.includes(warning)}
              onPress={() => change({ avoid: toggle(answers.avoid, warning) })}
            />
          ))}
        </View>
      </StepScreen>
    );
  }
  if (step === 'spaces') {
    // The ones that fit what they picked come first. Nothing is ticked for them.
    const ordered = [...(spaces.data ?? [])].sort(
      (a, b) =>
        Number(suitsSpace(b.slug, answers)) - Number(suitsSpace(a.slug, answers)) || a.sort_order - b.sort_order,
    );
    return (
      <StepScreen {...frame} tone="peri" title={copy.spaces.title} subtitle={copy.spaces.body}>
        <View style={styles.tiles}>
          {pairs(ordered).map((row) => (
            <View key={row[0].id} style={[styles.pair, styles.shortPair]}>
              {row.map((space) => (
                <TileAnswer
                  key={space.id}
                  many
                  {...(SPACE_LOOKS[space.slug] ?? FALLBACK_LOOK)}
                  artSize={small ? 78 : 112}
                  label={space.name}
                  selected={chosen.includes(space.id)}
                  onPress={() => setPicked(toggle(chosen, space.id))}
                />
              ))}
            </View>
          ))}
        </View>
      </StepScreen>
    );
  }
  return (
    <StepScreen
      {...frame}
      tone="mint"
      art="mint"
      note={copy.onPhone}
      title={copy.writing.title}
      subtitle={copy.writing.body}>
      {(
        [
          { key: 'language', label: copy.writing.language, options: strings.help.form.languageOptions },
          { key: 'time', label: copy.writing.time, options: strings.help.form.timeOptions },
        ] as const
      ).map((group) => (
        <View key={group.key} style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={group.label}>
          <AppText variant="heading">{group.label}</AppText>
          <View style={styles.tags}>
            {group.options.map((option) => (
              <TagAnswer
                key={option}
                label={option}
                selected={answers[group.key] === option}
                onPress={() => change({ [group.key]: answers[group.key] === option ? null : option })}
              />
            ))}
          </View>
        </View>
      ))}
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  // The tiles share out whatever height is left, so they fill the page.
  tiles: {
    flexGrow: 1,
    marginHorizontal: -6,
    marginTop: -spacing.sm,
    gap: 2,
  },
  pair: {
    flexGrow: 1,
    flexBasis: 176,
    flexDirection: 'row',
    gap: 2,
  },
  shortPair: {
    flexBasis: 134,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  rows: {
    gap: spacing.sm + 2,
  },
  group: {
    gap: spacing.md,
  },
});
