import { useEffect, useRef } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { BRAND_COLORS, fadeStart, launchDuration, launchPlan, nameStart, SPLASH } from '../core/brand';
import { NOUR_LIGHT } from '../core/nour';
import { fr } from '../i18n/fr';
import { AppText } from './Typography';

const LANTERN = require('../../assets/splash-icon.png');

type Props = {
  /** Called once the overlay is drawn: the native splash can be hidden without a flash. */
  onShown?: () => void;
  /** Called when the overlay has faded away and can be removed. */
  onDone: () => void;
};

const SPARKS = 10;

/** One little light flying out of the lantern when the name appears. */
function Spark({ i, t }: { i: number; t: SharedValue<number> }) {
  const angle = (i / SPARKS) * Math.PI * 2 + 0.3;
  const dist = 95 + (i % 3) * 25;
  const size = 6 + (i % 3) * 3;
  const style = useAnimatedStyle(() => ({
    opacity: t.value <= 0 ? 0 : t.value < 0.6 ? 1 : 1 - (t.value - 0.6) / 0.4,
    transform: [{ translateX: Math.cos(angle) * dist * t.value }, { translateY: Math.sin(angle) * dist * t.value }, { scale: 0.5 + t.value }],
  }));
  return <Animated.View style={[styles.spark, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

/** One letter of the name: rises and lights up in turn. */
function Letter({ ch, v }: { ch: string; v: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 18 }, { scale: 0.85 + 0.15 * v.value }] }));
  return (
    <Animated.View style={style}>
      <AppText variant="display" bold color={NOUR_LIGHT.halo} style={styles.letter}>
        {ch}
      </AppText>
    </Animated.View>
  );
}

/**
 * Start of the app (A50, A65): the very same lantern on the same night sky as the native splash.
 * It lights up and rises, the app's name appears letter by letter in gold with a few little
 * lights, then the night fades away to reveal the app. A touch skips it (a child wants to play).
 * No sound (rule 10). Hidden from screen readers. Respects « Réduire les animations ».
 */
export function LaunchLight({ onShown, onDone }: Props) {
  const reduceMotion = useReducedMotion();
  const plan = launchPlan(reduceMotion);
  const name = [...fr.app.name];
  const scale = useSharedValue(1);
  const lift = useSharedValue(reduceMotion ? 1 : 0);
  const opacity = useSharedValue(1);
  const sparks = useSharedValue(0);
  const tagline = useSharedValue(reduceMotion ? 1 : 0);
  // Fixed number of hooks: the name is at most 12 letters.
  const letters = [
    useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0),
    useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0),
  ];
  const shown = useRef(false);
  const finished = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    doneRef.current();
  };

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    const n0 = nameStart(plan);
    if (reduceMotion) {
      letters.forEach((v) => (v.value = 1));
    } else {
      scale.value = withDelay(plan.holdMs, withTiming(plan.scaleTo, { duration: plan.growMs, easing: ease }));
      lift.value = withDelay(plan.holdMs, withTiming(1, { duration: plan.growMs, easing: ease }));
      sparks.value = withDelay(n0, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
      name.forEach((_, i) => {
        if (i < letters.length) letters[i].value = withDelay(n0 + i * plan.letterMs, withTiming(1, { duration: plan.nameMs, easing: ease }));
      });
      tagline.value = withDelay(n0 + plan.letterMs * name.length, withTiming(1, { duration: 300 }));
    }
    const fade = fadeStart(plan, name.length);
    opacity.value = withDelay(fade, withTiming(0, { duration: plan.fadeMs, easing: Easing.in(Easing.quad) }));
    const id = setTimeout(finish, launchDuration(plan, name.length) + 30);
    return () => clearTimeout(id);
    // Played once, on mount.
  }, []);

  const skip = () => {
    // A touch: fade out now.
    opacity.value = withTiming(0, { duration: 180 });
    setTimeout(finish, 200);
  };

  const overlay = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const lantern = useAnimatedStyle(() => ({ transform: [{ translateY: -plan.liftPx * lift.value }, { scale: scale.value }] }));
  const under = useAnimatedStyle(() => ({ opacity: tagline.value, transform: [{ translateY: (1 - tagline.value) * 8 }] }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.overlay, overlay]}
      onLayout={() => {
        if (shown.current) return;
        shown.current = true;
        onShown?.();
      }}
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessible={false} />
      <View pointerEvents="none" style={styles.center}>
        <Animated.View style={lantern}>
          <View style={styles.sparks}>
            {Array.from({ length: SPARKS }, (_, i) => (
              <Spark key={i} i={i} t={sparks} />
            ))}
          </View>
          <Image source={LANTERN} style={styles.lantern} resizeMode="contain" />
        </Animated.View>
        <View style={styles.name}>
          {name.map((ch, i) => (i < letters.length ? <Letter key={i} ch={ch} v={letters[i]} /> : null))}
        </View>
        <Animated.View style={under}>
          <AppText variant="body" center color={BRAND_COLORS.lattice} style={styles.tagline}>
            {fr.app.tagline}
          </AppText>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: BRAND_COLORS.night, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  lantern: { width: SPLASH.imageWidth, height: SPLASH.imageWidth },
  sparks: { position: 'absolute', left: SPLASH.imageWidth / 2, top: SPLASH.imageWidth / 2 },
  spark: { position: 'absolute', backgroundColor: NOUR_LIGHT.halo },
  name: { flexDirection: 'row', marginTop: -20, minHeight: 64 },
  letter: { fontSize: 56, lineHeight: 66, letterSpacing: 2 },
  tagline: { opacity: 0.85, marginTop: 4 },
});
