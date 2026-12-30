import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { Domain, Scenario } from '@/lib/scenarios';
import { deviceStorage } from '@/lib/storage';

/**
 * What someone said they'd like to practise when they joined. It only decides
 * which scenario is offered first, and never leaves the phone.
 */
const KEY = 'topics';

export function useTopics() {
  return useQuery({
    queryKey: [KEY],
    queryFn: async () => {
      try {
        return JSON.parse((await deviceStorage.get(KEY)) ?? '[]') as Domain[];
      } catch {
        return [];
      }
    },
  });
}

export function useSaveTopics() {
  const queryClient = useQueryClient();
  return async (topics: Domain[]) => {
    await deviceStorage.set(KEY, JSON.stringify(topics)).catch(() => {});
    queryClient.setQueryData([KEY], topics);
  };
}

export function forgetTopics() {
  return deviceStorage.remove(KEY).catch(() => {});
}

/** Scenarios about the chosen topics first; otherwise the usual order. */
export function byTopic(scenarios: Scenario[], topics: Domain[] = []) {
  const chosen = (scenario: Scenario) => topics.includes(scenario.domain);
  return [...scenarios.filter(chosen), ...scenarios.filter((scenario) => !chosen(scenario))];
}
