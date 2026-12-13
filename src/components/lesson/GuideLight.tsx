import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { fr } from '../../i18n/fr';
import { colors } from '../theme';

/** Radius of the light (dp): big enough to be seen, small enough not to hide what it shows. */
const R = 22;
/** One « come, press, lift » loop (ms). */
const LOOP = 1900;

type LightProps = {
  /** Where the light presses, as fractions of the target (0–1). */
  x?: number;
  y?: number;
};

/**
 * Nour's light showing a gesture (A16 tutorial, src/core/tutorial.ts): a small glowing orb comes
 * from below on the right, presses on the target (it shrinks, a ring spreads out), lifts, and
 * starts again. It replaces the « animated hand » of the SPEC (rule 10: no living being).
 * Never catches touches. « Réduire les animations »: the light stays still, with its ring.
 */
export function GuideLight({ x = 0.62, y = 0.66 }: LightProps) {
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(reduceMotion ? 0.45 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: LOOP, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [reduceMotion, t]);

  const orb = useAnimatedStyle(() => {
    if (reduceMotion) return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    const v = t.value;
    // Comes in (0 → 0.3), presses (0.3 → 0.42), lifts (0.42 → 0.55), waits, leaves (0.85 → 1).
    const move = interpolate(v, [0, 0.3, 0.85, 1], [1, 0, 0, 0.6], Extrapolation.CLAMP);
    const scale = interpolate(v, [0.3, 0.42, 0.55], [1, 0.72, 1], Extrapolation.CLAMP);
    const opacity = interpolate(v, [0, 0.12, 0.85, 1], [0, 1, 1, 0], Extrapolation.CLAMP);
    return { opacity, transform: [{ translateX: move * 38 }, { translateY: move * 48 }, { scale }] };
  });
  const ring = useAnimatedStyle(() => {
    if (reduceMotion) return { opacity: 0.6, transform: [{ scale: 1.5 }] };
    const v = t.value;
    return {
      opacity: interpolate(v, [0.38, 0.42, 0.8], [0, 0.85, 0], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(v, [0.38, 0.8], [0.6, 2.3], Extrapolation.CLAMP) }],
    };
  });

  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityLabel={fr.lessonIntro.guide}
      style={[styles.anchor, { left: `${x * 100}%`, top: `${y * 100}%` }]}
    >
      <Animated.View style={[styles.ring, ring]} />
      <Animated.View style={[styles.orb, orb]}>
        <View style={styles.halo} />
        <View style={styles.core} />
        <View style={styles.spark} />
      </Animated.View>
    </View>
  );
}

type GuidedProps = LightProps & {
  /** Show the light on this target. */
  active: boolean;
  /** Change it to make the light come again from the start (e.g. after a touch elsewhere). */
  replayKey?: string | number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Wraps something to touch; the light shows it while `active`. */
export function Guided({ active, replayKey, style, children, x, y }: GuidedProps) {
  return (
    <View style={style}>
      {children}
      {active && <GuideLight key={replayKey} x={x} y={y} />}
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', width: 2 * R, height: 2 * R, marginLeft: -R, marginTop: -R, zIndex: 20, elevation: 20 },
  ring: {
    position: 'absolute', left: 0, top: 0, width: 2 * R, height: 2 * R, borderRadius: R,
    borderWidth: 4, borderColor: colors.gold,
  },
  orb: { position: 'absolute', left: 0, top: 0, width: 2 * R, height: 2 * R, alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute', width: 2 * R + 18, height: 2 * R + 18, borderRadius: R + 9,
    backgroundColor: colors.gold, opacity: 0.28,
  },
  core: {
    width: 2 * R, height: 2 * R, borderRadius: R, backgroundColor: colors.goldSoft,
    borderWidth: 4, borderColor: colors.gold,
  },
  spark: { position: 'absolute', width: R * 0.7, height: R * 0.7, borderRadius: R, backgroundColor: colors.onColor, opacity: 0.95 },
});
