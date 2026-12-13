import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { MOTION } from '../core/motion';
import { clampProgress } from '../core/color';
import { fr } from '../i18n/fr';
import { colors, motion, radius } from './theme';

type Props = {
  /** Steps done so far. */
  done: number;
  /** Total steps in the lesson. */
  total: number;
  /** Fill colour: gold when a streak of right answers is going (like Nour lighting up). */
  tone?: 'success' | 'gold';
  height?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Lesson progress at the top of the screen. Fills smoothly, never goes backwards
 * visually in a jarring way, and has a light shine so it reads as "glowing". Each step gained
 * makes a small spark at the end of the fill (A09b, like Duolingo), unless animations are reduced.
 */
export function ProgressBar({ done, total, tone = 'success', height = 20, style }: Props) {
  const ratio = clampProgress(total > 0 ? done / total : 0);
  const [width, setWidth] = useState(0);
  const fill = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const target = ratio * width;
    fill.value = reduceMotion ? target : withTiming(target, { duration: motion.progress, easing: Easing.out(Easing.cubic) });
  }, [ratio, width, reduceMotion, fill]);

  // Spark when a step is gained (not on the first display).
  const spark = useSharedValue(0);
  const lastDone = useRef(done);
  useEffect(() => {
    if (done > lastDone.current && !reduceMotion) {
      spark.value = 0;
      spark.value = withDelay(motion.progress * 0.6, withTiming(1, { duration: MOTION.spark }));
    }
    lastDone.current = done;
  }, [done, reduceMotion, spark]);
  const sparkSize = height * 1.8;
  const sparkStyle = useAnimatedStyle(() => ({
    opacity: spark.value > 0 && spark.value < 1 ? 0.9 * (1 - spark.value) : 0,
    transform: [{ translateX: fill.value - sparkSize / 2 }, { scale: 0.4 + 1.1 * spark.value }],
  }));

  const fillStyle = useAnimatedStyle(() => ({ width: fill.value }));
  const color = tone === 'gold' ? colors.gold : colors.success;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={fr.common.progress(Math.min(done, total), total)}
      accessibilityValue={{ min: 0, max: total, now: Math.min(done, total) }}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.outer, { height }, style]}
    >
      <View style={[styles.track, { height, borderRadius: radius.round }]}>
        <Animated.View style={[styles.fill, { backgroundColor: color, borderRadius: radius.round, minWidth: ratio > 0 ? height : 0 }, fillStyle]}>
          <View style={[styles.shine, { height: Math.max(4, height * 0.28), top: height * 0.18, borderRadius: radius.round }]} />
        </Animated.View>
      </View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.spark,
          { width: sparkSize, height: sparkSize, borderRadius: sparkSize / 2, top: (height - sparkSize) / 2, borderColor: color },
          sparkStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { alignSelf: 'stretch' },
  track: { backgroundColor: colors.surfaceSunk, overflow: 'hidden', alignSelf: 'stretch' },
  spark: { position: 'absolute', left: 0, borderWidth: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  fill: { height: '100%' },
  shine: { position: 'absolute', left: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.35)' },
});
