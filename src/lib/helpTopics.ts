import { strings } from '@/i18n/en';
import type { Professional, ProfessionalType } from '@/lib/help';

export type TopicId = keyof typeof strings.help.ask.topics;
type Topic = {
  id: TopicId;
  /** Focus areas that suit it, best first. Matches focus_areas on a professional. */
  focus: string[];
  /** Set when a different kind of professional would help more */
  best?: ProfessionalType;
};

/** The questions behind each door on the Help tab. */
export const TOPICS: Record<ProfessionalType, Topic[]> = {
  therapist: [
    { id: 'heavy', focus: ['Anxiety'] },
    { id: 'home', focus: ['Family'] },
    { id: 'breakup', focus: ['Breakups', 'Relationships'] },
    { id: 'cant_say_no', focus: ['Boundaries'] },
    { id: 'worth', focus: ['Self-worth'] },
  ],
  intimacy_coach: [
    { id: 'not_ready', focus: ['Consent', 'First relationships', 'Boundaries'] },
    { id: 'how_to_ask', focus: ['Communication', 'Consent', 'Relationships'] },
    { id: 'pushed', focus: ['Consent', 'Boundaries'] },
    { id: 'body', focus: ['Body image', 'Self-worth'] },
    { id: 'photo', focus: ['Leaked images'], best: 'legal_advisor' },
  ],
  legal_advisor: [
    { id: 'photo', focus: ['Leaked images'] },
    { id: 'messages', focus: ['Stalking', 'Online harassment'] },
    { id: 'college', focus: ['College complaints', 'Workplace harassment'] },
    { id: 'rights', focus: ['Your rights'] },
    { id: 'unsure', focus: ['Your rights'] },
  ],
};

/** Until the expert decides otherwise, under-18s are offered a therapist instead of an intimacy coach. */
export function whoFits(door: ProfessionalType, topic: Topic | undefined, ageBand: string | undefined) {
  const best = topic?.best ?? door;
  return best === 'intimacy_coach' && ageBand === '16_17' ? 'therapist' : best;
}

/** The person whose focus and language suit best comes first. */
export function bestFirst(people: Professional[], focus: string[], language: string | null | undefined) {
  const score = (person: Professional) =>
    (person.focus_areas.some((area) => focus.includes(area)) ? 2 : 0) +
    (language && person.languages.includes(language) ? 1 : 0);
  return [...people].sort((a, b) => score(b) - score(a));
}
