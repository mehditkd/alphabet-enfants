import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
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
 * visually in a jarring way, and has a light shine so it reads as "glowing".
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

  const fillStyle = useAnimatedStyle(() => ({ width: fill.value }));
  const color = tone === 'gold' ? colors.gold : colors.success;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={fr.common.progress(Math.min(done, total), total)}
      accessibilityValue={{ min: 0, max: total, now: Math.min(done, total) }}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { height, borderRadius: radius.round }, style]}
    >
      <Animated.View style={[styles.fill, { backgroundColor: color, borderRadius: radius.round, minWidth: ratio > 0 ? height : 0 }, fillStyle]}>
        <View style={[styles.shine, { height: Math.max(4, height * 0.28), top: height * 0.18, borderRadius: radius.round }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.surfaceSunk, overflow: 'hidden', alignSelf: 'stretch' },
  fill: { height: '100%' },
  shine: { position: 'absolute', left: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.35)' },
});
