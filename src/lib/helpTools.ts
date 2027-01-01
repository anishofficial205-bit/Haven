import { useQuery, useQueryClient } from '@tanstack/react-query';

import { deviceStorage } from '@/lib/storage';

/**
 * What each kind of professional leaves you with: a small thing to try, a line
 * to use, a record of what happened. It stays on this phone and is never sent.
 */
export type Note = { id: string; when: string; what: string };
export type HelpTools = { small: string | null; line: string | null; notes: Note[] };
const NONE: HelpTools = { small: null, line: null, notes: [] };
export const NOTE_MAX = 300;
export const NOTES_LIMIT = 40;

const KEY = 'help-tools';
const noteKey = (id: string) => `help-note-${id}`;
type Saved = { small?: string | null; line?: string | null; notes?: string[] };

async function readIndex(): Promise<Saved> {
  try {
    return JSON.parse((await deviceStorage.get(KEY)) ?? '{}');
  } catch {
    return {};
  }
}

export function useHelpTools() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [KEY],
    queryFn: async (): Promise<HelpTools> => {
      const saved = await readIndex();
      // Each note has its own slot: the phone's keystore only takes small items.
      const notes = await Promise.all((saved.notes ?? []).map((id) => deviceStorage.get(noteKey(id))));
      return {
        small: saved.small ?? null,
        line: saved.line ?? null,
        notes: notes.flatMap((note) => (note ? [JSON.parse(note) as Note] : [])),
      };
    },
  });
  const tools = query.data ?? NONE;

  const save = async (next: HelpTools) => {
    queryClient.setQueryData([KEY], next);
    const index: Saved = { small: next.small, line: next.line, notes: next.notes.map((note) => note.id) };
    await deviceStorage.set(KEY, JSON.stringify(index));
  };

  return {
    tools,
    ready: query.isSuccess,
    keepSmall: (small: string) => save({ ...tools, small }),
    keepLine: (line: string) => save({ ...tools, line }),
    addNote: async (when: string, what: string) => {
      const note = { id: String(Date.now()), when, what };
      await deviceStorage.set(noteKey(note.id), JSON.stringify(note));
      await save({ ...tools, notes: [...tools.notes, note] });
    },
    removeNote: async (id: string) => {
      await deviceStorage.remove(noteKey(id));
      await save({ ...tools, notes: tools.notes.filter((note) => note.id !== id) });
    },
  };
}

export async function forgetHelpTools() {
  const saved = await readIndex();
  await Promise.all([KEY, ...(saved.notes ?? []).map(noteKey)].map((key) => deviceStorage.remove(key).catch(() => {})));
}
