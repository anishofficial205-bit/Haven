import { useLocalSearchParams, usePathname } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Character } from '@/components/Character';
import { HelplineList } from '@/components/HelplineList';
import { ActionRow, ChoiceRow, HelpInput, Panel } from '@/components/HelpParts';
import { PressableScale } from '@/components/PressableScale';
import { StepScreen } from '@/components/StepScreen';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { MOODS, useCheckIn } from '@/lib/checkIn';
import type { ProfessionalType } from '@/lib/help';
import { NOTE_MAX, NOTES_LIMIT, useHelpTools } from '@/lib/helpTools';
import { goBack } from '@/lib/nav';
import { useBlockScreenshots } from '@/lib/privacy';
import { FEATURE_TONE, minTapSize, shades, spacing } from '@/theme';

const copy = strings.help;
const TONE = FEATURE_TONE.help;
const M = shades[TONE];

/** What each kind of professional leaves you with. Kept on this phone only. */
export default function HelpToolScreen() {
  useBlockScreenshots();
  const { type } = useLocalSearchParams<{ type: ProfessionalType }>();
  if (type === 'legal_advisor') return <Record />;
  if (type === 'intimacy_coach') return <Practise />;
  return <SmallThing />;
}

function SmallThing() {
  const theme = useTheme();
  const pathname = usePathname();
  const { checkIn, setMood } = useCheckIn();
  const { tools, keepSmall } = useHelpTools();
  const mood = checkIn?.mood ?? null;
  const thing = mood && copy.small.things[mood];
  const saved = Boolean(thing) && tools.small === thing;
  return (
    <StepScreen
      shield
      tone={TONE}
      art={`mood-${mood ?? 'okay'}`}
      title={copy.small.title}
      onBack={() => goBack(pathname)}
      footer={
        saved ? (
          <Button label={copy.tools.done} onPress={() => goBack(pathname)} />
        ) : (
          <Button label={copy.small.save} disabled={!thing} onPress={() => keepSmall(thing!)} />
        )
      }>
      <View style={styles.moods} accessibilityRole="radiogroup" accessibilityLabel={copy.small.title}>
        {MOODS.map((item) => (
          <PressableScale
            key={item}
            onPress={() => setMood(item)}
            accessibilityRole="radio"
            accessibilityLabel={strings.home.checkIn.moods[item]}
            accessibilityState={{ selected: item === mood }}
            outerStyle={styles.flex}
            style={[
              styles.mood,
              item === mood
                ? { backgroundColor: theme.primary, borderColor: theme.primary }
                : { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Character name={`mood-${item}`} size={46} />
            <AppText variant="label" color={item === mood ? theme.onPrimary : theme.text}>
              {strings.home.checkIn.moods[item]}
            </AppText>
          </PressableScale>
        ))}
      </View>
      {thing ? (
        <Panel filled>
          <AppText variant="label" color={M[1]}>
            {copy.small.label}
          </AppText>
          <AppText variant="title">{thing}</AppText>
          <AppText variant="label" color={M[1]}>
            {saved ? copy.small.saved : copy.small.note}
          </AppText>
        </Panel>
      ) : null}
      {mood === 'rough' ? <HelplineList ids={['telemanas']} /> : null}
    </StepScreen>
  );
}

function Practise() {
  const theme = useTheme();
  const pathname = usePathname();
  const { tools, keepLine } = useHelpTools();
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [own, setOwn] = useState('');
  const { they, lines } = copy.practise.rounds[round];
  const line = own.trim() || picked;
  const saved = line !== null && tools.line === line;
  return (
    <StepScreen
      shield
      tone={TONE}
      art="face-2"
      title={copy.practise.title}
      onBack={() => goBack(pathname)}
      footer={
        saved ? (
          <Button label={copy.tools.done} onPress={() => goBack(pathname)} />
        ) : (
          <Button label={copy.practise.save} disabled={!line} onPress={() => keepLine(line!)} />
        )
      }>
      <Panel>
        <AppText variant="label" color={theme.textSecondary}>
          {copy.practise.theySay}
        </AppText>
        <AppText variant="title">“{they}”</AppText>
      </Panel>
      <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={copy.practise.title}>
        {lines.map((item) => (
          <ChoiceRow
            key={item}
            label={`“${item}”`}
            selected={!own.trim() && item === picked}
            onPress={() => {
              setPicked(item);
              setOwn('');
            }}
          />
        ))}
        <HelpInput
          value={own}
          onChangeText={setOwn}
          maxLength={120}
          placeholder={copy.practise.own}
          accessibilityLabel={copy.practise.own}
        />
      </View>
      {line ? (
        <AppText variant="label" color={M[2]} style={styles.center} accessibilityLiveRegion="polite">
          {saved ? copy.practise.saved : copy.practise.hint}
        </AppText>
      ) : null}
      <Button
        variant="text"
        label={copy.practise.another}
        onPress={() => {
          setRound((round + 1) % copy.practise.rounds.length);
          setPicked(null);
          setOwn('');
        }}
      />
    </StepScreen>
  );
}

function Record() {
  const theme = useTheme();
  const pathname = usePathname();
  const { tools, ready, addNote, removeNote } = useHelpTools();
  const [adding, setAdding] = useState(false);
  const [options, setOptions] = useState(false);
  const [when, setWhen] = useState('');
  const [what, setWhat] = useState('');

  if (options) {
    return (
      <StepScreen
        shield
        tone={TONE}
        art="yellow"
        order={2}
        title={copy.record.optionsTitle}
        onBack={() => setOptions(false)}>
        {copy.record.optionList.map((option) => (
          <Panel key={option.title}>
            <View style={styles.option}>
              <AppText variant="heading">{option.title}</AppText>
              <AppText variant="label" color={theme.textSecondary}>
                {option.body}
              </AppText>
            </View>
          </Panel>
        ))}
        <AppText variant="label" color={M[2]} style={styles.center}>
          {copy.record.optionsNote}
        </AppText>
      </StepScreen>
    );
  }

  return (
    <StepScreen
      shield
      tone={TONE}
      art="face-8"
      order={1}
      title={copy.record.title}
      note={copy.tools.onPhone}
      onBack={() => goBack(pathname)}
      footer={<Button label={copy.record.options} onPress={() => setOptions(true)} />}>
      {ready && tools.notes.length === 0 ? (
        <AppText color={theme.textSecondary}>{copy.record.empty}</AppText>
      ) : null}
      {tools.notes.map((note) => (
        <Panel key={note.id}>
          <View style={styles.note}>
            <View style={styles.option}>
              {note.when ? (
                <AppText variant="label" color={M[2]}>
                  {note.when}
                </AppText>
              ) : null}
              <AppText>{note.what}</AppText>
            </View>
            <Pressable
              onPress={() => removeNote(note.id)}
              accessibilityRole="button"
              accessibilityLabel={copy.record.remove}
              style={styles.remove}>
              <Trash2 size={18} color={theme.textSecondary} />
            </Pressable>
          </View>
        </Panel>
      ))}
      {tools.notes.length < NOTES_LIMIT ? (
        <ActionRow icon={Plus} title={copy.record.add} body={copy.record.addBody} onPress={() => setAdding(true)} />
      ) : null}
      <BottomSheet visible={adding} title={copy.record.add} onClose={() => setAdding(false)}>
        <HelpInput
          value={when}
          onChangeText={setWhen}
          maxLength={60}
          placeholder={copy.record.whenPlaceholder}
          accessibilityLabel={copy.record.when}
        />
        <HelpInput
          value={what}
          onChangeText={setWhat}
          multiline
          maxLength={NOTE_MAX}
          placeholder={copy.record.whatPlaceholder}
          accessibilityLabel={copy.record.what}
          style={styles.what}
        />
        <Button
          label={copy.record.save}
          disabled={!what.trim()}
          onPress={async () => {
            await addNote(when.trim(), what.trim());
            setWhen('');
            setWhat('');
            setAdding(false);
          }}
        />
      </BottomSheet>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  list: {
    gap: spacing.md - 2,
  },
  moods: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  mood: {
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md - 2,
  },
  option: {
    flex: 1,
    gap: spacing.xs,
  },
  note: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  remove: {
    width: minTapSize,
    height: minTapSize,
    marginRight: -spacing.md,
    marginTop: -spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  what: {
    minHeight: 120,
  },
});
