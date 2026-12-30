import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, Easing, PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useReducedMotion } from '@/hooks/useReducedMotion';
import { FEATURE_TONE, shades } from '@/theme';

const P = shades[FEATURE_TONE.confess];
const RINGS = 8;
/** Far enough that the page has gone over the rings and out of sight. */
const OVER = '112deg';
/** How far a finger moves to turn a whole page. */
const PULL = 320;
const native = Platform.OS !== 'web';

type Props = {
  /** Which page is on top */
  index: number;
  count: number;
  onTurn: (index: number) => void;
  renderPage: (index: number) => ReactNode;
};

/**
 * One pad of pages hanging from metal rings. Drag the page up and it turns
 * over the top; drag down and the last one comes back. Page n lies flat while
 * the pad is at n and is fully turned at n + 1, so a turn can be caught and
 * reversed halfway.
 */
export function Notepad({ index, count, onTurn, renderPage }: Props) {
  const reduced = useReducedMotion();
  const [at] = useState(() => new Animated.Value(index));

  useEffect(() => {
    turnTo(at, index, reduced);
  }, [at, index, reduced]);

  const responder = useMemo(() => {
    const clamp = (value: number) => Math.max(0, Math.min(count - 1, value));
    return PanResponder.create({
      // Only up and down, so taps on the page still work.
      onMoveShouldSetPanResponder: (_event, g) => Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3,
      onPanResponderGrant: () => {
        // Carry on from wherever the page is, even mid-turn.
        at.stopAnimation();
        at.extractOffset();
      },
      onPanResponderMove: (_event, g) => at.setValue(-g.dy / PULL),
      onPanResponderRelease: (_event, g) => {
        at.flattenOffset();
        const up = g.dy < -80 || g.vy < -0.5;
        const down = g.dy > 80 || g.vy > 0.5;
        const next = clamp(index + (up ? 1 : down ? -1 : 0));
        if (next === index) turnTo(at, index, reduced);
        else onTurn(next);
      },
      onPanResponderTerminate: () => {
        at.flattenOffset();
        turnTo(at, index, reduced);
      },
    });
  }, [at, index, count, onTurn, reduced]);

  const pages = [index - 1, index, index + 1].filter((page) => page >= 0 && page < count);
  const left = count - 1 - index;
  return (
    <View style={styles.pad} {...responder.panHandlers}>
      {left > 1 ? <View style={[styles.under, styles.underFar]} /> : null}
      {left > 0 ? <View style={[styles.under, styles.underNear]} /> : null}
      {pages.map((page) => (
        <Animated.View
          key={page}
          pointerEvents={page === index ? 'auto' : 'none'}
          aria-hidden={page !== index}
          accessibilityElementsHidden={page !== index}
          importantForAccessibility={page === index ? 'auto' : 'no-hide-descendants'}
          style={[
            styles.page,
            {
              zIndex: count - page,
              opacity: at.interpolate({
                inputRange: [page, page + 0.7, page + 0.95],
                outputRange: [1, 1, 0],
                extrapolate: 'clamp',
              }),
              transform: [
                { perspective: 1500 },
                {
                  rotateX: at.interpolate({
                    inputRange: [page, page + 1],
                    outputRange: ['0deg', OVER],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            },
          ]}>
          {renderPage(page)}
        </Animated.View>
      ))}
      <Rings />
    </View>
  );
}

function turnTo(at: Animated.Value, page: number, instantly: boolean) {
  if (instantly) {
    at.setValue(page);
    return;
  }
  Animated.timing(at, {
    toValue: page,
    duration: 460,
    easing: Easing.bezier(0.3, 0.1, 0.25, 1),
    useNativeDriver: native,
  }).start();
}

function Rings() {
  return (
    <View style={styles.rings} pointerEvents="none" aria-hidden>
      {Array.from({ length: RINGS }, (_, i) => (
        <Svg key={i} width={9} height={32}>
          <Defs>
            <LinearGradient id="ring" x1="0" x2="1" y1="0" y2="0">
              <Stop offset="0" stopColor="#6E6E76" />
              <Stop offset="0.45" stopColor="#F4F4F8" />
              <Stop offset="1" stopColor="#5F5F67" />
            </LinearGradient>
          </Defs>
          <Rect width={9} height={32} rx={4.5} fill="url(#ring)" />
        </Svg>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    flex: 1,
    marginTop: 12,
    marginBottom: 12,
    // In a browser, a finger here turns the page instead of pulling the whole site.
    ...(native ? null : ({ touchAction: 'none', userSelect: 'none' } as ViewStyle)),
  },
  page: {
    ...StyleSheet.absoluteFill,
    transformOrigin: 'top',
    backfaceVisibility: 'hidden',
  },
  under: {
    position: 'absolute',
    height: 80,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  underNear: {
    left: 8,
    right: 8,
    bottom: -7,
    backgroundColor: P[7],
  },
  underFar: {
    left: 16,
    right: 16,
    bottom: -14,
    backgroundColor: P[8],
  },
  rings: {
    position: 'absolute',
    zIndex: 9999,
    top: -12,
    left: 26,
    right: 26,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
