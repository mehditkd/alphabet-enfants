import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { LessonStatus } from '../core/curriculum';
import { getLetter } from '../core/letters';
import type { NodeGlyph } from '../core/path';
import { Icon } from './Icon';
import { colors, motion, radius, touch } from './theme';
import { ArabicText } from './Typography';

/** Unit colours on the path, alternating (both pass contrast with white, see theme tests). */
export const PATH_TINTS = [
  { face: colors.primary, edge: colors.primaryDark },
  { face: colors.teal, edge: colors.tealDark },
] as const;

export function pathTint(tint: number) {
  return PATH_TINTS[tint % PATH_TINTS.length];
}

type Props = {
  status: LessonStatus;
  glyph: NodeGlyph;
  stars: number;
  tint: number;
  selected: boolean;
  size?: number;
  accessibilityLabel: string;
  onPress: () => void;
};

function appearance(status: LessonStatus, tint: number) {
  switch (status) {
    case 'done':
      return { face: colors.gold, edge: colors.goldDark, ink: colors.goldInk };
    case 'locked':
      return { face: colors.locked, edge: colors.borderStrong, ink: colors.disabledInk };
    default:
      return { ...pathTint(tint), ink: colors.onColor };
  }
}

function Glyph({ glyph, color, size }: { glyph: NodeGlyph; color: string; size: number }) {
  switch (glyph.kind) {
    case 'letter':
      return (
        <ArabicText size={size * 0.46} bold color={color} style={{ lineHeight: size * 0.9 }}>
          {getLetter(glyph.letterId).char}
        </ArabicText>
      );
    case 'practice':
      return <Icon name="star" size={size * 0.46} color={color} />;
    case 'review':
      return <Icon name="review" size={size * 0.46} color={color} />;
    case 'assemble':
      return <Icon name="assemble" size={size * 0.5} color={color} />;
  }
}

/**
 * One round lesson on the path: chunky 3D button like the rest of the app. The current lesson
 * breathes (halo + small hop) so a child who cannot read knows where to touch.
 */
export function PathNode({ status, glyph, stars, tint, selected, size = touch.big, accessibilityLabel, onPress }: Props) {
  const a = appearance(status, tint);
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  const hop = useSharedValue(0);
  const isCurrent = status === 'current';

  useEffect(() => {
    if (isCurrent && !reduceMotion) {
      pulse.value = 0;
      pulse.value = withRepeat(withTiming(1, { duration: motion.pulse * 1.4, easing: Easing.out(Easing.quad) }), -1, false);
      hop.value = withRepeat(
        withSequence(
          withTiming(-6, { duration: 380, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 380, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 900 }),
        ),
        -1,
        false,
      );
    } else {
      cancelAnimation(pulse);
      cancelAnimation(hop);
      pulse.value = 0;
      hop.value = 0;
    }
  }, [isCurrent, reduceMotion, pulse, hop]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: isCurrent ? 0.5 * (1 - pulse.value) : 0,
    transform: [{ scale: 1 + 0.55 * pulse.value }],
  }));
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));

  return (
    <View style={{ alignItems: 'center' }}>
      <Animated.View style={[{ width: size + 16, height: size + touch.edge + 16, alignItems: 'center', justifyContent: 'center' }, hopStyle]}>
        {isCurrent && (
          <Animated.View
            pointerEvents="none"
            style={[styles.halo, { width: size, height: size, backgroundColor: a.face, top: 8 }, haloStyle]}
          />
        )}
        {selected && <View pointerEvents="none" style={[styles.ring, { width: size + 16, height: size + 16, borderColor: a.face }]} />}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ disabled: status === 'locked', selected }}
          onPress={onPress}
          hitSlop={10}
          style={{ width: size, height: size + touch.edge }}
        >
          {({ pressed }) => (
            <View style={[styles.round, { width: size, height: size, backgroundColor: a.edge, top: touch.edge }]}>
              <View style={[styles.round, styles.face, { width: size, height: size, backgroundColor: a.face, top: pressed ? 0 : -touch.edge }]}>
                <Glyph glyph={glyph} color={a.ink} size={size} />
                {status === 'locked' && (
                  <View style={styles.lockBadge}>
                    <Icon name="lock" size={18} color={colors.disabledInk} />
                  </View>
                )}
              </View>
            </View>
          )}
        </Pressable>
      </Animated.View>
      {status === 'done' || stars > 0 ? (
        <View style={styles.stars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[0, 1, 2].map((i) => (
            <Icon key={i} name="star" size={18} color={i < stars ? colors.gold : colors.surfaceSunk} />
          ))}
        </View>
      ) : (
        <View style={styles.starsSpace} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  round: { borderRadius: radius.round },
  face: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', borderRadius: radius.round },
  ring: { position: 'absolute', top: 0, borderRadius: radius.round, borderWidth: 4 },
  lockBadge: {
    position: 'absolute', bottom: 6, right: 6, width: 26, height: 26, borderRadius: 13,
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  stars: { flexDirection: 'row', gap: 2, height: 20, marginTop: 2 },
  starsSpace: { height: 22 },
});
