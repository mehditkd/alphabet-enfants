// A62 (Mehdi: « rends ça plus ludique ») — a burst of little golden lights from the middle of the
// screen after a right answer: Nour's light, no living being, no sound. Visual only.

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors } from '../theme';

const N = 14;
const TINTS = [colors.gold, colors.goldDark, colors.success, colors.primary];

function Spark({ i, big }: { i: number; big: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 750 + (i % 4) * 90, easing: Easing.out(Easing.cubic) });
  }, [t, i]);
  const angle = (i / N) * Math.PI * 2 + (i % 2) * 0.2;
  const dist = (big ? 170 : 120) + (i % 3) * 22;
  const size = 8 + (i % 3) * 4;
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.7 ? 1 : 1 - (t.value - 0.7) / 0.3,
    transform: [
      { translateX: Math.cos(angle) * dist * t.value },
      { translateY: Math.sin(angle) * dist * t.value - 40 * t.value * t.value },
      { scale: 0.4 + t.value * 0.8 },
    ],
  }));
  return <Animated.View style={[styles.spark, { width: size, height: size, borderRadius: size / 2, backgroundColor: TINTS[i % TINTS.length] }, style]} />;
}

/** `big`: a streak or a game done perfectly. */
export function LightBurst({ big = false }: { big?: boolean }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={styles.root}>
      {Array.from({ length: big ? N + 6 : N }, (_, i) => <Spark key={i} i={i} big={big} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, top: '38%', alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute' },
});
