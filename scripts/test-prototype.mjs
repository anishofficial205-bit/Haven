// Checks the prototype's built-in backend with the real client library. Run with: npm run test:prototype
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const temp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'prototype-')), 'backend.mts');
const source = fs.readFileSync(path.join(root, 'src/lib/demo/backend.ts'), 'utf8');
fs.writeFileSync(temp, source.replace(/import content from .*\n/, `const content: any = ${fs.readFileSync(path.join(root, 'content/demo.json'), 'utf8')};\n`));
const { createDemoFetch } = await import(temp);

let failed = 0;
const ok = (name, good, extra = '') => { if (!good) failed++; console.log(`${good ? '  ok  ' : '  FAIL'} ${name}`, good ? '' : extra); };
const disk = new Map();
const store = { getItem: (key) => disk.get(key) ?? null, setItem: (key, value) => void disk.set(key, value), removeItem: (key) => void disk.delete(key) };
globalThis.fetch = () => { throw new Error('the prototype tried to use the internet'); };
const open = () => createClient('http://prototype.local', 'prototype', { global: { fetch: createDemoFetch(store) }, auth: { storage: store, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false } });
const must = async (request) => { const { data, error } = await request; if (error) throw new Error(JSON.stringify(error)); return data; };
const rpc = (name, args) => must(db.rpc(name, args));
let db = open();

ok('username checks', (await rpc('username_available', { p_username: 'mira_01' })) === 'ok' && (await rpc('username_available', { p_username: 'the_admin' })) === 'blocked');
await must(db.auth.signUp({ email: 'mira_01@users.invalid', password: 'secret-Pass-1', options: { data: { username: 'Mira_01', avatar_id: 4, age_band: '16_17' } } }));
const uid = (await db.auth.getSession()).data.session.user.id;
ok('recovery code', /^[A-Z2-9]{12}$/.test(await rpc('create_recovery_code')));
let me = await must(db.from('profiles').select('*').eq('id', uid).maybeSingle());
ok('new account sees the consent screen', me.username === 'Mira_01' && me.consent_version === null);
await must(db.from('profiles').update({ consent_version: '1' }).eq('id', uid));
ok('password is never stored', ![...disk.values()].some((value) => value.includes('secret-Pass-1')));

const feed = await rpc('feed_confessions', { p_tag: null, p_sort: 'recent', p_limit: 50 });
ok('12 confessions, newest first', feed.length === 12 && feed[0].created_at > feed[11].created_at);
ok('no authorship details', feed.every((post) => !('author_id' in post) && !('mine' in post)));
ok('tag filter and advice sort', (await rpc('feed_confessions', { p_tag: 'family', p_sort: 'recent' })).every((post) => post.tags.includes('family')) && (await rpc('feed_confessions', { p_sort: 'advice' })).length > 0);

const post = await must(db.from('posts').insert({ kind: 'confession', body: 'Mine', tags: ['other'], trigger_warnings: [] }).select('id, status, moderation_reason').single());
ok('confession goes live', post.status === 'published' && (await rpc('my_posts')).length === 1);
const heavy = await must(db.from('posts').insert({ kind: 'confession', body: 'I want to die', tags: [] }).select('*').single());
ok('worrying words are held, with helplines', heavy.status === 'pending' && heavy.moderation_reason === 'self_harm');
const phone = await must(db.from('posts').insert({ kind: 'confession', body: 'call 98765 43210', tags: [] }).select('*').single());
ok('personal details are held', phone.moderation_reason === 'personal_info');

await must(db.from('reactions').insert({ target_type: 'post', target_id: feed[0].id, emoji: 'hug' }));
await must(db.from('reactions').update({ emoji: 'love' }).eq('target_type', 'post').eq('target_id', feed[0].id));
let seen = (await rpc('post_detail', { p_post_id: feed[0].id }))[0];
ok('reaction added and changed', seen.my_reaction === 'love' && seen.reaction_total === feed[0].reaction_total + 1);
await must(db.from('reactions').delete().eq('target_type', 'post').eq('target_id', feed[0].id));
ok('reaction taken back', (await rpc('post_detail', { p_post_id: feed[0].id }))[0].my_reaction === null);

await must(db.from('replies').insert({ post_id: feed[0].id, kind: 'advice', body: 'Try this' }).select('moderation_reason').single());
let mine = (await rpc('list_replies', { p_post_id: feed[0].id })).find((reply) => reply.is_mine);
ok('reply waits for review', mine.status === 'pending');
const later = Date.now() + 20_000, realNow = Date.now;
Date.now = () => later;
mine = (await rpc('list_replies', { p_post_id: feed[0].id })).find((reply) => reply.is_mine);
Date.now = realNow;
ok('reply approved shortly after', mine.status === 'approved');

const spaces = await must(db.from('spaces').select('*').order('sort_order'));
await must(db.from('space_members').insert({ space_id: spaces[2].id }));
ok('join and leave', (await must(db.from('space_members').select('space_id'))).length === 1 && !(await db.from('space_members').delete().eq('space_id', spaces[2].id)).error && (await must(db.from('space_members').select('space_id'))).length === 0);
ok('space feed', (await rpc('feed_space', { p_space_id: spaces[0].id, p_sort: 'recent' })).length === 3);
const today = new Date().toISOString().slice(0, 10);
const questions = await must(db.from('weekly_questions').select('*').lte('week_start', today).order('week_start', { ascending: false }));
await must(db.from('replies').insert({ question_id: questions[0].id, kind: 'solidarity', body: 'My answer' }).select('*').single());
ok('weekly question and answer', questions.length === 6 && (await rpc('list_replies', { p_question_id: questions[0].id })).length === 1);

const people = await must(db.from('professionals').select('*').eq('type', 'therapist').order('name'));
await must(db.from('help_requests').insert({ professional_id: people[0].id, type: 'therapist', topic: 'Family', message: 'Hi', language: 'English', time_window: 'Any time' }));
const request = (await must(db.from('help_requests').select('*, professionals(name)').eq('user_id', uid).order('created_at', { ascending: false })))[0];
await must(db.from('help_messages').insert({ request_id: request.id, body: 'More' }));
ok('help request and message', people.length === 2 && request.paused === false && request.shared.length === 0 && request.professionals.name === people[0].name && (await must(db.from('help_messages').select('*').eq('request_id', request.id)))[0].sender === 'user');

const thread = () => must(db.from('help_messages').select('*').eq('request_id', request.id).order('created_at'));
const after = async (ms, run) => { const at = Date.now() + ms; Date.now = () => at; try { return await run(); } finally { Date.now = realNow; } };
await rpc('set_help_paused', { p_request_id: request.id, p_paused: true });
ok('a paused chat stays quiet', (await after(60_000, thread)).length === 1);
await rpc('set_help_paused', { p_request_id: request.id, p_paused: false });
ok('no reply straight away', (await thread()).length === 1);
const answered = await after(10_000, thread);
ok('a sample reply arrives', answered.length === 3 && answered[2].sender === 'staff' && (await after(90_000, thread)).length === 3);
ok('status follows', (await must(db.from('help_requests').select('status').eq('id', request.id).single())).status === 'accepted');
await must(db.from('help_requests').delete().eq('id', request.id));
ok('deleting a chat takes its messages too', (await thread()).length === 0 && (await must(db.from('help_requests').select('id'))).length === 0);

const none = await must(db.from('scenario_progress').update({ current_node: 'n2' }).eq('scenario_id', 'x').select('scenario_id'));
await must(db.from('scenario_progress').insert({ scenario_id: 'x', current_node: 'n2', path: ['a'], completed_at: null }));
ok('scenario progress', none.length === 0 && (await must(db.from('scenario_progress').select('*').order('updated_at', { ascending: false })))[0].path[0] === 'a');
await must(db.from('saves').insert({ post_id: feed[1].id }));
ok('saved posts', (await rpc('saved_posts')).length === 1);
await must(db.from('reports').insert({ target_type: 'post', target_id: feed[1].id, reason: 'spam' }));
ok('reports', (await must(db.from('reports').select('*').order('created_at', { ascending: false }))).length === 1);

db = open();
ok('still signed in after a reload', (await db.auth.getSession()).data.session?.user.id === uid && (await rpc('my_posts')).length === 3);
await db.auth.signOut();
await must(db.auth.signInWithPassword({ email: 'mira_01@users.invalid', password: 'anything' }));
ok('signing back in keeps your things', (await rpc('my_posts')).length === 3);
await must(db.auth.signInWithPassword({ email: 'guest@users.invalid', password: 'anything' }));
me = await must(db.from('profiles').select('*').eq('id', uid).maybeSingle());
ok('any other name gets a ready-made account', me.username === 'guest' && me.consent_version === '1' && (await must(db.from('space_members').select('space_id'))).length === 2);
await rpc('delete_my_account');
ok('delete account', (await must(db.from('profiles').select('*').eq('id', uid).maybeSingle())) === null);
fs.rmSync(path.dirname(temp), { recursive: true });
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
