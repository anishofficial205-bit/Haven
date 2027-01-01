import content from '../../../content/demo.json';

/**
 * The prototype's built-in backend. It answers the same requests Supabase
 * would, on the device itself: nothing is sent anywhere, so it can't go down.
 * Starter content comes from content/demo.json; whatever the person does is
 * kept in this browser only. Passwords are never checked or stored.
 * src/lib/supabase.ts decides whether this or the real database is used.
 */
type Row = Record<string, any>;
type Store = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => void | Promise<void>;
};
type State = {
  profile: Row | null;
  posts: Row[];
  replies: Row[];
  reactions: Row[];
  space_members: Row[];
  scenario_progress: Row[];
  saves: Row[];
  blocks: Row[];
  reports: Row[];
  help_requests: Row[];
  help_messages: Row[];
};

const KEY = 'prototype_data';
const USER_ID = '99999999-0000-4000-8000-000000000001';
/** In the prototype a "moderator" approves replies by itself, after this long. */
const REVIEW_MS = 15_000;
/** A sample professional answers by itself after this long, from content/help-replies.json. */
const REPLY_MS = 6_000;
const EMOJI = ['with_you', 'hug', 'love', 'got_this', 'same_here'];

const empty = (): State => ({
  profile: null, posts: [], replies: [], reactions: [], space_members: [], scenario_progress: [],
  saves: [], blocks: [], reports: [], help_requests: [], help_messages: [],
});
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const newId = () =>
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
const byNewest = (a: Row, b: Row) => b.created_at.localeCompare(a.created_at);

// The same word filter the database has. Postgres writes word edges as \m and \M.
const TERMS = content.terms.map((term) => ({
  ...term,
  test: new RegExp(
    (term.is_word ? `\\m(?:${term.pattern})\\M` : term.pattern)
      .replace(/\\m/g, '(?<![A-Za-z0-9_])')
      .replace(/\\M/g, '(?![A-Za-z0-9_])'),
    'i',
  ),
}));
function scan(text: string): string | null {
  const hits = TERMS.filter((term) => term.reason !== 'reserved' && term.test.test(text));
  return (hits.find((term) => term.category === 'self_harm') ?? hits[0])?.reason ?? null;
}
function usernameStatus(name: string) {
  if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) return 'invalid';
  const blocked = content.terms.some(
    (term) => term.is_word && term.category !== 'self_harm' && new RegExp(term.pattern, 'i').test(name),
  );
  return blocked ? 'blocked' : 'ok';
}

const SEED_POSTS: Row[] = content.posts.map((post, index) => ({
  ...post,
  status: 'published',
  moderation_reason: null,
  is_seed: true,
  // A few starting reactions, so sample posts don't look abandoned.
  seedCounts: { [EMOJI[index % 5]]: 2 + ((index * 5) % 9), [EMOJI[(index + 2) % 5]]: 1 + ((index * 3) % 5) },
}));
const SEED_REPLIES: Row[] = content.replies.map((reply) => ({
  ...reply, question_id: null, parent_id: null, status: 'approved', moderation_reason: null, is_seed: true,
}));

export function createDemoFetch(store: Store): typeof fetch {
  let loading: Promise<State> | null = null;
  const load = () =>
    (loading ??= (async () => {
      try {
        return { ...empty(), ...JSON.parse((await store.getItem(KEY)) ?? '{}') };
      } catch {
        return empty();
      }
    })());
  const save = async (state: State) => {
    try {
      await store.setItem(KEY, JSON.stringify(state));
    } catch {
      // Storage is full or switched off: carry on in memory.
    }
  };

  const dated = (row: Row): Row => ('hours_ago' in row ? { ...row, created_at: hoursAgo(row.hours_ago) } : row);
  const reviewed = (reply: Row): Row =>
    reply.status === 'pending' && !reply.moderation_reason && Date.now() - Date.parse(reply.created_at) > REVIEW_MS
      ? { ...reply, status: 'approved' }
      : reply;
  const allPosts = (state: State) => [...state.posts, ...SEED_POSTS].map(dated);
  const allReplies = (state: State) => [...SEED_REPLIES, ...state.replies].map(dated).map(reviewed);
  const isMine = (row: Row) => row.mine === true;

  /** Adds any sample reply that is due. Says whether something changed. */
  const answerHelp = (state: State): boolean => {
    let changed = false;
    for (const request of state.help_requests) {
      if (request.paused || request.status === 'closed') continue;
      const thread = state.help_messages.filter((message) => message.request_id === request.id);
      const last = thread[thread.length - 1];
      if (last?.sender === 'staff') continue;
      const turn = new Set(thread.filter((message) => message.sender === 'staff').map((message) => message.turn)).size;
      const script: string[] | undefined = (content.helpReplies as unknown as Record<string, string[][]>)[request.type]?.[turn];
      const due = Date.parse((last ?? request).created_at) + REPLY_MS;
      if (!script || Date.now() < due) continue;
      script.forEach((body, index) =>
        state.help_messages.push({
          id: newId(), request_id: request.id, sender: 'staff', body, turn, created_at: new Date(due + index).toISOString(),
        }),
      );
      request.status = 'accepted';
      changed = true;
    }
    return changed;
  };

  const reactionFields = (state: State, type: string, row: Row) => {
    const own = state.reactions.find((item) => item.target_type === type && item.target_id === row.id)?.emoji ?? null;
    const counts: Record<string, number> = { ...row.seedCounts };
    if (own) counts[own] = (counts[own] ?? 0) + 1;
    return {
      reaction_counts: counts,
      reaction_total: Object.values(counts).reduce((sum, count) => sum + count, 0),
      my_reaction: own,
    };
  };
  const postCard = (state: State, post: Row): Row => {
    const { mine, hours_ago, seedCounts, ...rest } = post;
    const replies = allReplies(state).filter((reply) => reply.post_id === post.id && reply.status === 'approved');
    return {
      ...rest,
      featured_on: null,
      is_mine: isMine(post),
      is_saved: state.saves.some((item) => item.post_id === post.id),
      reply_count: replies.length,
      advice_count: replies.filter((reply) => reply.kind === 'advice').length,
      ...reactionFields(state, 'post', post),
    };
  };
  const feed = (state: State, args: Row, keep: (post: Row) => boolean) => {
    const cards = allPosts(state)
      .filter((post) => keep(post) && (!args.p_tag || post.tags.includes(args.p_tag)))
      .map((post) => postCard(state, post))
      .sort(byNewest);
    if (args.p_sort === 'supported') cards.sort((a, b) => b.reaction_total - a.reaction_total);
    if (args.p_sort === 'replies') cards.sort((a, b) => b.reply_count - a.reply_count);
    return args.p_sort === 'advice' ? cards.filter((post) => post.advice_count > 0) : cards;
  };

  const rpc: Record<string, (state: State, args: Row) => unknown> = {
    username_available: (_state, args) => usernameStatus(args.p_username),
    create_recovery_code: () => {
      const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
      return Array.from({ length: 12 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    },
    reset_password_with_recovery_code: () => true,
    set_help_paused: (state, args) => {
      const request = state.help_requests.find((row) => row.id === args.p_request_id);
      if (request) request.paused = args.p_paused;
      return null;
    },
    delete_my_account: (state) => {
      Object.assign(state, empty());
      return null;
    },
    feed_confessions: (state, args) => feed(state, args, (post) => post.kind === 'confession'),
    feed_space: (state, args) => feed(state, args, (post) => post.space_id === args.p_space_id),
    post_detail: (state, args) =>
      allPosts(state).filter((post) => post.id === args.p_post_id).map((post) => postCard(state, post)),
    my_posts: (state) => allPosts(state).filter(isMine).sort(byNewest).map((post) => postCard(state, post)),
    saved_posts: (state) =>
      allPosts(state).filter((post) => state.saves.some((item) => item.post_id === post.id)).map((post) => postCard(state, post)),
    list_replies: (state, args) => {
      const postIsMine = state.posts.some((post) => post.id === args.p_post_id && isMine(post));
      return allReplies(state)
        .filter((reply) => (args.p_post_id ? reply.post_id === args.p_post_id : reply.question_id === args.p_question_id))
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map(({ mine, hours_ago, seedCounts, ...reply }) => ({
          ...reply,
          highlighted: false,
          is_mine: Boolean(mine),
          by_author: Boolean(mine) && postIsMine,
          ...reactionFields(state, 'reply', reply),
        }));
    },
  };

  /** What the database's triggers fill in when a row is added. */
  const prepare = (state: State, table: string, input: Row): Row => {
    const row: Row = { id: newId(), created_at: new Date().toISOString(), ...input };
    if (table === 'posts') {
      const reason = scan(row.body);
      return {
        space_id: null, post_type: null, tags: [], trigger_warnings: [], is_seed: false, ...row,
        mine: true, status: reason ? 'pending' : 'published', moderation_reason: reason,
      };
    }
    if (table === 'replies') {
      const parent = row.parent_id ? allReplies(state).find((reply) => reply.id === row.parent_id) : null;
      return {
        question_id: null, parent_id: null, ...row, post_id: row.post_id ?? parent?.post_id ?? null,
        mine: true, status: 'pending', moderation_reason: scan(row.body),
      };
    }
    if (table === 'help_requests') return { shared: [], ...row, user_id: USER_ID, status: 'sent', paused: false };
    if (table === 'help_messages') return { ...row, sender: 'user' };
    if (table === 'reports') return { ...row, status: 'open' };
    if (table === 'scenario_progress') return { ...row, updated_at: row.created_at };
    return row;
  };

  const read = (state: State, table: string): Row[] => {
    if (table === 'profiles') return state.profile ? [state.profile] : [];
    if (table === 'spaces') return content.spaces;
    if (table === 'professionals') return content.professionals;
    if (table === 'weekly_questions') return content.questions.map((item) => ({ ...item, week_start: '2026-01-05' }));
    if (table === 'help_requests') {
      return state.help_requests.map((row) => {
        const person = content.professionals.find((item) => item.id === row.professional_id);
        return { shared: [], paused: false, ...row, professionals: person ? { name: person.name, placeholder: person.placeholder, availability_note: person.availability_note } : null };
      });
    }
    return (state as unknown as Record<string, Row[]>)[table] ?? [];
  };

  const json = (body: unknown, status = 200) =>
    new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  const user = (state: State) => ({
    id: USER_ID, aud: 'authenticated', role: 'authenticated', email: `${state.profile?.username ?? 'guest'}@users.invalid`,
    app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z',
  });
  const session = (state: State) => {
    const encode = (value: Row) =>
      btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const lifetime = 10 * 365 * 24 * 3600;
    const exp = Math.floor(Date.now() / 1000) + lifetime;
    return {
      access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: USER_ID, exp, role: 'authenticated' })}.prototype`,
      refresh_token: 'prototype', token_type: 'bearer', expires_in: lifetime, expires_at: exp, user: user(state),
    };
  };

  /** Signing in with any name works. A name that isn't on this device yet gets a ready-made account. */
  const readyMade = (username: string): State => ({
    ...empty(),
    profile: { id: USER_ID, username, avatar_id: 1, age_band: '18_22', role: 'user', consent_version: '1', banned_until: null },
    space_members: content.spaces.slice(0, 2).map((space) => ({ space_id: space.id })),
  });

  const auth = (state: State, path: string, search: URLSearchParams, body: Row): Response => {
    const name = String(body.email ?? '').split('@')[0];
    if (path === 'signup') {
      const data = body.data ?? {};
      Object.assign(state, empty(), {
        profile: {
          id: USER_ID, username: data.username ?? name, avatar_id: data.avatar_id ?? 1, age_band: data.age_band ?? '18_22',
          role: 'user', consent_version: null, banned_until: null,
        },
      });
      return json(session(state));
    }
    if (path === 'token') {
      if (search.get('grant_type') === 'password' && state.profile?.username.toLowerCase() !== name) {
        Object.assign(state, readyMade(name));
      }
      return json(session(state));
    }
    if (path === 'logout') return json(null, 204);
    return json(user(state));
  };

  return async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = new Headers(init?.headers);
    const body: any = typeof init?.body === 'string' && init.body ? JSON.parse(init.body) : {};
    const state = await load();

    if (url.pathname.startsWith('/auth/v1/')) {
      const answer = auth(state, url.pathname.slice('/auth/v1/'.length), url.searchParams, body);
      await save(state);
      return answer;
    }

    const table = url.pathname.slice('/rest/v1/'.length);
    if (table.startsWith('rpc/')) {
      const result = rpc[table.slice(4)]?.(state, body) ?? null;
      if (table === 'rpc/delete_my_account' || table === 'rpc/set_help_paused') await save(state);
      return json(result);
    }

    const tests = [...url.searchParams].flatMap(([column, value]) => {
      const match = /^(eq|lte)\.(.*)$/.exec(value);
      return match ? [{ column, op: match[1], value: match[2] }] : [];
    });
    const matches = (row: Row) =>
      tests.every(({ column, op, value }) => (op === 'eq' ? String(row[column]) === value : String(row[column]) <= value));

    let rows: Row[] = [];
    if (method === 'GET' || method === 'HEAD') {
      if (table.startsWith('help_') && answerHelp(state)) await save(state);
      rows = read(state, table).filter(matches);
      const [column, direction] = (url.searchParams.get('order') ?? '').split('.');
      if (column) {
        rows = [...rows].sort((a, b) => (a[column] < b[column] ? -1 : a[column] > b[column] ? 1 : 0));
        if (direction === 'desc') rows.reverse();
      }
    } else {
      const lists = state as unknown as Record<string, Row[]>;
      if (method === 'POST') {
        rows = (Array.isArray(body) ? body : [body]).map((item: Row) => prepare(state, table, item));
        lists[table]?.push(...rows);
      } else if (method === 'PATCH') {
        rows = (table === 'profiles' ? read(state, table) : (lists[table] ?? [])).filter(matches);
        for (const row of rows) Object.assign(row, body, { updated_at: new Date().toISOString() });
      } else if (method === 'DELETE' && lists[table]) {
        lists[table] = lists[table].filter((row) => !matches(row));
        if (table === 'help_requests') {
          state.help_messages = state.help_messages.filter((message: Row) =>
            state.help_requests.some((request: Row) => request.id === message.request_id),
          );
        }
      }
      await save(state);
      if (!headers.get('prefer')?.includes('return=representation')) return json(null, 204);
    }

    if (headers.get('accept')?.includes('vnd.pgrst.object')) {
      return rows.length === 1 ? json(rows[0]) : json({ code: 'PGRST116', message: 'No single row' }, 406);
    }
    return json(rows);
  };
}
