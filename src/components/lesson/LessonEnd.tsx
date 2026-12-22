import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { LanternColor } from '../../core/db/repo';
import {
  countAt,
  countsDone,
  endButtonAt,
  endTiles,
  endTitleKey,
  formatDuration,
  lessonPoints,
  accuracy,
  starDelay,
  tileDelay,
  type EndTileKind,
} from '../../core/lessonScreens';
import { getLetter } from '../../core/letters';
import { POP_SPRING } from '../../core/motion';
import { grewWith, nourStage, stageScale } from '../../core/nour';
import { LightBurst } from './LightBurst';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { tapHaptic } from '../haptics';
import { Icon } from '../Icon';
import { Nour } from '../Nour';
import { Screen } from '../Screen';
import { colors, radius, space } from '../theme';
import { AppText, ArabicText } from '../Typography';

// Kept for older imports: the rule now lives in src/core/lessonScreens.ts.
export { lessonPoints };

type Props = {
  stars: number;
  /** Right the first time / total. */
  score?: { correct: number; total: number };
  durationMs?: number;
  streak: number;
  color: LanternColor;
  /** Letters met for the first time in this lesson (shown as earned tiles). */
  learned?: readonly string[];
  /** Vibrate lightly when each tile has finished counting (parent setting). */
  haptics?: boolean;
  /** A64: lessons finished, this one included (Nour grows with them). */
  lessonsDone?: number;
  onContinue: () => void;
};

const TINTS: Record<EndTileKind, { tint: string; dark: string }> = {
  points: { tint: colors.gold, dark: colors.goldDark },
  accuracy: { tint: colors.success, dark: colors.successDark },
  time: { tint: colors.primary, dark: colors.primaryDark },
};

/** Milliseconds since the screen appeared, refreshed every frame until `until`. */
export function useElapsed(until: number): number {
  const [elapsed, setElapsed] = useState(until <= 0 ? until : 0);
  useEffect(() => {
    if (until <= 0) return;
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const e = Date.now() - start;
      setElapsed(Math.min(e, until));
      if (e < until) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [until]);
  return elapsed;
}

function Star({ on, index }: { on: boolean; index: number }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion || !on ? 1 : 0);
  const turn = useSharedValue(reduceMotion || !on ? 0 : -40);
  useEffect(() => {
    if (!on || reduceMotion) return;
    const d = starDelay(index);
    scale.value = withDelay(d, withSequence(withTiming(1.35, { duration: 220 }), withSpring(1)));
    turn.value = withDelay(d, withSpring(0, POP_SPRING));
  }, [on, index, reduceMotion, scale, turn]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }, { rotate: `${turn.value}deg` }] }));
  return (
    <Animated.View style={[styles.star, on ? styles.starOn : styles.starOff, index === 1 && styles.starMiddle, anim]}>
      <Icon name="star" size={index === 1 ? 58 : 46} color={on ? colors.goldInk : colors.disabledInk} />
    </Animated.View>
  );
}

/** A tile that rises, counts its number up from 0, then pops once on its value. */
function Tile({ label, shown, done, kind, index }: { label: string; shown: string; done: boolean; kind: EndTileKind; index: number }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(reduce ? 0 : 40);
  const o = useSharedValue(reduce ? 1 : 0);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    const d = tileDelay(index);
    y.value = withDelay(d, withSpring(0, { damping: 12 }));
    o.value = withDelay(d, withTiming(1, { duration: 220 }));
  }, [index, o, y, reduce]);
  useEffect(() => {
    if (!done || reduce) return;
    pop.value = withSequence(withTiming(1.1, { duration: 120, easing: Easing.out(Easing.quad) }), withSpring(1, POP_SPRING));
  }, [done, reduce, pop]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { scale: pop.value }], opacity: o.value }));
  const { tint, dark } = TINTS[kind];
  return (
    <Animated.View style={[styles.tile, { backgroundColor: tint, borderColor: tint }, anim]}>
      <AppText variant="caption" bold color={kind === 'points' ? colors.goldInk : colors.onColor} center>
        {label}
      </AppText>
      <View style={styles.tileInner}>
        <AppText variant="title" bold color={dark} center style={styles.number}>
          {shown}
        </AppText>
      </View>
    </Animated.View>
  );
}

/** A letter learned in this lesson, like a little earned card. */
function Learned({ letters }: { letters: readonly string[] }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : 0.5);
  const o = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    s.value = withDelay(starDelay(3), withSpring(1, POP_SPRING));
    o.value = withDelay(starDelay(3), withTiming(1, { duration: 200 }));
  }, [reduce, s, o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  const t = fr.lessonScreen;
  return (
    <Animated.View style={[styles.learned, anim]} accessible accessibilityLabel={`${t.learned(letters.length)} : ${letters.map((id) => getLetter(id).nameFr).join(', ')}`}>
      <AppText variant="caption" bold color={colors.goldInk}>
        {t.learned(letters.length)}
      </AppText>
      <View style={styles.learnedRow}>
        {letters.map((id) => (
          <View key={id} style={styles.learnedTile}>
            <ArabicText size={52} style={{ lineHeight: 80 }}>
              {getLetter(id).char}
            </ArabicText>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

/**
 * End of the lesson (A09c, « comme Duolingo »): Nour celebrates, the stars light up one by one,
 * then three tiles rise and count their numbers up (points, accuracy, time), each popping on
 * its value with a light vibration — never a sound. The big button appears once everything is
 * counted (under 3 s), so a child does not skip the reward by tapping too early.
 * The daily goal and the streak come on the next screen (A20, DayProgress).
 */
export function LessonEnd({ stars, score, durationMs, streak, color, learned = [], haptics = true, lessonsDone, onContinue }: Props) {
  const t = fr.lessonScreen;
  const reduce = useReducedMotion();
  const { height } = useWindowDimensions();
  const compact = height < 760 || learned.length > 0;
  const tiles = endTiles({ correct: score?.correct ?? 0, total: score?.total ?? 0, durationMs: durationMs ?? 0 }).filter(
    (x) => x.kind !== 'time' || durationMs !== undefined,
  );
  const until = endButtonAt(tiles.length, reduce);
  const elapsed = useElapsed(until);
  const buttonReady = elapsed >= until;

  // One light tap when each tile reaches its value.
  const tapped = useRef(0);
  useEffect(() => {
    if (reduce || !haptics) return;
    const done = tiles.filter((x, i) => countAt(elapsed, x.target, tileDelay(i)) >= x.target && elapsed >= tileDelay(i)).length;
    if (done > tapped.current) {
      tapped.current = done;
      tapHaptic();
    }
  }, [elapsed, reduce, haptics, tiles]);

  const button = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (buttonReady && !reduce) button.value = withTiming(1, { duration: 220 });
  }, [buttonReady, reduce, button]);
  const buttonAnim = useAnimatedStyle(() => ({ opacity: button.value, transform: [{ translateY: (1 - button.value) * 16 }] }));

  const pct = accuracy(score?.correct ?? 0, score?.total ?? 0);
  const perfect = (score?.total ?? 0) > 0 && score?.correct === score?.total;
  const grew = lessonsDone !== undefined && grewWith(lessonsDone);
  const summary = t.summary(lessonPoints(score?.correct ?? 0), pct, formatDuration(durationMs ?? 0));

  return (
    <Screen style={styles.root}>
      <View style={styles.center}>
        <Nour mood="celebrate" streak={streak} color={color} size={Math.round((compact ? 170 : 230) * stageScale(nourStage(lessonsDone ?? 0)))} />
        {/* A64: a burst of light; bigger when Nour grows or the lesson is without a mistake */}
        <LightBurst big={grew || perfect} />
      </View>
      {(grew || perfect) && (
        <View style={styles.ribbons}>
          {perfect && (
            <View style={[styles.ribbon, styles.ribbonGold]}>
              <Icon name="star" size={22} color={colors.goldInk} />
              <AppText variant="body" bold color={colors.goldInk}>{t.perfectRibbon}</AppText>
            </View>
          )}
          {grew && (
            <View style={[styles.ribbon, styles.ribbonGrow]}>
              <AppText variant="body" bold color={colors.onColor}>{t.nourGrew}</AppText>
            </View>
          )}
        </View>
      )}
      <AppText variant="display" center color={colors.goldDark} accessibilityRole="header">
        {t[endTitleKey(stars)]}
      </AppText>
      <View style={styles.stars} accessible accessibilityLabel={t.stars(stars)}>
        {[0, 1, 2].map((i) => (
          <Star key={i} index={i} on={i < stars} />
        ))}
      </View>
      {learned.length > 0 && <Learned letters={learned} />}
      <View style={styles.tiles} accessible accessibilityLabel={summary}>
        {tiles.map((x, i) => {
          const n = countAt(elapsed, x.target, tileDelay(i, reduce), reduce ? 0 : undefined);
          const done = countsDone(elapsed, i + 1, reduce) || (n >= x.target && elapsed >= tileDelay(i, reduce));
          const label = x.kind === 'points' ? t.statPoints : x.kind === 'accuracy' ? t.statAccuracy : t.statTime;
          return <Tile key={x.kind} index={i} kind={x.kind} label={label} shown={x.format(n)} done={done} />;
        })}
      </View>
      <View style={styles.spacer} />
      <Animated.View style={buttonAnim} pointerEvents={buttonReady ? 'auto' : 'none'}>
        <BigButton size="big" variant="success" label={t.continue} onPress={onContinue} disabled={!buttonReady} />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { justifyContent: 'center' },
  center: { alignItems: 'center' },
  ribbons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  ribbon: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.m, paddingVertical: space.xs, borderRadius: radius.round, borderWidth: 2 },
  ribbonGold: { backgroundColor: colors.goldSoft, borderColor: colors.goldDark },
  ribbonGrow: { backgroundColor: colors.success, borderColor: colors.successDark },
  stars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: space.m, marginVertical: space.s },
  star: { borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', borderWidth: 3, width: 80, height: 80 },
  starMiddle: { width: 100, height: 100, marginBottom: space.m },
  starOn: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  starOff: { backgroundColor: colors.surfaceSunk, borderColor: colors.border },
  learned: {
    alignSelf: 'center', alignItems: 'center', gap: space.xs, backgroundColor: colors.goldSoft, borderColor: colors.gold,
    borderWidth: 3, borderRadius: radius.m, paddingHorizontal: space.m, paddingVertical: space.s,
  },
  learnedRow: { flexDirection: 'row-reverse', gap: space.s },
  learnedTile: {
    width: 76, height: 76, borderRadius: radius.s, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.goldDark,
    alignItems: 'center', justifyContent: 'center',
  },
  spacer: { height: space.s },
  tiles: { flexDirection: 'row', gap: space.s, justifyContent: 'center', marginTop: space.s },
  tile: { flex: 1, maxWidth: 130, borderRadius: radius.m, borderWidth: 3, paddingTop: 4, overflow: 'hidden' },
  tileInner: { backgroundColor: colors.surface, borderRadius: radius.m - 4, paddingVertical: space.m, marginTop: 4 },
  number: { fontVariant: ['tabular-nums'] },
});
