import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { MOTION, shakeOffsets } from '../core/motion';
import Svg, { G, Rect } from 'react-native-svg';
import { ringProgress, type UnitStatus } from '../core/path';
import { Icon } from './Icon';
import { pathTint } from './PathNode';
import { colors, radius, space, touch } from './theme';
import { AppText, ArabicText } from './Typography';

// Unit banner on the path (A09a, Duolingo-style): a thick coloured band, a new colour for each
// unit, with a faint geometric pattern, the unit's letters and a small progress bar.

type Props = {
  /** « Partie 1 · Unité 2 » (written small above the title). */
  kicker: string;
  title: string;
  /** Arabic letters of the unit (already joined), or undefined when not shown. */
  letters?: string;
  status: UnitStatus;
  done: number;
  total: number;
  tint: number;
  accessibilityLabel: string;
  /** Spoken by screen readers after the label: what touching the banner does. */
  accessibilityHint?: string;
  /** Each new value makes the banner wobble softly once (touching a locked unit, A19). */
  wobble?: number;
  onPressIn?: () => void;
  onPress: () => void;
};

const EDGE = 6;

/** Faint eight-pointed stars on the right of the band: a tile pattern, never a living being. */
function Pattern({ color }: { color: string }) {
  const stars: [number, number, number][] = [
    [18, 22, 13],
    [52, 58, 17],
    [86, 18, 11],
    [96, 74, 15],
    [130, 38, 19],
    [26, 92, 10],
  ];
  return (
    <Svg width={150} height={110} viewBox="0 0 150 110" style={styles.pattern} pointerEvents="none">
      {stars.map(([x, y, r]) => (
        <G key={`${x}-${y}`}>
          <Rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={2} fill="none" stroke={color} strokeWidth={3} />
          <Rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={2} fill="none" stroke={color} strokeWidth={3} transform={`rotate(45 ${x} ${y})`} />
        </G>
      ))}
    </Svg>
  );
}

export const UnitBanner = memo(function UnitBanner({
  kicker, title, letters, status, done, total, tint, accessibilityLabel, accessibilityHint, wobble = 0, onPressIn, onPress,
}: Props) {
  const reduceMotion = useReducedMotion();
  const shiftX = useSharedValue(0);
  useEffect(() => {
    if (wobble === 0) return;
    // A small soft wobble, like a « not yet » answer card: never an angry shake.
    const steps = shakeOffsets(reduceMotion, 6);
    if (steps.length > 0) shiftX.value = withSequence(...steps.map((x) => withTiming(x, { duration: MOTION.shakeSwing })));
  }, [wobble, reduceMotion, shiftX]);
  const wobbleStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shiftX.value }] }));
  const locked = status === 'locked';
  const t = pathTint(tint);
  const face = locked ? colors.surfaceSunk : t.face;
  const edge = locked ? colors.border : t.edge;
  const ink = locked ? colors.disabledInk : colors.onColor;
  const progress = ringProgress(done, total);
  return (
    <Animated.View style={[styles.wrap, wobbleStyle]}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      // A51: a closed unit still answers a touch (A19: back to the lesson to play), so it is not
      // announced « disabled »; its label already says « pas encore ouverte ».
      onPressIn={onPressIn}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View style={[styles.edge, { backgroundColor: edge }]}>
          <View style={[styles.face, { backgroundColor: face, transform: [{ translateY: pressed ? 0 : -EDGE }] }]}>
            <Pattern color={locked ? colors.border : 'rgba(255,255,255,0.14)'} />
            <View style={styles.text}>
              <View style={styles.headRow}>
                <View style={{ flex: 1 }}>
                  <AppText variant="caption" bold color={ink} style={styles.kicker} numberOfLines={1}>
                    {kicker}
                  </AppText>
                  <AppText variant="title" color={ink} numberOfLines={2} style={styles.title}>
                    {title}
                  </AppText>
                </View>
                {status === 'done' && (
                  <View style={styles.badge}>
                    <Icon name="check" size={24} color={colors.success} />
                  </View>
                )}
                {locked && <Icon name="lock" size={26} color={colors.disabledInk} />}
              </View>
              {(letters !== undefined || (!locked && status !== 'done')) && (
                <View style={styles.footRow}>
                  {!locked && status !== 'done' ? (
                    <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                      <View style={[styles.barFill, { width: `${Math.max(progress * 100, progress > 0 ? 8 : 0)}%` }]} />
                    </View>
                  ) : (
                    <View style={{ flex: 1 }} />
                  )}
                  {letters !== undefined && (
                    <View style={[styles.chip, locked && styles.chipLocked]}>
                      <ArabicText size={30} color={ink} style={styles.letters} numberOfLines={1}>
                        {letters}
                      </ArabicText>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      )}
    </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  wrap: { marginTop: space.l, marginBottom: space.l },
  edge: { borderRadius: radius.m, marginTop: EDGE },
  face: {
    flexDirection: 'row', alignItems: 'center', gap: space.m, overflow: 'hidden',
    borderRadius: radius.m, paddingHorizontal: space.m, paddingVertical: space.m - 2, minHeight: touch.big + 16,
  },
  pattern: { position: 'absolute', right: -10, top: -8 },
  text: { flex: 1, gap: space.xs },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  footRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 44 },
  kicker: { textTransform: 'uppercase', letterSpacing: 0.8, opacity: 0.85 },
  title: { fontSize: 24, lineHeight: 30 },
  bar: { flex: 1, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.28)', overflow: 'hidden' },
  barFill: { height: 12, borderRadius: 6, backgroundColor: colors.onColor },
  chip: {
    minWidth: 56, paddingHorizontal: space.m, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', height: 48,
    backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)',
  },
  chipLocked: { backgroundColor: 'transparent', borderColor: colors.border },
  letters: { writingDirection: 'rtl', lineHeight: 50, marginTop: -4 },
  badge: {
    width: 40, height: 40, borderRadius: radius.round, backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
});
