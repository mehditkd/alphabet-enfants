import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type Insets, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { duration, MOTION, pressOffset, PRESS_SPRING } from '../core/motion';
import { tapHaptic } from './haptics';
import { touch } from './theme';

type Props = {
  children: ReactNode;
  onPress?: () => void;
  /** Extra work when the finger lands / lifts (the haptic is already handled here). */
  onPressIn?: () => void;
  onPressOut?: () => void;
  disabled?: boolean;
  /** Colour of the 3D edge under the face. */
  edgeColor: string;
  /** Height of the edge (dp): how far the face sinks. */
  edge?: number;
  /** Height of the face (dp). */
  height: number;
  borderRadius: number;
  /** Style of the face (background, border, layout of the content). */
  faceStyle?: StyleProp<ViewStyle>;
  /** Style of the outer touch area (width, alignment, margins). */
  style?: StyleProp<ViewStyle>;
  hitSlop?: number | Insets;
  haptic?: boolean;
  accessibilityRole?: 'button';
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityState?: { disabled?: boolean; selected?: boolean };
};

/**
 * The Duolingo press (A09b): a thick face sitting on a darker edge; the finger pushes the face
 * down onto the edge and it springs back up when released. Used by every button and card so a
 * child feels the press even without sound. Instant when "réduire les animations" is on.
 */
export function Sink({
  children, onPress, onPressIn, onPressOut, disabled, edgeColor, edge = touch.edge, height, borderRadius,
  faceStyle, style, hitSlop = 8, haptic = true, accessibilityRole = 'button', accessibilityLabel,
  accessibilityHint, accessibilityState,
}: Props) {
  const reduceMotion = useReducedMotion();
  const y = useSharedValue(0);

  // A face that becomes disabled while pressed (e.g. answer locked) goes back up.
  useEffect(() => {
    if (disabled) y.value = 0;
  }, [disabled, y]);

  const down = () => {
    if (disabled) return;
    if (haptic) tapHaptic();
    const to = pressOffset(true, edge);
    y.value = reduceMotion ? to : withTiming(to, { duration: duration(MOTION.pressDown, false), easing: Easing.out(Easing.quad) });
    onPressIn?.();
  };
  const up = () => {
    y.value = reduceMotion ? 0 : withSpring(0, PRESS_SPRING);
    onPressOut?.();
  };

  const faceAnim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, ...accessibilityState }}
      disabled={disabled}
      onPressIn={down}
      onPressOut={up}
      onPress={onPress}
      hitSlop={hitSlop}
      style={[{ height: height + edge }, style]}
    >
      <View style={[styles.edge, { top: edge, height, borderRadius, backgroundColor: edgeColor }]}>
        <Animated.View style={[styles.face, { top: -edge, height, borderRadius }, faceStyle, faceAnim]}>{children}</Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { alignSelf: 'stretch' },
  face: { alignItems: 'center', justifyContent: 'center' },
});
