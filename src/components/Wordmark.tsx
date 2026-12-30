import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { WORDMARK } from '@/config';
import { useTheme } from '@/hooks/useTheme';
import { fonts } from '@/theme';

/** The app's name as a logo. A stand-in until there is a real one. */
export function Wordmark() {
  const theme = useTheme();
  return (
    <View style={styles.row} accessible accessibilityLabel={WORDMARK}>
      <AppText style={styles.word}>{WORDMARK}</AppText>
      <View style={[styles.dot, { backgroundColor: theme.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  word: {
    fontFamily: fonts.extrabold,
    fontSize: 27,
    lineHeight: 30,
    letterSpacing: -1.4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginBottom: 6,
  },
});
