import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { fr } from '../i18n/fr';
import { tapHaptic } from './haptics';
import { Icon } from './Icon';
import { colors, motion, radius, touch } from './theme';

type Props = {
  onPress: () => void;
  /** True while the instruction is being said: the waves move and a halo breathes. */
  speaking?: boolean;
  /** Gently invites the child to press (e.g. at the start of an exercise). */
  invite?: boolean;
  size?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Round "listen again" button present on every exercise screen. Children who cannot
 * read rely on it, so it is big, blue, always in the same place, and shows when it talks.
 * The sound itself comes from the Voice interface (task A03), not from this component.
 */
export function SpeakerButton({ onPress, speaking = false, invite = false, size = touch.speaker, style, accessibilityLabel = fr.common.replayInstruction }: Props) {
  const reduceMotion = useReducedMotion();
  const halo = useSharedValue(0);
  const [waves, setWaves] = useState(2);

  // Halo: breathes while speaking or inviting.
  useEffect(() => {
    if ((speaking || invite) && !reduceMotion) {
      halo.value = 0;
      halo.value = withRepeat(withTiming(1, { duration: motion.pulse, easing: Easing.out(Easing.quad) }), -1, false);
    } else {
      cancelAnimation(halo);
      halo.value = withTiming(0, { duration: motion.feedback });
    }
  }, [speaking, invite, reduceMotion, halo]);

  // Waves: 0 → 1 → 2 while speaking.
  useEffect(() => {
    if (!speaking || reduceMotion) {
      setWaves(2);
      return;
    }
    let n = 0;
    const id = setInterval(() => {
      n = (n + 1) % 3;
      setWaves(n);
    }, 280);
    return () => clearInterval(id);
  }, [speaking, reduceMotion]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - halo.value),
    transform: [{ scale: 1 + 0.45 * halo.value }],
  }));

  return (
    <View style={[{ width: size, height: size + touch.edge }, style]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.halo, { width: size, height: size, borderRadius: radius.round }, haloStyle]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPressIn={tapHaptic}
        onPress={onPress}
        hitSlop={12}
        style={styles.fill}
      >
        {({ pressed }) => (
          <View style={[styles.edge, { width: size, height: size, borderRadius: radius.round }]}>
            <View
              style={[
                styles.face,
                { width: size, height: size, borderRadius: radius.round, top: pressed ? 0 : -touch.edge },
              ]}
            >
              <Icon name="speaker" size={size * 0.5} color={colors.onColor} waves={waves} />
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  halo: { position: 'absolute', top: 0, left: 0, backgroundColor: colors.primary },
  edge: { top: touch.edge, backgroundColor: colors.primaryDark },
  face: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
