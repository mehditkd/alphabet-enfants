import { useEffect, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { MOTION, slideDistance } from '../../core/motion';
import { space } from '../theme';

type Props = {
  children: ReactNode;
  /** True once "Continuer" is touched: the exercise slides away before the next one comes in. */
  leaving?: boolean;
};

/**
 * Quick Duolingo-like change of exercise (A09b): the new exercise slides in from the right
 * while fading in, the finished one slides out to the left. Mount it with `key={step.key}`.
 * Nothing moves when "réduire les animations" is on.
 */
export function StepTransition({ children, leaving = false }: Props) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const d = slideDistance(width, reduceMotion);
  const x = useSharedValue(d);
  const o = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      x.value = 0;
      o.value = 1;
      return;
    }
    x.value = withTiming(0, { duration: MOTION.stepIn, easing: Easing.out(Easing.cubic) });
    o.value = withTiming(1, { duration: MOTION.stepIn * 0.7 });
    // Only when the exercise appears.
  }, []);

  useEffect(() => {
    if (!leaving || reduceMotion) return;
    x.value = withTiming(-d, { duration: MOTION.stepOut, easing: Easing.in(Easing.quad) });
    o.value = withTiming(0, { duration: MOTION.stepOut });
  }, [leaving, reduceMotion, d, x, o]);

  const anim = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateX: x.value }] }));
  return <Animated.View style={[styles.root, anim]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, gap: space.xl },
});
