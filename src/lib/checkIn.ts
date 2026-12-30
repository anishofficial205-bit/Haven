import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { Progress } from '@/lib/scenarios';
import { deviceStorage } from '@/lib/storage';

/**
 * How today feels, and whether something you practised came up in real life.
 * Both only change what Home suggests. Like the joining answers, this stays on
 * this phone and is never sent anywhere. A mood is forgotten the next day.
 */
export type Mood = 'good' | 'okay' | 'low' | 'rough';
export const MOODS: Mood[] = ['good', 'okay', 'low', 'rough'];

export type CameUp = 'yes' | 'hard' | 'no';
export const CAME_UP: CameUp[] = ['yes', 'hard', 'no'];

type LookBack = { scenario: string; answer: CameUp };
type CheckIn = {
  day: string;
  mood: Mood | null;
  /** Today's answer about last time */
  lookBack: LookBack | null;
  /** Finished runs already asked about, as "scenario id @ when it was finished" */
  asked: string[];
};

const KEY = 'check-in';
const today = () => new Date().toDateString();

/** A new day clears the mood and the answer, but remembers what was already asked. */
function fresh(saved?: Partial<CheckIn>): CheckIn {
  const sameDay = saved?.day === today();
  return {
    day: today(),
    mood: (sameDay && saved?.mood) || null,
    lookBack: (sameDay && saved?.lookBack) || null,
    asked: saved?.asked ?? [],
  };
}

export function useCheckIn() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [KEY],
    queryFn: async () => {
      try {
        return fresh(JSON.parse((await deviceStorage.get(KEY)) ?? '{}'));
      } catch {
        return fresh();
      }
    },
  });
  // The app may have stayed open past midnight.
  const checkIn = query.data ? fresh(query.data) : undefined;

  const save = (change: Partial<CheckIn>) => {
    const next = { ...fresh(queryClient.getQueryData<CheckIn>([KEY])), ...change };
    queryClient.setQueryData([KEY], next);
    deviceStorage.set(KEY, JSON.stringify(next)).catch(() => {});
  };

  return {
    checkIn,
    setMood: (mood: Mood | null) => save({ mood, lookBack: null }),
    /** Pass null to skip the question. */
    answer: (run: Progress, answer: CameUp | null) =>
      save({
        asked: [...(checkIn?.asked ?? []), runKey(run)].slice(-30),
        lookBack: answer && { scenario: run.scenario_id, answer },
      }),
  };
}

const runKey = (run: Progress) => `${run.scenario_id}@${run.completed_at}`;

/** The newest scenario finished on an earlier day that we haven't asked about yet. */
export function runToAskAbout(progress: Record<string, Progress> | undefined, checkIn: CheckIn | undefined) {
  if (!progress || !checkIn) return null;
  return (
    Object.values(progress)
      .filter((run) => run.completed_at && new Date(run.completed_at).toDateString() !== today())
      .filter((run) => !checkIn.asked.includes(runKey(run)))
      .sort((a, b) => b.completed_at!.localeCompare(a.completed_at!))[0] ?? null
  );
}

export function forgetCheckIn() {
  return deviceStorage.remove(KEY).catch(() => {});
}
