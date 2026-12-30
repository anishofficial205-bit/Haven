import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LineAnswer, TagAnswer, TileAnswer } from '@/components/Answers';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Mascot } from '@/components/Mascot';
import { StepScreen } from '@/components/StepScreen';
import { strings } from '@/i18n/en';
import { GOALS, HARDS, MOMENT_IDS, suitsSpace, useSaveAnswers, type Answers } from '@/lib/answers';
import { FALLBACK_SPACE_ICON, SPACE_ICONS } from '@/lib/icons';
import { TRIGGER_WARNINGS } from '@/lib/posts';
import { useSpaces, useToggleMembership } from '@/lib/spaces';
import { shades, spacing } from '@/theme';

const copy = strings.join;
const STEPS = ['goal', 'moments', 'hard', 'avoid', 'spaces', 'writing'] as const;
export const PERSONAL_COUNT = STEPS.length;

type Props = {
  username: string;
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
export function PersonalSteps({ username, initial, firstStep, startAt = 0, onBack, onDone }: Props) {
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
    onBack: at > 0 ? () => setAt(at - 1) : onBack,
    // When changing answers later there is nothing to skip: untick, or just go on.
    onSkip: editing
      ? undefined
      : () => {
          setPicked(step === 'spaces' ? null : picked);
          go({ ...answers, ...clearing });
        },
    note: step === 'spaces' ? copy.spaces.note : copy.onPhone,
    footer: <Button label={copy.next} disabled={!editing && !answered} onPress={next} />,
  };

  if (step === 'goal') {
    return (
      <StepScreen {...frame} tone="pink" title={copy.goal.title(username)} subtitle={copy.goal.body}>
        <View style={styles.tiles} accessibilityRole="radiogroup">
          {GOALS.map((goal) => (
            <View key={goal} style={styles.tile}>
              <TileAnswer
                label={copy.goal.options[goal]}
                selected={answers.goal === goal}
                onPress={() => change({ goal: answers.goal === goal ? null : goal })}
                picture={<Mascot feature={goal} size={68} />}
              />
            </View>
          ))}
        </View>
      </StepScreen>
    );
  }
  if (step === 'moments') {
    return (
      <StepScreen {...frame} tone="lilac" title={copy.moments.title} subtitle={copy.moments.body}>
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
      <StepScreen {...frame} tone="orange" title={copy.hard.title}>
        <View accessibilityRole="radiogroup" style={styles.lines}>
          {HARDS.map((hard) => (
            <LineAnswer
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
      <StepScreen {...frame} tone="mint" title={copy.avoid.title} subtitle={copy.avoid.body}>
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
          {ordered.map((space) => {
            const Icon = SPACE_ICONS[space.slug] ?? FALLBACK_SPACE_ICON;
            const selected = chosen.includes(space.id);
            return (
              <View key={space.id} style={styles.tile}>
                <TileAnswer
                  many
                  short
                  label={space.name}
                  selected={selected}
                  onPress={() => setPicked(toggle(chosen, space.id))}
                  picture={<Icon size={30} strokeWidth={2.2} color={selected ? shades.peri[2] : shades.peri[8]} />}
                />
              </View>
            );
          })}
        </View>
      </StepScreen>
    );
  }
  return (
    <StepScreen {...frame} tone="pink" title={copy.writing.title} subtitle={copy.writing.body}>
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
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },
  tile: {
    width: '48.2%',
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  lines: {
    marginTop: -spacing.md,
  },
  group: {
    gap: spacing.md,
  },
});
