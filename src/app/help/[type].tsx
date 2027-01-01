import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { Check, Clock, MessageCircle, Sparkles, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { ChoiceRow, HelpInput, Monogram, Panel, ShareSwitch, UrgentSheet } from '@/components/HelpParts';
import { StepScreen } from '@/components/StepScreen';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { useAnswers } from '@/lib/answers';
import { useAuth } from '@/lib/auth';
import {
  HELP_MESSAGE_MAX,
  PROFESSIONAL_TYPES,
  useCreateRequest,
  useProfessionals,
  useRequest,
  type ProfessionalType,
} from '@/lib/help';
import { bestFirst, TOPICS, whoFits, type TopicId } from '@/lib/helpTopics';
import { goBack } from '@/lib/nav';
import { useBlockScreenshots } from '@/lib/privacy';
import { getScenario, useScenarioProgress } from '@/lib/scenarios';
import { soundsUrgent } from '@/lib/urgent';
import { FEATURE_TONE, shades, spacing } from '@/theme';

const copy = strings.help;
const TONE = FEATURE_TONE.help;
const M = shades[TONE];
type Extra = 'age' | 'topic' | 'scenario';

/**
 * Asking for help, in four steps: what's going on, who can help, what to
 * share, sent. `from` is an earlier request to carry over to someone else.
 */
export default function AskForHelpScreen() {
  useBlockScreenshots();
  const params = useLocalSearchParams<{ type: ProfessionalType; from?: string }>();
  const earlier = useRequest(params.from).data;
  if (params.from && !earlier) return null;
  return <Journey key={params.from ?? 'new'} door={params.type} earlier={earlier ?? null} />;
}

function Journey({ door: asked, earlier }: { door: ProfessionalType; earlier: NonNullable<ReturnType<typeof useRequest>['data']> | null }) {
  const theme = useTheme();
  const pathname = usePathname();
  const { profile } = useAuth();
  const answers = useAnswers().data;
  const progress = useScenarioProgress().data;
  const create = useCreateRequest();

  const door = PROFESSIONAL_TYPES.includes(asked) ? asked : 'therapist';
  const [step, setStep] = useState(earlier ? 2 : 1);
  const [topicId, setTopicId] = useState<TopicId | null>(null);
  const [stay, setStay] = useState(false);
  const [turned, setTurned] = useState(0);
  const [message, setMessage] = useState(earlier?.message ?? '');
  const [on, setOn] = useState<Extra[]>([]);
  const [pickedLanguage, setLanguage] = useState<string | null>(null);
  const [urgent, setUrgent] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);

  const topic = TOPICS[door].find((item) => item.id === topicId);
  const under18 = profile?.age_band === '16_17';
  const fits = whoFits(door, topic, profile?.age_band);
  const type = stay ? door : fits;
  const moved = fits !== door;
  const ageMoved = moved && door === 'intimacy_coach' && !topic?.best;

  const people = useProfessionals(type);
  const list = bestFirst(people.data ?? [], topic?.focus ?? [], answers?.language).filter(
    (person) => !earlier || person.name !== earlier.professionals?.name || (people.data?.length ?? 0) < 2,
  );
  const person = list[turned % Math.max(list.length, 1)];
  const language = [pickedLanguage, answers?.language].find((item) => item && person?.languages.includes(item)) ?? person?.languages[0] ?? '';

  const last = Object.values(progress ?? {})
    .filter((run) => run.completed_at)
    .sort((a, b) => b.completed_at!.localeCompare(a.completed_at!))[0];
  const scenario = last && getScenario(last.scenario_id);
  const topicLabel = topicId ? copy.ask.topics[topicId] : null;
  const extras: { id: Extra; label: string; value: string }[] = [
    ...(profile?.age_band && profile.age_band in strings.age.bands
      ? [{ id: 'age' as const, label: copy.share.age, value: copy.share.aged(strings.age.bands[profile.age_band as keyof typeof strings.age.bands]) }]
      : []),
    ...(topicLabel ? [{ id: 'topic' as const, label: copy.share.topic, value: topicLabel }] : []),
    ...(scenario ? [{ id: 'scenario' as const, label: copy.share.scenario, value: copy.share.played(scenario.title) }] : []),
  ];
  const shared = extras.filter((item) => on.includes(item.id)).map((item) => item.value);

  const back = () => {
    if (step === 1 || (earlier && step === 2)) goBack(pathname);
    else setStep(step - 1);
  };
  const send = () => {
    setUrgent(false);
    create.mutate(
      {
        professional: person!,
        topic: on.includes('topic') && topicLabel ? topicLabel : copy.share.hiddenTopic,
        message,
        language,
        timeWindow: answers?.time ?? copy.form.timeOptions[3],
        shared,
      },
      {
        onSuccess: (id) => {
          setSentId(id);
          setStep(4);
        },
      },
    );
  };

  if (step === 1) {
    return (
      <StepScreen
        shield
        tone={TONE}
        art="think"
        order={1}
        title={copy.ask.title}
        onBack={back}
        footer={
          <>
            {topic ? (
              <AppText variant="label" color={M[2]} style={styles.center} accessibilityLiveRegion="polite">
                {ageMoved ? copy.ask.under18 : moved ? copy.ask.better(copy.short[fits]) : copy.ask.fits(copy.short[door])}
              </AppText>
            ) : null}
            {moved && topic ? (
              <>
                <Button label={strings.join.next} onPress={() => setStep(2)} />
                {ageMoved ? null : (
                  <Button
                    variant="text"
                    label={copy.ask.stay(copy.short[door])}
                    onPress={() => {
                      setStay(true);
                      setStep(2);
                    }}
                  />
                )}
              </>
            ) : (
              <Button label={strings.join.next} disabled={!topic} onPress={() => setStep(2)} />
            )}
          </>
        }>
        <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={copy.ask.title}>
          {TOPICS[door].map((item) => (
            <ChoiceRow
              key={item.id}
              label={copy.ask.topics[item.id]}
              selected={item.id === topicId}
              onPress={() => {
                setTopicId(item.id);
                setStay(false);
                setTurned(0);
                setOn([]);
              }}
            />
          ))}
        </View>
      </StepScreen>
    );
  }

  if (step === 2) {
    const focus = person?.focus_areas.find((area) => topic?.focus.includes(area)) ?? person?.focus_areas[0];
    const fact = (Icon: LucideIcon, text: string) => (
      <View style={styles.fact}>
        <Icon size={18} color={M[3]} />
        <AppText variant="label" style={styles.flex}>
          {text}
        </AppText>
      </View>
    );
    return (
      <StepScreen
        shield
        tone={TONE}
        art="mint"
        order={2}
        title={copy.meet.title}
        onBack={back}
        footer={<Button label={copy.meet.next} disabled={!person} onPress={() => setStep(3)} />}>
        {people.isPending ? <ActivityIndicator color={theme.primary} /> : null}
        {people.isError ? <AppText color={theme.danger}>{strings.common.genericError}</AppText> : null}
        {people.data && !person ? <AppText color={theme.textSecondary}>{copy.noProfessionals}</AppText> : null}
        {person ? (
          <>
            <Panel>
              <View style={styles.who}>
                <Monogram name={person.name} />
                <View style={styles.flex}>
                  <AppText variant="heading">{person.name}</AppText>
                  <AppText variant="label" color={theme.textSecondary}>
                    {copy.types[person.type].name}
                    {person.placeholder ? ` · ${copy.meet.sample}` : ''}
                  </AppText>
                </View>
              </View>
              {focus ? fact(Sparkles, copy.meet.helpsWith(focus === 'LGBTQ+' ? focus : focus.toLowerCase())) : null}
              {fact(MessageCircle, person.languages.join(', '))}
              {fact(Clock, person.availability_note)}
            </Panel>
            {list.length > 1 ? (
              <Button variant="text" label={copy.meet.other} onPress={() => setTurned(turned + 1)} />
            ) : null}
            <AppText variant="label" color={theme.textSecondary} style={styles.center}>
              {copy.free}
            </AppText>
          </>
        ) : null}
      </StepScreen>
    );
  }

  if (step === 3) {
    return (
      <StepScreen
        shield
        tone={TONE}
        art="shy"
        order={3}
        title={copy.share.title}
        onBack={back}
        footer={
          <>
            <View accessibilityLiveRegion="polite">
              <AppText variant="label" color={M[2]}>
                {copy.share.seeTitle}
              </AppText>
              <AppText variant="label" color={theme.textSecondary}>
                {[profile?.username, copy.share.yourMessage, copy.share.replyInShort(language), ...shared].join(', ')}
              </AppText>
            </View>
            {create.isError ? <AppText color={theme.danger}>{strings.common.genericError}</AppText> : null}
            <Button
              label={copy.share.send}
              disabled={!message.trim() || !person}
              loading={create.isPending}
              onPress={() => (soundsUrgent(message) ? setUrgent(true) : send())}
            />
          </>
        }>
        <HelpInput
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={HELP_MESSAGE_MAX}
          placeholder={copy.share.placeholder}
          accessibilityLabel={copy.share.message}
          style={styles.message}
        />
        {extras.length > 0 ? (
          <View style={styles.list}>
            <AppText variant="label" color={theme.textSecondary}>
              {copy.share.extras}
            </AppText>
            {extras.map((item) => (
              <ShareSwitch
                key={item.id}
                label={item.label}
                on={on.includes(item.id)}
                onPress={() => setOn(on.includes(item.id) ? on.filter((id) => id !== item.id) : [...on, item.id])}
              />
            ))}
          </View>
        ) : null}
        <View style={styles.list}>
          <AppText variant="label" color={theme.textSecondary}>
            {copy.share.replyIn}
          </AppText>
          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={copy.share.replyIn}>
            {person?.languages.map((item) => (
              <Chip key={item} role="radio" shades={M} label={item} selected={item === language} onPress={() => setLanguage(item)} />
            ))}
          </View>
        </View>
        <UrgentSheet visible={urgent} under18={under18} onClose={() => setUrgent(false)} onSend={send} />
      </StepScreen>
    );
  }

  const stage = (title: string, body: string, state: 'done' | 'now' | 'next') => (
    <View style={styles.stage}>
      <View style={[styles.mark, state !== 'next' && { borderColor: M[2] }, state === 'done' && { backgroundColor: M[3] }]}>
        {state === 'done' ? <Check size={13} color={M[8]} strokeWidth={3.4} /> : null}
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="label" color={theme.textSecondary}>
          {body}
        </AppText>
      </View>
    </View>
  );
  return (
    <StepScreen
      shield
      tone={TONE}
      art="peri"
      order={4}
      title={copy.sent.title}
      footer={
        <Button
          label={copy.sent.open}
          onPress={() => router.replace({ pathname: '/help/requests/[id]', params: { id: sentId! } })}
        />
      }>
      <Panel>
        {stage(copy.sent.done, copy.sent.now, 'done')}
        {stage(copy.sent.reads(person?.name ?? ''), person?.availability_note ?? '', 'now')}
        {stage(copy.sent.reply, copy.sent.waits, 'next')}
      </Panel>
      <AppText variant="label" color={M[2]} style={styles.center}>
        {copy.sent.close}
      </AppText>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  list: {
    gap: spacing.md - 2,
  },
  center: {
    textAlign: 'center',
  },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md + 2,
    marginBottom: spacing.xs,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  message: {
    minHeight: 112,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  stage: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  mark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: M[6],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
