import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { AskThread } from '@/components/AskThread';
import { Button } from '@/components/Button';
import { Dots } from '@/components/Dots';
import { Wordmark } from '@/components/Wordmark';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { spacing } from '@/theme';

const copy = strings.welcome;

/** The first thing anyone sees: what this is, and two ways in. */
export default function WelcomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.fill}>
      <Dots />
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.sm },
        ]}>
        <Wordmark />
        <AskThread />
        <View style={styles.words}>
          <AppText variant="display" accessibilityRole="header" style={styles.title}>
            {copy.title}
          </AppText>
          <AppText color={theme.textSecondary}>{copy.body}</AppText>
        </View>
        <View style={styles.actions}>
          <Button label={copy.join} onPress={() => router.push('/join')} />
          <Button variant="secondary" label={copy.signIn} onPress={() => router.push('/sign-in')} />
          <AppText variant="label" color={theme.textSecondary} style={styles.center}>
            {copy.promise}
          </AppText>
          <Button variant="text" label={strings.helplines.link} onPress={() => router.push('/helplines')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  words: {
    gap: spacing.sm + 2,
  },
  title: {
    fontSize: 34,
    lineHeight: 37,
    letterSpacing: -1.6,
  },
  actions: {
    gap: spacing.sm + 2,
  },
  center: {
    textAlign: 'center',
    paddingTop: spacing.xs,
  },
});
