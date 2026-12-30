import type { Href } from 'expo-router';

import type { CharacterName } from '@/components/Character';
import { strings } from '@/i18n/en';
import { forYou, MOMENTS, type Answers, type Goal } from '@/lib/answers';
import type { CameUp, Mood } from '@/lib/checkIn';
import { getScenario, scenarios, statusOf, type Progress, type Scenario } from '@/lib/scenarios';
import type { Space, WeeklyQuestion } from '@/lib/spaces';

const copy = strings.home.suggest;

/** The one thing Home offers, always with the reason for it. */
export type Suggestion = {
  feature: Goal;
  reason: string;
  title: string;
  button: string;
  art: CharacterName;
  href: Href;
};

type Known = {
  answers: Answers | undefined;
  progress: Record<string, Progress> | undefined;
  mood: Mood | null;
  lookBack: { scenario: string; answer: CameUp } | null;
  /** This week's question, from a space the person joined if there is one */
  week: { space: Space; question: WeeklyQuestion } | null;
};

/** What you told us last comes first: your answer about last time, then today's mood, then why you joined. */
export function suggest({ answers, progress, mood, lookBack, week }: Known): Suggestion {
  const status = (scenario: Scenario) => statusOf(progress?.[scenario.id]);
  const ordered = forYou(scenarios, answers);
  const open = ordered.find((item) => status(item) === 'in_progress');
  const next = ordered.find((item) => status(item) === 'new');

  const play = (scenario: Scenario, reason: string): Suggestion => ({
    feature: 'scenarios',
    reason,
    title: scenario.title,
    button: strings.scenarios.play,
    art: 'think',
    href: { pathname: '/scenario/[id]', params: { id: scenario.id } },
  });
  const again = (scenario: Scenario, reason: string, title: string): Suggestion => ({
    ...play(scenario, reason),
    title,
    button: copy.replay,
    href: { pathname: '/scenario/[id]', params: { id: scenario.id, again: '1' } },
  });
  const write = (reason: string): Suggestion => ({
    feature: 'confess',
    reason,
    title: strings.home.doors.confess,
    button: copy.write,
    art: 'shy',
    href: '/compose',
  });
  const spaces = (reason: string): Suggestion => ({
    feature: 'spaces',
    reason: week ? copy.fromSpace(week.space.name) : reason,
    title: week?.question.question ?? strings.home.doors.spaces,
    button: week ? strings.spaces.answer : strings.home.open,
    art: 'peri',
    href: week ? { pathname: '/question/[id]', params: { id: week.question.id } } : '/spaces',
  });
  const help = (reason: string): Suggestion => ({
    feature: 'help',
    reason,
    title: copy.helpTitle,
    button: copy.seeWho,
    art: 'mint',
    href: '/help',
  });
  /** The next scenario, with whatever made us pick it. */
  const practise = (reason?: string): Suggestion => {
    if (open) return { ...play(open, copy.halfway), button: strings.home.continue };
    if (!next) return again(ordered[0], copy.playedAll, ordered[0].title);
    const moment = answers?.moments.find((id) => MOMENTS[id].scenario === next.id);
    const related = answers?.moments.find((id) => MOMENTS[id].domain === next.domain);
    const picked = moment ?? related;
    return play(next, reason ?? (picked ? copy.picked(strings.join.moments.options[picked]) : copy.startHere));
  };

  if (lookBack) {
    const last = getScenario(lookBack.scenario);
    if (lookBack.answer === 'hard' && last) return again(last, copy.wasHard, copy.slowly);
    if (lookBack.answer === 'yes') return practise(copy.saidIt);
    return practise(copy.notYet);
  }
  if (mood === 'good') return practise(copy.good);
  if (mood === 'okay') return spaces(copy.okay);
  if (mood === 'low') return write(copy.low);
  if (mood === 'rough') return help(copy.rough);

  switch (answers?.goal) {
    case 'confess':
      return write(copy.goals.confess);
    case 'spaces':
      return spaces(copy.goals.spaces);
    case 'help':
      return help(copy.goals.help);
    default:
      return practise();
  }
}
