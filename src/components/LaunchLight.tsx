import { useEffect, useRef } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { BRAND_COLORS, launchDuration, launchPlan, SPLASH } from '../core/brand';

const LANTERN = require('../../assets/splash-icon.png');

type Props = {
  /** Called once the overlay is drawn: the native splash can be hidden without a flash. */
  onShown?: () => void;
  /** Called when the overlay has faded away and can be removed. */
  onDone: () => void;
};

/**
 * Hand-over from the native splash screen to the app (A50): the very same lantern on the same
 * night sky, which lights up (grows a little) and then fades away to reveal the app. It never
 * catches touches and is hidden from screen readers. Respects « Réduire les animations ».
 */
export function LaunchLight({ onShown, onDone }: Props) {
  const reduceMotion = useReducedMotion();
  const plan = launchPlan(reduceMotion);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const shown = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const ease = Easing.out(Easing.quad);
    if (plan.growMs > 0) scale.value = withDelay(plan.holdMs, withTiming(plan.scaleTo, { duration: plan.growMs, easing: ease }));
    // The night starts fading while the lantern is still growing: one smooth movement.
    const fadeStart = plan.holdMs + plan.growMs * 0.6;
    opacity.value = withDelay(fadeStart, withTiming(0, { duration: plan.fadeMs, easing: Easing.in(Easing.quad) }));
    const id = setTimeout(() => doneRef.current(), Math.max(fadeStart + plan.fadeMs, launchDuration(plan)) + 30);
    return () => clearTimeout(id);
    // Played once, on mount.
  }, []);

  const overlay = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const lantern = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.overlay, overlay]}
      onLayout={() => {
        if (shown.current) return;
        shown.current = true;
        onShown?.();
      }}
    >
      <Animated.View style={lantern}>
        <Image source={LANTERN} style={styles.lantern} resizeMode="contain" />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: BRAND_COLORS.night, alignItems: 'center', justifyContent: 'center' },
  lantern: { width: SPLASH.imageWidth, height: SPLASH.imageWidth },
});
