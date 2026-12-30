import { router } from 'expo-router';
import { ArrowUpRight, X } from 'lucide-react-native';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AnonymousAvatar } from '@/components/AnonymousAvatar';
import { AppText } from '@/components/AppText';
import { Avatar, avatarTone } from '@/components/Avatar';
import { Card } from '@/components/Card';
import { Character, Pool, type CharacterName } from '@/components/Character';
import { Chip } from '@/components/Chip';
import { Glow } from '@/components/Glow';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { SetupCheck } from '@/components/SetupCheck';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { GOALS, useAnswers, withoutAvoided, type Goal } from '@/lib/answers';
import { useAuth } from '@/lib/auth';
import { CAME_UP, MOODS, runToAskAbout, useCheckIn, type CameUp, type Mood } from '@/lib/checkIn';
import { useConfessionFeed, useConfessionOfTheDay, type PostCard } from '@/lib/posts';
import { getScenario, useScenarioProgress } from '@/lib/scenarios';
import { useQuestionReplies, useSpaces, useWeeklyQuestions, type WeeklyQuestion } from '@/lib/spaces';
import { suggest, type Suggestion } from '@/lib/suggest';
import { FEATURE_TONE, radii, spacing, tileGap } from '@/theme';

const copy = strings.home;

/** The four sections, each with its own character. */
const DOORS: Record<Goal, { href: '/scenarios' | '/confess' | '/spaces' | '/help'; art: CharacterName }> = {
  scenarios: { href: '/scenarios', art: 'think' },
  confess: { href: '/confess', art: 'face-2' },
  spaces: { href: '/spaces', art: 'peri' },
  help: { href: '/help', art: 'mint' },
};

/**
 * Home is about the person. Their own character asks what they need, they can
 * say how today feels, and one suggestion answers with its reason. If they
 * finished a scenario on an earlier day, it first asks whether that came up in
 * real life. Below: the other sections, then two quiet rows with what's new.
 */
export default function HomeScreen() {
  const theme = useTheme();
  const { profile } = useAuth();
  const progress = useScenarioProgress();
  const answers = useAnswers().data;
  const { checkIn, setMood, answer } = useCheckIn();
  const spaces = useSpaces();
  const questions = useWeeklyQuestions();
  const pinned = useConfessionOfTheDay();
  const supported = useConfessionFeed(null, 'supported');

  // The pinned question of a space you joined, else of the first space.
  const space = spaces.data?.find((item) => questions.data?.[item.id]);
  const question = space ? questions.data?.[space.id] : undefined;

  // The confession a moderator pinned for today; until one is pinned, the most supported one.
  const confession =
    withoutAvoided(pinned.data ? [pinned.data] : [], answers)?.[0] ??
    supported.data?.find((post) => post.status === 'published') ??
    null;

  const run = runToAskAbout(progress.data, checkIn);
  const practised = run ? getScenario(run.scenario_id) : undefined;
  const mood = checkIn?.mood ?? null;
  const suggestion = suggest({
    answers,
    progress: progress.data,
    mood,
    lookBack: checkIn?.lookBack ?? null,
    week: space && question ? { space, question } : null,
  });
  // Nothing about the person is drawn until it is known, so nothing swaps in front of them.
  const ready = checkIn && answers && !progress.isPending;

  return (
    <Screen contentContainerStyle={styles.content}>
      <Greeting name={profile?.username ?? ''} avatarId={profile?.avatar_id ?? 1} />

      {!ready ? null : run && practised ? (
        <>
          <LookBack title={practised.title} onAnswer={(value) => answer(run, value)} />
          <Doors features={GOALS} />
        </>
      ) : (
        <>
          <MoodPicker mood={mood} onPick={(value) => setMood(value === mood ? null : value)} />
          <Suggested suggestion={suggestion} />
          <Doors features={GOALS.filter((feature) => feature !== suggestion.feature)} />
        </>
      )}

      {answers?.hard ? (
        <Card style={styles.row}>
          <AppText variant="strip" color={theme.textSecondary}>
            {copy.lineTitle.toUpperCase()}
          </AppText>
          <AppText variant="title">{strings.join.hard.lines[answers.hard]}</AppText>
        </Card>
      ) : null}
      {question && suggestion.feature !== 'spaces' ? <WeekRow question={question} /> : null}
      {confession ? <ConfessionRow post={confession} /> : null}

      {__DEV__ ? <SetupCheck /> : null}
    </Screen>
  );
}

/** Their character in its own light, and the question with their name in it. */
function Greeting({ name, avatarId }: { name: string; avatarId: number }) {
  const { width } = useWindowDimensions();
  // Names run from 3 to 20 letters and never wrap, so long ones get smaller type.
  const space = width - spacing.lg * 2 - 132;
  const size = Math.max(16, Math.min(29, Math.floor(space / (0.6 * (name.length + 1)))));
  return (
    <View style={styles.greeting}>
      <Pool tone={avatarTone(avatarId)} size={230} style={styles.pool} />
      <Fade />
      <View style={styles.me}>
        <Avatar id={avatarId} size={152} />
      </View>
      <View accessible accessibilityRole="header" accessibilityLabel={`${copy.ask} ${name}?`} style={styles.askBox}>
        <AppText variant="display" style={styles.ask}>
          {copy.ask}
        </AppText>
        <AppText
          variant="display"
          numberOfLines={1}
          style={[styles.ask, { fontSize: size, lineHeight: Math.max(size + 3, 26) }]}>
          {name}?
        </AppText>
      </View>
    </View>
  );
}

/** The page is cut off under the top bar; this lets the light die away before that edge. */
function Fade() {
  const { background } = useTheme();
  return (
    <View style={styles.fade} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="home-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={background} stopOpacity={1} />
            <Stop offset="1" stopColor={background} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#home-fade)" />
      </Svg>
    </View>
  );
}

function MoodPicker({ mood, onPick }: { mood: Mood | null; onPick: (mood: Mood) => void }) {
  const theme = useTheme();
  return (
    <Card style={styles.panel}>
      <AppText variant="heading" style={styles.panelTitle}>
        {copy.checkIn.title}
      </AppText>
      <View style={styles.moods} accessibilityRole="radiogroup" accessibilityLabel={copy.checkIn.title}>
        {MOODS.map((option) => {
          const selected = mood === option;
          return (
            <PressableScale
              key={option}
              onPress={() => onPick(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={copy.checkIn.moods[option]}
              outerStyle={styles.flex}
              style={[styles.mood, { borderColor: selected ? theme.primary : 'transparent' }]}>
              <Character
                name={`mood-${option}`}
                size={selected ? 62 : 58}
                style={{ opacity: mood && !selected ? 0.45 : 1 }}
              />
              <AppText variant="label">{copy.checkIn.moods[option]}</AppText>
            </PressableScale>
          );
        })}
      </View>
    </Card>
  );
}

/** One idea, and why it is the one. */
function Suggested({ suggestion }: { suggestion: Suggestion }) {
  const theme = useTheme();
  const { feature, reason, title, button, art, href } = suggestion;
  return (
    <Glow
      tone={FEATURE_TONE[feature]}
      style={styles.hero}
      accessibilityLabel={`${reason}. ${title}. ${button}`}
      onPress={() => router.push(href)}>
      <Character name={art} size={166} style={styles.heroArt} />
      <AppText variant="label">{reason}</AppText>
      <AppText variant="display" numberOfLines={3} style={styles.heroTitle}>
        {title}
      </AppText>
      <View style={[styles.cta, { backgroundColor: theme.primary }]}>
        <AppText variant="bodyStrong" color={theme.onPrimary}>
          {button}
        </AppText>
      </View>
    </Glow>
  );
}

/** Did the thing they practised come up in real life? */
function LookBack({ title, onAnswer }: { title: string; onAnswer: (answer: CameUp | null) => void }) {
  return (
    <Glow tone="orange" style={styles.lookBack}>
      <View style={styles.lookBackHead}>
        <AppText accessibilityRole="header" style={styles.flex}>
          {copy.lookBack.before}
          <AppText variant="bodyStrong">{title}</AppText>
          {copy.lookBack.after}
        </AppText>
        <Pressable
          onPress={() => onAnswer(null)}
          accessibilityRole="button"
          accessibilityLabel={copy.lookBack.skip}
          hitSlop={12}>
          <X size={20} color="#FFFFFF" />
        </Pressable>
      </View>
      {CAME_UP.map((option) => (
        <PressableScale
          key={option}
          onPress={() => onAnswer(option)}
          accessibilityRole="button"
          style={styles.lookBackAnswer}>
          <AppText variant="bodyStrong">{copy.lookBack.answers[option]}</AppText>
        </PressableScale>
      ))}
    </Glow>
  );
}

/** Ways into the sections: a row of three, or two by two when all four show. */
function Doors({ features }: { features: Goal[] }) {
  const four = features.length === 4;
  return (
    <View style={styles.doors}>
      {features.map((feature) => (
        <View key={feature} style={four ? styles.doorHalf : styles.flex}>
          <Glow
            tone={FEATURE_TONE[feature]}
            style={styles.door}
            accessibilityLabel={`${copy.short[feature]}. ${copy.doors[feature]}`}
            onPress={() => router.navigate(DOORS[feature].href)}>
            <AppText variant="label" style={styles.doorTitle}>
              {copy.short[feature]}
            </AppText>
            <Character name={DOORS[feature].art} size={four ? 80 : 68} style={styles.doorArt} />
          </Glow>
        </View>
      ))}
    </View>
  );
}

/** This week's question from Spaces, as a quiet row. */
function WeekRow({ question }: { question: WeeklyQuestion }) {
  const theme = useTheme();
  const answers = useQuestionReplies(question.id).data?.filter((reply) => reply.status === 'approved').length ?? 0;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${copy.weekTitle}. ${question.question}. ${strings.spaces.answerThis}`}
      onPress={() => router.push({ pathname: '/question/[id]', params: { id: question.id } })}>
      <Card style={styles.row}>
        <View style={styles.rowHead}>
          <Character name="peri" size={30} />
          <AppText variant="strip" color={theme.textSecondary} style={styles.flex}>
            {copy.weekTitle.toUpperCase()}
          </AppText>
          <ArrowUpRight size={16} color={theme.textSecondary} />
        </View>
        <AppText variant="bodyStrong">{question.question}</AppText>
        <AppText variant="caption" color={theme.textSecondary}>
          {strings.spaces.answers(answers)}
        </AppText>
      </Card>
    </PressableScale>
  );
}

/** The confession of the day, as a quiet row. Tapping opens the full post. */
function ConfessionRow({ post }: { post: PostCard }) {
  const theme = useTheme();
  // A post with trigger warnings never shows its words here: only what it mentions.
  const gated = post.trigger_warnings.length > 0 && !post.is_mine;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${copy.confessionTitle}. ${strings.post.openPost}`}
      onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}>
      <Card style={styles.row}>
        <View style={styles.rowHead}>
          <AnonymousAvatar size={26} tone={FEATURE_TONE.confess} />
          <AppText variant="strip" color={theme.textSecondary} style={styles.flex}>
            {copy.confessionTitle.toUpperCase()}
          </AppText>
          <ArrowUpRight size={16} color={theme.textSecondary} />
        </View>
        {gated ? (
          <View style={styles.warnings}>
            <AppText variant="label" color={theme.textSecondary}>
              {strings.post.warningTitle}
            </AppText>
            {post.trigger_warnings.map((warning) => (
              <Chip key={warning} tone="warning" label={strings.triggerWarnings[warning]} />
            ))}
          </View>
        ) : (
          <AppText color="#F2F2F6" numberOfLines={4}>
            {post.body}
          </AppText>
        )}
        <AppText variant="caption" color={theme.textSecondary}>
          {copy.confessionMeta(post.reaction_total, post.reply_count)}
        </AppText>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  greeting: {
    minHeight: 124,
    justifyContent: 'center',
  },
  pool: {
    position: 'absolute',
    right: -56,
    top: -42,
    opacity: 0.8,
  },
  fade: {
    position: 'absolute',
    right: -spacing.lg,
    top: -spacing.sm,
    width: 220,
    height: 34,
  },
  me: {
    position: 'absolute',
    right: -26,
    top: -8,
  },
  askBox: {
    marginRight: 120,
  },
  ask: {
    fontSize: 29,
    lineHeight: 31,
    letterSpacing: -1.3,
  },
  panel: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  panelTitle: {
    paddingHorizontal: spacing.xs + 2,
    paddingTop: spacing.xs,
  },
  moods: {
    flexDirection: 'row',
  },
  mood: {
    height: 98,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 7,
    gap: 3,
  },
  hero: {
    minHeight: 198,
    padding: spacing.lg - 1,
    alignItems: 'flex-start',
  },
  heroArt: {
    position: 'absolute',
    right: -28,
    bottom: -30,
  },
  heroTitle: {
    fontSize: 25,
    lineHeight: 28,
    letterSpacing: -1.1,
    maxWidth: 220,
  },
  cta: {
    height: 42,
    paddingHorizontal: spacing.lg - 1,
    borderRadius: radii.pill,
    justifyContent: 'center',
    marginTop: 'auto',
  },
  lookBack: {
    padding: spacing.lg - 1,
    gap: spacing.sm,
  },
  lookBackHead: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  lookBackAnswer: {
    minHeight: 48,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  doors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tileGap,
  },
  doorHalf: {
    flexGrow: 1,
    flexBasis: '45%',
  },
  door: {
    minHeight: 108,
    padding: spacing.md + 1,
  },
  doorTitle: {
    fontSize: 15,
  },
  doorArt: {
    position: 'absolute',
    right: -10,
    bottom: -10,
  },
  row: {
    gap: spacing.md,
    padding: spacing.lg,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  warnings: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
});
