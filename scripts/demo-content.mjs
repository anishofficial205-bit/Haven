// Packs the starter content (supabase/migrations + samples) into content/demo.json for
// the prototype's built-in backend. Run `npm run demo:content` after changing that SQL.
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';

const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema extensions;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb, encrypted_password text, updated_at timestamptz);
  create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users (id) on delete cascade);
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;`);
const here = new URL('..', import.meta.url);
for (const file of fs.readdirSync(new URL('supabase/migrations', here)).sort()) {
  await db.exec(fs.readFileSync(new URL(`supabase/migrations/${file}`, here), 'utf8'));
}
await db.exec(fs.readFileSync(new URL('supabase/samples/sample_confessions.sql', here), 'utf8'));
const rows = async (sql) => (await db.query(sql)).rows;

// Ids depend on order only, so links keep working when this is run again.
const id = (kind, n) => `${kind}0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const spaces = (await rows('select id, slug, name, description, rules, sort_order from spaces order by sort_order'));
const spaceIds = new Map(spaces.map((space, i) => [space.id, id('a', i + 1)]));
const hours = `round(extract(epoch from now() - %.created_at) / 3600.0, 2)::float as hours_ago`;
const posts = await rows(`select p.id, kind, space_id, post_type, body, tags, trigger_warnings, ${hours.replace('%', 'p')} from posts p order by kind, p.created_at desc, body`);
const postIds = new Map(posts.map((post, i) => [post.id, id('b', i + 1)]));
const replies = await rows(`select r.post_id, kind, body, ${hours.replace('%', 'r')} from replies r order by r.created_at, body`);
const questions = await rows('select w.space_id, w.question from weekly_questions w join spaces s on s.id = w.space_id order by s.sort_order');
const professionals = await rows('select type, name, bio, qualifications, languages, focus_areas, availability_note, placeholder from professionals order by type, name');
const terms = await rows('select pattern, category, reason, is_word from moderation_terms order by reason, pattern');

const out = {
  spaces: spaces.map((space) => ({ ...space, id: spaceIds.get(space.id) })),
  posts: posts.map((post) => ({ ...post, id: postIds.get(post.id), space_id: spaceIds.get(post.space_id) ?? null })),
  replies: replies.map((reply, i) => ({ id: id('c', i + 1), ...reply, post_id: postIds.get(reply.post_id) })),
  questions: questions.map((item, i) => ({ id: id('d', i + 1), question: item.question, space_id: spaceIds.get(item.space_id) })),
  professionals: professionals.map((person, i) => ({ id: id('e', i + 1), ...person })),
  terms,
  helpReplies: JSON.parse(fs.readFileSync(new URL('content/help-replies.json', here), 'utf8')),
};
fs.writeFileSync(new URL('content/demo.json', here), JSON.stringify(out, null, 1) + '\n');
console.log(Object.entries(out).map(([key, list]) => `${list.length ?? 'all'} ${key}`).join(', '));
process.exit(0);
