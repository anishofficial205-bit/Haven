# Consent App (working title)

Anonymous, mobile-first space where Indian youth aged 16–22 practise consent.
Full spec: `docs/SPEC.md`. Read it before changing anything. Expo-specific rules: `AGENTS.md`.

## Stack

- Expo SDK 57 (React Native 0.86) + TypeScript, Expo Router. Routes live in `src/app/`.
- Styling: `StyleSheet` + tokens in `src/theme.ts`, read through `useTheme()`.
- Look: "Glow Blocks" (chosen by the designer, Oct 2026; replaces the spec's purple gradients).
  Dark only. Black dotted page (`Dots`); `Glow` blocks lit from inside for special things; plain dark
  `Card` panels for anything read at length; `Button`/`Chip` pills; dot-matrix numbers
  (`variant="numeral"`); electric yellow (`theme.primary`) means selected or the main action only.
  One colour per area via `FEATURE_TONE` in `src/theme.ts`: scenarios lilac, confess pink, spaces
  periwinkle, help mint, profile orange. Home uses all five. Use the area's tone for any new Glow.
  Inside an area, build panels, rims, chips and text out of that colour's nine `shades` (src/theme.ts);
  Scenarios is the first screen done this way (picture hero + picture pills, `ScenarioArt`).
  Tabs share one top bar (`AppHeader`): the tab's name in a chip with its area's colour dot, then the
  person's initial (opens Profile, in Profile orange) and the panic shield as matching round buttons.
  Home is about the person: their character and name in the question, a "How's today?" check-in, one suggestion
  with its reason (`src/lib/suggest.ts`), and a question about a scenario finished on an earlier day
  (`src/lib/checkIn.ts`). `?tomorrow` on the web link jumps a day ahead to show it. Confess is a notepad whose
  pages turn over the top (`Notepad`); never sideways swipes, the designer finds them too much like dating apps.
  Approved mockups: https://claude.ai/artifact/MmkAevChtn62VdSL1h4pxq and
  https://claude.ai/artifact/5PxDfxQRBMPEr4FfrNSdt4 (variation 1).
- Backend: none by default. The prototype answers its own requests on the device (`src/lib/demo/backend.ts`,
  content in `content/demo.json`), so it can't go down at a demo. Data stays in that browser; passwords are
  never checked or stored; replies approve themselves after 15 seconds.
  `EXPO_PUBLIC_USE_SUPABASE=true` in `.env` switches to the real Supabase (Postgres, Auth, RLS;
  SQL in `supabase/migrations/`). Both answer the same requests, so screens never need to know which is on.
- Data: TanStack Query + `src/lib/supabase.ts`.
- Icons: `lucide-react-native`. Fonts: Poppins (text), Doto (dot-matrix numbers).

## Commands

```bash
npx expo start          # run; scan the QR code with Expo Go
npx tsc --noEmit        # typecheck
npx expo lint           # lint
npm run test:prototype  # checks the built-in backend
npm run demo:content    # rebuild content/demo.json after changing seed SQL
npm run test:db         # database security tests (in-memory Postgres, no Supabase needed)
npx expo install <pkg>  # add a package (never plain npm install)
# Live: https://haven-consent-app.vercel.app (Vercel rebuilds it on every push to main)
npm run deploy:web      # older copy at https://anish205-consent-app.expo.app, only updated by hand
```

Expo imports that changed in SDK 57: `Tabs` from `expo-router/js-tabs`, `Stack` from `expo-router/stack`.

## Principles (every decision passes all four)

1. Anonymous and safe first. When anonymity and convenience conflict, choose anonymity.
2. Peer-level, not instructional. A friend who knows things, never a teacher.
3. Culturally grounded. Indian family, college and workplace contexts.
4. Consequence-driven, not rule-driven. Show what happens, then explain why.

## Working rules

- Build in the phases in spec section 9, one at a time. Stop after each for phone testing. Commit per phase.
- Build nothing outside spec section 3 "in scope". If something seems missing, ask.
- The designer is not an engineer: plain steps, exact commands, say what they should see.
- All user-facing text goes in `src/i18n/en.ts`. No copy in components.
- Content (scenarios, spaces, helplines, professionals) is seed data in `content/` or the database.
- Never ask for real email, phone, name or photo. No analytics SDKs. No secrets in git.

## Database rules

- The app can never read another user's `author_id` or username next to their content.
  `posts`, `replies`, `reactions` are owner-read only; everyone else reads through the
  functions in `0003_feeds.sql`, which return `is_mine` and nothing else about authorship.
- Clients write only the columns granted in `0002_security.sql`. Status, role, highlighted,
  featured_on and author_id are set by triggers. New tables need RLS, policies and explicit grants.
- Blocking goes through `block_author(target_type, target_id)`; the app never handles a user id
  other than its own.
- On your own post there is no reply box. Instead the author can answer each approved reply
  (`replies.parent_id`, kind `response`, `0007_reply_threads.sql`); the insert trigger enforces that only
  the post's author can, one level deep. `list_replies` adds `by_author` so others see "Posted this".
- After changing any SQL, run `npm run test:db` and add a test for the new rule.

## Routing

`src/lib/auth.tsx` computes a `stage` (onboarding, consent, app) and `src/app/_layout.tsx`
guards each screen group with `Stack.Protected`. Add new signed-in screens inside the `app` guard.
Signed-in screens outside the tabs use `ScreenHeader`, which carries the panic shield.
`src/lib/panic.tsx` wraps everything: after a quick exit only the calculator is rendered.
Call `useBlockScreenshots()` (src/lib/privacy.ts) on confession detail and help request screens.

## Web version

The live link opens as a phone mockup on computers: `src/app/+html.tsx` sends wide screens to
`public/phone.html`, which runs the real app in a frame. Phones get the app full screen.
`PhoneMockup.web.tsx` adds the status-bar insets and mouse drag-to-scroll inside the frame.

After one visit the site also works offline (`scripts/offline.mjs` writes `sw.js` on each web build).
Adding `?reset` to the link clears this browser's data, for the next person at a demo.

## Joining

Signing up and in use `StepScreen`: a glow header holding the question with a character leaning in, answers
below on the black dots. Moving on slides the header away like a card. Two or more short answers with pictures
use `TileAnswer` and a header without a character; longer lists use `RowAnswer` or `TagAnswer`. The 3D
characters are pictures in `assets/characters`, drawn by `Character`; `Avatar` uses face-1 to face-12. The account half is
`(onboarding)/join.tsx`; the personal half is `consent.tsx` + `PersonalSteps`. Answers are kept on the phone
only (`src/lib/answers.ts`, which lists what each one changes) and edited from Profile. No question may be
added that changes nothing. The recovery code is no longer part of joining; it is optional in Settings.

## Posts

Confess (`src/app/(tabs)/confess.tsx`) has two modes: Read, a deck of other people's confessions swiped
one card at a time (left = next, right = back), and My confessions, your own posts with the newest reply.
Topic and sort filters sit behind the filter button. Built from the pink `shades`.

`src/lib/posts.ts` holds every query and mutation for posts, replies, reactions, reports, blocks
and saves. `PostCard`, `ReplyCard`, `ReactionBar` and `PostMenu` are shared by confessions and
(phase 7) spaces. Posts with trigger warnings render placeholder lines, never the real text, until
"Show anyway" is tapped.

## Where things live

- `src/lib/mod.ts` + `src/app/mod/` moderator tools (all gated again in SQL by `is_moderator()`)
- `src/lib/scenarios.ts` loads every `content/scenarios/*.json` via `require.context`
- `src/lib/spaces.ts`, `src/lib/help.ts`, `src/lib/safety.ts` data for spaces, help requests, blocks/reports
- `src/lib/settings.tsx` theme, text size and high contrast (stored on the device only)
- Password reset and account deletion are SQL functions (`0005`, `0006`), not Edge Functions

## Progress

- [x] Phase 1 Foundation
- [x] Phase 2 Onboarding and account (password reset is a database function, not an Edge Function)
- [x] Phase 3 Safety layer (screenshot blocking and app-switcher hiding are untested: need a real phone)
- [x] Phase 4 Confessions (seeing another person's post, report, block and auto-hide need a second account to test)
- [x] Phase 5 Moderation
- [x] Phase 6 Scenarios
- [x] Phase 7 Spaces
- [x] Phase 8 Professional help
- [x] Phase 9 Profile and settings
- [x] Phase 10 Polish and test prep (eas.json added; no EAS build has been run)

Not yet verified on a real phone, or with two accounts and a moderator. See README.
