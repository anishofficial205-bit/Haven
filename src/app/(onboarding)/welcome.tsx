import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Character, CharacterPreload, Pool } from '@/components/Character';
import { Dots } from '@/components/Dots';
import { WORDMARK } from '@/config';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { fonts, spacing } from '@/theme';

const copy = strings.welcome;

/** The front door: the name, everyone together in one light, two ways in. */
export default function WelcomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const small = height < 720;
  const crew = small ? 266 : Math.min(width + 34, 430);
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) {
      enter.setValue(1);
      return;
    }
    const rise = Animated.spring(enter, {
      toValue: 1,
      damping: 16,
      stiffness: 120,
      mass: 1,
      useNativeDriver: Platform.OS !== 'web',
    });
    rise.start();
    return () => rise.stop();
  }, [enter, reduced]);

  return (
    <View style={styles.fill}>
      <Dots />
      <CharacterPreload />
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.sm },
        ]}>
        <AppText style={styles.wordmark} accessibilityRole="header">
          {WORDMARK}
          <AppText style={styles.wordmark} color={theme.primary}>
            .
          </AppText>
        </AppText>
        <View style={styles.scene}>
          <Pool tone="lilac" size={crew * 1.35} style={styles.pool} />
          <Animated.View
            style={{
              opacity: enter.interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: 'clamp' }),
              transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }],
            }}>
            <Character name="crew" size={crew} />
          </Animated.View>
        </View>
        <View style={styles.words}>
          <AppText variant="display" style={styles.tagline}>
            {copy.title}
          </AppText>
          <AppText color={theme.textSecondary} style={styles.promise}>
            {copy.promise}
          </AppText>
        </View>
        <View style={styles.actions}>
          <Button label={copy.join} onPress={() => router.push('/join')} />
          <Button variant="secondary" label={copy.signIn} onPress={() => router.push('/sign-in')} />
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
    overflow: 'hidden',
  },
  scene: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: -1,
  },
  pool: {
    position: 'absolute',
  },
  wordmark: {
    fontFamily: fonts.extrabold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -1.8,
    textAlign: 'center',
  },
  words: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  tagline: {
    fontSize: 31,
    lineHeight: 34,
    letterSpacing: -1.4,
    textAlign: 'center',
  },
  promise: {
    textAlign: 'center',
    fontSize: 15,
  },
  actions: {
    gap: spacing.sm + 2,
  },
});
