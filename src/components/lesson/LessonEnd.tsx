import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import type { LanternColor } from '../../core/db/repo';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { Icon } from '../Icon';
import { Nour } from '../Nour';
import { Screen } from '../Screen';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';

type Props = {
  stars: number;
  /** Right the first time / total. */
  score?: { correct: number; total: number };
  durationMs?: number;
  streak: number;
  color: LanternColor;
  onContinue: () => void;
};

function Star({ on, index }: { on: boolean; index: number }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion || !on ? 1 : 0);
  useEffect(() => {
    if (!on || reduceMotion) return;
    scale.value = withDelay(500 + index * 450, withSequence(withTiming(1.35, { duration: 220 }), withSpring(1)));
  }, [on, index, reduceMotion, scale]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[styles.star, on ? styles.starOn : styles.starOff, index === 1 && styles.starMiddle, anim]}>
      <Icon name="star" size={index === 1 ? 58 : 46} color={on ? colors.goldInk : colors.disabledInk} />
    </Animated.View>
  );
}

/**
 * End of the lesson: Nour celebrates, the stars light up one by one, one big button.
 * (A20 adds the daily goal and the streak to this screen.)
 */
/** Points of a lesson: 10 for finishing, +1 per right answer the first time. */
export function lessonPoints(correct: number): number {
  return 10 + correct;
}

function Tile({ label, value, tint, dark, index }: { label: string; value: string; tint: string; dark: string; index: number }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(reduce ? 0 : 40);
  const o = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    y.value = withDelay(900 + index * 180, withSpring(0, { damping: 12 }));
    o.value = withDelay(900 + index * 180, withTiming(1, { duration: 250 }));
  }, [index, o, y, reduce]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: o.value }));
  return (
    <Animated.View style={[styles.tile, { backgroundColor: tint, borderColor: tint }, anim]}>
      <AppText variant="caption" bold color={colors.onColor} center>
        {label}
      </AppText>
      <View style={styles.tileInner}>
        <AppText variant="title" bold color={dark} center>
          {value}
        </AppText>
      </View>
    </Animated.View>
  );
}

const mmss = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function LessonEnd({ stars, score, durationMs, streak, color, onContinue }: Props) {
  const t = fr.lessonScreen;
  const pct = score && score.total > 0 ? Math.round((100 * score.correct) / score.total) : 100;
  return (
    <Screen style={styles.root}>
      <View style={styles.center}>
        <Nour mood="celebrate" streak={streak} color={color} size={230} />
      </View>
      <AppText variant="display" center color={colors.goldDark}>
        {stars === 3 ? t.perfect : t.done}
      </AppText>
      <View style={styles.stars} accessible accessibilityLabel={t.stars(stars)}>
        {[0, 1, 2].map((i) => (
          <Star key={i} index={i} on={i < stars} />
        ))}
      </View>
      <View style={styles.tiles}>
        <Tile index={0} label={t.statPoints} value={`+${lessonPoints(score?.correct ?? 0)}`} tint={colors.gold} dark={colors.goldDark} />
        <Tile index={1} label={t.statAccuracy} value={`${pct} %`} tint={colors.success} dark={colors.successDark} />
        {durationMs !== undefined && (
          <Tile index={2} label={t.statTime} value={mmss(durationMs)} tint={colors.primary} dark={colors.primaryDark} />
        )}
      </View>
      <View style={styles.spacer} />
      <BigButton size="big" variant="success" label={t.continue} onPress={onContinue} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { justifyContent: 'center' },
  center: { alignItems: 'center' },
  stars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: space.m, marginVertical: space.m },
  star: { borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', borderWidth: 3, width: 80, height: 80 },
  starMiddle: { width: 100, height: 100, marginBottom: space.m },
  starOn: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  starOff: { backgroundColor: colors.surfaceSunk, borderColor: colors.border },
  spacer: { height: space.m },
  tiles: { flexDirection: 'row', gap: space.s, justifyContent: 'center', marginTop: space.s },
  tile: { flex: 1, maxWidth: 130, borderRadius: radius.m, borderWidth: 3, paddingTop: 4, overflow: 'hidden' },
  tileInner: { backgroundColor: colors.surface, borderRadius: radius.m - 4, paddingVertical: space.m, marginTop: 4 },
});
