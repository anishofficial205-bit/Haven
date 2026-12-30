import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { PostCard, TriggerWarning } from '@/lib/posts';
import type { Domain, Scenario } from '@/lib/scenarios';
import { deviceStorage } from '@/lib/storage';
import type { Feature } from '@/theme';

/**
 * What someone told us when they joined, and what it changes:
 *   goal     which door is the big one on Home
 *   moments  which scenario comes first, and which spaces are suggested first
 *   hard     the "line to borrow" on Home
 *   avoid    posts with these warnings stay out of the feeds
 *   language, time   filled in already when writing to a professional
 * All of it stays on this phone. None of it is ever sent anywhere.
 */
export type Goal = Exclude<Feature, 'profile'>;
export const GOALS: Goal[] = ['scenarios', 'confess', 'spaces', 'help'];

export type Hard = 'no' | 'want' | 'ask' | 'hear' | 'know';
export const HARDS: Hard[] = ['no', 'want', 'ask', 'hear', 'know'];

export type Moment =
  'hug' | 'again' | 'screenshots' | 'questions' | 'photos' | 'friends' | 'assumed' | 'phone' | 'senior' | 'party';
export const MOMENTS: Record<Moment, { domain: Domain; scenario?: string }> = {
  hug: { domain: 'family', scenario: 'family-hug' },
  again: { domain: 'relationships', scenario: 'asked-again' },
  screenshots: { domain: 'digital', scenario: 'screenshot-shared' },
  questions: { domain: 'family' },
  photos: { domain: 'digital', scenario: 'tagged-photo' },
  friends: { domain: 'friends' },
  assumed: { domain: 'relationships', scenario: 'long-term-assumed' },
  phone: { domain: 'digital' },
  senior: { domain: 'college_work', scenario: 'after-hours-work' },
  party: { domain: 'friends' },
};
export const MOMENT_IDS = Object.keys(MOMENTS) as Moment[];

export type Answers = {
  goal: Goal | null;
  moments: Moment[];
  hard: Hard | null;
  avoid: TriggerWarning[];
  language: string | null;
  time: string | null;
};
export const NO_ANSWERS: Answers = { goal: null, moments: [], hard: null, avoid: [], language: null, time: null };

const KEY = 'answers';

export function useAnswers() {
  return useQuery({
    queryKey: [KEY],
    queryFn: async (): Promise<Answers> => {
      try {
        return { ...NO_ANSWERS, ...JSON.parse((await deviceStorage.get(KEY)) ?? '{}') };
      } catch {
        return NO_ANSWERS;
      }
    },
  });
}

export function useSaveAnswers() {
  const queryClient = useQueryClient();
  return async (answers: Answers) => {
    await deviceStorage.set(KEY, JSON.stringify(answers)).catch(() => {});
    queryClient.setQueryData([KEY], answers);
  };
}

export function forgetAnswers() {
  return deviceStorage.remove(KEY).catch(() => {});
}

/** Scenarios about exactly what was picked first, then the same topic, then the rest. */
export function forYou(scenarios: Scenario[], answers: Answers = NO_ANSWERS) {
  const picked = answers.moments.map((moment) => MOMENTS[moment]);
  const score = (scenario: Scenario) => {
    const exact = picked.findIndex((moment) => moment.scenario === scenario.id);
    if (exact >= 0) return exact;
    return picked.some((moment) => moment.domain === scenario.domain) ? 50 : 100;
  };
  return [...scenarios].sort((a, b) => score(a) - score(b));
}

const DOMAIN_SPACE: Record<Domain, string> = {
  family: 'family-pressure',
  friends: 'just-talk',
  relationships: 'relationships',
  digital: 'digital-boundaries',
  college_work: 'college-workplace',
};
/** Is this space about something the person picked? */
export function suitsSpace(slug: string, answers: Answers = NO_ANSWERS) {
  return answers.moments.some((moment) => DOMAIN_SPACE[MOMENTS[moment].domain] === slug);
}

/** Leaves out what someone asked not to see. Their own posts always stay. */
export function withoutAvoided(posts: PostCard[] | undefined, answers: Answers = NO_ANSWERS) {
  if (answers.avoid.length === 0) return posts;
  return posts?.filter((post) => post.is_mine || !post.trigger_warnings.some((item) => answers.avoid.includes(item)));
}
