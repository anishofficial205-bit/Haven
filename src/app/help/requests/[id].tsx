import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUp, ChevronRight, Pause, Play, Repeat2, SlidersHorizontal, Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { ActionRow, HelpInput, Monogram, UrgentSheet } from '@/components/HelpParts';
import { PressableScale } from '@/components/PressableScale';
import { RoundButton } from '@/components/RoundButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StepScreen } from '@/components/StepScreen';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { useAuth } from '@/lib/auth';
import {
  HELP_MESSAGE_MAX,
  REQUEST_STATUSES,
  sampleIsOver,
  useDeleteRequest,
  useHelpMessages,
  usePauseRequest,
  useRequest,
  useSendHelpMessage,
  useSetRequestStatus,
} from '@/lib/help';
import { TYPE_ICONS } from '@/lib/icons';
import { useHelpInbox } from '@/lib/mod';
import { useBlockScreenshots } from '@/lib/privacy';
import { isPrototype } from '@/lib/supabase';
import { timeAgo } from '@/lib/time';
import { soundsUrgent } from '@/lib/urgent';
import { FEATURE_TONE, minTapSize, radii, shades, spacing } from '@/theme';

const copy = strings.help;
const M = shades[FEATURE_TONE.help];

/**
 * One chat with a professional. The person who started it can pause, switch or
 * delete it at any time. A moderator answering on the professional's behalf
 * sees the same thread plus the status. Neither side sees a real identity.
 */
export default function HelpChatScreen() {
  useBlockScreenshots();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const query = useRequest(id);
  const request = query.data;
  const messages = useHelpMessages(id).data;
  const send = useSendHelpMessage(id);
  const setStatus = useSetRequestStatus(id);
  const pause = usePauseRequest(id);
  const remove = useDeleteRequest(id);
  const [body, setBody] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [inCharge, setInCharge] = useState(false);
  const [sure, setSure] = useState(false);

  const isOwner = request?.user_id === profile?.id;
  const isStaff = !isOwner && profile?.role === 'moderator';
  const mySide = isOwner ? 'user' : 'staff';
  // Staff see the anonymous username the request came from, and nothing more.
  const fromUsername = useHelpInbox(isStaff).data?.find((item) => item.id === id)?.username;

  if (!request) {
    return (
      <View style={styles.page}>
        <ScreenHeader title={copy.chat.title} />
        {query.isPending ? null : (
          <AppText color={theme.textSecondary} style={styles.quiet}>
            {query.isError ? strings.common.genericError : copy.chatGone}
          </AppText>
        )}
      </View>
    );
  }

  if (isOwner && inCharge) {
    return (
      <StepScreen
        shield
        tone={FEATURE_TONE.help}
        art="yellow"
        title={copy.control.title}
        onBack={() => setInCharge(false)}>
        <ActionRow
          icon={request.paused ? Play : Pause}
          title={request.paused ? copy.control.resume : copy.control.pause}
          body={request.paused ? copy.control.resumeBody : copy.control.pauseBody}
          onPress={() => pause.mutate(!request.paused, { onSuccess: () => setInCharge(false) })}
        />
        <ActionRow
          icon={Repeat2}
          title={copy.control.switch}
          body={copy.control.switchBody}
          onPress={() => router.push({ pathname: '/help/[type]', params: { type: request.type, from: request.id } })}
        />
        <ActionRow icon={Trash2} title={copy.control.end} body={copy.control.endBody} onPress={() => setSure(true)} />
        {pause.isError ? <AppText color={theme.danger}>{strings.common.genericError}</AppText> : null}
        <BottomSheet visible={sure} title={copy.control.sureTitle} onClose={() => setSure(false)}>
          <AppText>{copy.control.sureBody}</AppText>
          {remove.isError ? <AppText color={theme.danger}>{strings.common.genericError}</AppText> : null}
          <Button
            label={copy.control.sure}
            loading={remove.isPending}
            onPress={() =>
              remove.mutate(undefined, {
                onSuccess: () => {
                  setSure(false);
                  router.dismissTo('/help');
                },
              })
            }
          />
          <Button variant="text" label={copy.control.keep} onPress={() => setSure(false)} />
        </BottomSheet>
      </StepScreen>
    );
  }

  const person = request.professionals;
  const thread = messages ?? [];
  const sample = isPrototype && person?.placeholder;
  const waiting = isOwner && messages && !request.paused && thread[thread.length - 1]?.sender !== 'staff';
  const ToolIcon = TYPE_ICONS[request.type];
  const submit = () => {
    setUrgent(false);
    send.mutate(body, { onSuccess: () => setBody('') });
  };

  const bubble = (key: string, sender: 'user' | 'staff', text: string, when: string, first: boolean) => {
    const mine = sender === mySide;
    const from = sender === 'staff' ? (sample ? copy.chat.sampleReply : copy.staff) : isOwner ? null : (fromUsername ?? strings.post.anonymous);
    return (
      <View key={key} style={[styles.bubble, mine ? styles.mine : [styles.theirs, { borderColor: theme.border }]]}>
        {from && first ? (
          <AppText variant="caption" color={mine ? M[1] : theme.textSecondary}>
            {from} · {timeAgo(when)}
          </AppText>
        ) : null}
        <AppText>{text}</AppText>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.page}>
      <ScreenHeader title={copy.chat.title} />
      <View style={[styles.who, { borderBottomColor: theme.border }]}>
        <Monogram name={person?.name ?? ''} />
        <View style={styles.flex}>
          <AppText variant="heading">{person?.name}</AppText>
          <AppText variant="label" color={theme.textSecondary}>
            {copy.types[request.type].name}
            {person?.placeholder ? ` · ${copy.meet.sample}` : ''}
          </AppText>
        </View>
        {isOwner ? (
          <RoundButton icon={SlidersHorizontal} label={copy.chat.control} onPress={() => setInCharge(true)} />
        ) : null}
      </View>

      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        {isStaff ? (
          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={copy.setStatus}>
            {REQUEST_STATUSES.map((status) => (
              <Chip
                key={status}
                role="radio"
                shades={M}
                label={copy.statuses[status]}
                selected={request.status === status}
                onPress={() => setStatus.mutate(status)}
              />
            ))}
          </View>
        ) : null}
        {request.shared.length > 0 ? (
          <AppText variant="label" color={M[2]} style={styles.center}>
            {copy.chat.shared}: {request.shared.join(', ')}
          </AppText>
        ) : null}
        {bubble('first', 'user', request.message, request.created_at, true)}
        {thread.map((message, i) =>
          bubble(message.id, message.sender, message.body, message.created_at, thread[i - 1]?.sender !== message.sender),
        )}
        {waiting ? (
          <AppText variant="label" color={theme.textSecondary} style={styles.center} accessibilityLiveRegion="polite">
            {!sample
              ? copy.chat.waiting(person?.availability_note ?? '')
              : sampleIsOver(request.type, thread)
                ? copy.chat.sampleOver
                : copy.chat.sampleWaiting}
          </AppText>
        ) : null}
      </ScrollView>

      <View style={[styles.foot, { paddingBottom: insets.bottom + spacing.md }]}>
        {request.paused ? (
          <>
            <AppText variant="label" color={M[2]} style={styles.center}>
              {copy.chat.paused}
            </AppText>
            {isOwner ? (
              <Button label={copy.chat.resume} loading={pause.isPending} onPress={() => pause.mutate(false)} />
            ) : null}
          </>
        ) : request.status === 'closed' ? (
          <AppText color={theme.textSecondary} style={styles.center}>
            {copy.closedNote}
          </AppText>
        ) : (
          <>
            {isOwner ? (
              <PressableScale
                onPress={() => router.push({ pathname: '/help/tool/[type]', params: { type: request.type } })}
                accessibilityRole="button"
                style={styles.tool}>
                <ToolIcon size={17} color={M[1]} />
                <AppText variant="label" color={M[1]} style={styles.flex}>
                  {copy.tools[request.type]}
                </AppText>
                <ChevronRight size={16} color={M[2]} />
              </PressableScale>
            ) : null}
            {send.isError ? (
              <AppText variant="label" color={theme.danger} accessibilityLiveRegion="polite">
                {strings.common.genericError}
              </AppText>
            ) : null}
            <View style={styles.write}>
              <HelpInput
                value={body}
                onChangeText={setBody}
                multiline
                numberOfLines={Platform.OS === 'web' ? 1 : undefined}
                maxLength={HELP_MESSAGE_MAX}
                placeholder={copy.chat.placeholder}
                accessibilityLabel={copy.chat.placeholder}
                style={styles.input}
              />
              <PressableScale
                disabled={!body.trim() || send.isPending}
                onPress={() => (isOwner && soundsUrgent(body) ? setUrgent(true) : submit())}
                accessibilityRole="button"
                accessibilityLabel={copy.send}
                accessibilityState={{ disabled: !body.trim(), busy: send.isPending }}
                style={[styles.send, { backgroundColor: theme.primary, opacity: body.trim() ? 1 : 0.4 }]}>
                <ArrowUp size={22} color={theme.onPrimary} strokeWidth={2.6} />
              </PressableScale>
            </View>
          </>
        )}
      </View>
      <UrgentSheet
        visible={urgent}
        under18={profile?.age_band === '16_17'}
        onClose={() => setUrgent(false)}
        onSend={submit}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  quiet: {
    textAlign: 'center',
    padding: spacing.xxl,
  },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md - 2,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
  bubble: {
    maxWidth: '84%',
    borderRadius: radii.card,
    paddingHorizontal: spacing.lg - 3,
    paddingVertical: spacing.md,
    gap: 2,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: M[5],
    borderBottomRightRadius: 7,
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: '#151C19',
    borderWidth: 1,
    borderBottomLeftRadius: 7,
  },
  foot: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md - 2,
  },
  tool: {
    minHeight: minTapSize,
    borderRadius: radii.pill,
    backgroundColor: M[7],
    borderWidth: 1,
    borderColor: M[6],
    paddingHorizontal: spacing.lg - 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 2,
  },
  write: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    maxHeight: 130,
  },
  send: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
