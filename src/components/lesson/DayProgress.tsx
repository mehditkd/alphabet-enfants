import { useEffect, useRef } from 'react';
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
import {
  DAY_TIMING,
  dayButtonAt,
  dayTitleKey,
  goalStarAt,
  type DayCelebration,
  type WeekDay,
} from '../../core/dayProgress';
import type { LanternColor } from '../../core/db/repo';
import { POP_SPRING } from '../../core/motion';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { tapHaptic } from '../haptics';
import { Icon } from '../Icon';
import { Nour } from '../Nour';
import { Screen } from '../Screen';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';
import { useElapsed } from './LessonEnd';

type Props = {
  celebration: DayCelebration;
  week: readonly WeekDay[];
  color: LanternColor;
  haptics?: boolean;
  onContinue: () => void;
};

const t = fr.day;

/** Scales up then settles, once, `delay` ms after the screen appears (or never if reduced). */
function usePop(active: boolean, delay: number) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (!active || reduce) return;
    s.value = withDelay(delay, withSequence(withTiming(1.3, { duration: 160, easing: Easing.out(Easing.quad) }), withSpring(1, POP_SPRING)));
  }, [active, delay, reduce, s]);
  return useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
}

/** The streak number: shows `from`, then flips to `to` with a pop. */
function StreakCount({ c, elapsed }: { c: DayCelebration; elapsed: number }) {
  const reduce = useReducedMotion();
  const changed = c.streakUp && c.from !== c.to;
  const shown = changed && !reduce && elapsed < DAY_TIMING.streakAt ? c.from : c.to;
  const pop = usePop(changed, DAY_TIMING.streakAt);
  return (
    <View style={styles.count} accessible accessibilityLabel={t.streakLabel(c.to)}>
      <Animated.View style={pop}>
        <AppText bold color={colors.goldDark} style={styles.countNumber}>
          {String(shown)}
        </AppText>
      </Animated.View>
      <AppText variant="body" bold color={colors.inkSoft}>
        {t.days(shown)}
      </AppText>
    </View>
  );
}

function DayDot({ d, elapsed }: { d: WeekDay; elapsed: number }) {
  const reduce = useReducedMotion();
  // Today's circle is still « to do » until it pops gold.
  const lit = d.state === 'done' && (!d.fresh || reduce || elapsed >= DAY_TIMING.todayAt);
  const pop = usePop(d.fresh, DAY_TIMING.todayAt);
  const look = lit
    ? styles.dotDone
    : d.state === 'paused'
      ? styles.dotPaused
      : d.isToday
        ? styles.dotToday
        : d.state === 'future'
          ? styles.dotFuture
          : styles.dotRest;
  const state = lit ? 'done' : d.fresh ? 'today' : d.state;
  return (
    <View style={styles.dayCol} accessible accessibilityLabel={`${t.weekdayNames[d.weekday]}, ${t.dayState[state]}`}>
      <AppText variant="caption" bold color={d.isToday ? colors.ink : colors.inkSoft}>
        {t.weekdays[d.weekday]}
      </AppText>
      <Animated.View style={[styles.dot, look, pop]}>
        {lit && <Icon name="star" size={24} color={colors.goldInk} />}
        {!lit && d.state === 'paused' && <Icon name="moon" size={20} color={colors.ocean} />}
      </Animated.View>
    </View>
  );
}

function GoalStar({ index, c, elapsed }: { index: number; c: DayCelebration; elapsed: number }) {
  const reduce = useReducedMotion();
  const fresh = index >= c.goalBefore && index < c.goalAfter;
  const at = goalStarAt(index - c.goalBefore, reduce);
  const on = index < c.goalBefore || (fresh && elapsed >= at);
  const pop = usePop(fresh, at);
  return (
    <Animated.View style={[styles.goalStar, on ? styles.goalStarOn : styles.goalStarOff, pop]}>
      <Icon name="star" size={40} color={on ? colors.goldInk : colors.disabledInk} />
    </Animated.View>
  );
}

/**
 * A20 — after the lesson end screen: what the lesson did for the day. Nour shines brighter as
 * the streak grows, today's circle lights up in the week, the goal stars fill one by one.
 * Nothing is spoken (A08) and no sound is played (rule 10): only light, movement and a light
 * vibration. Missed days are quiet circles, never a failure mark.
 */
export function DayProgress({ celebration: c, week, color, haptics = true, onContinue }: Props) {
  const reduce = useReducedMotion();
  const { height } = useWindowDimensions();
  const until = dayButtonAt(c, reduce);
  const elapsed = useElapsed(until);
  const ready = elapsed >= until;
  const grown = !c.streakUp || reduce || elapsed >= DAY_TIMING.streakAt;
  const left = c.goal - c.goalAfter;

  // A light tap on each pop (streak, today, each new star).
  const moments = useRef<number[]>([]);
  if (moments.current.length === 0) {
    const m: number[] = [];
    if (c.streakUp) m.push(DAY_TIMING.streakAt, DAY_TIMING.todayAt);
    for (let k = 0; k < c.goalAfter - c.goalBefore; k++) m.push(goalStarAt(k));
    moments.current = m;
  }
  const tapped = useRef(0);
  useEffect(() => {
    if (reduce || !haptics) return;
    const due = moments.current.filter((m) => elapsed >= m).length;
    if (due > tapped.current) {
      tapped.current = due;
      tapHaptic();
    }
  }, [elapsed, reduce, haptics]);

  const button = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (ready && !reduce) button.value = withTiming(1, { duration: 220 });
  }, [ready, reduce, button]);
  const buttonAnim = useAnimatedStyle(() => ({ opacity: button.value, transform: [{ translateY: (1 - button.value) * 16 }] }));

  return (
    <Screen style={styles.root}>
      <AppText variant="display" center color={colors.goldDark} accessibilityRole="header">
        {t.title[dayTitleKey(c)]}
      </AppText>
      <View style={styles.hero}>
        <Nour
          mood={grown && c.streakUp ? 'celebrate' : 'success'}
          playKey={grown ? 1 : 0}
          streak={grown ? c.to : c.from}
          color={color}
          size={height < 760 ? 150 : 190}
        />
        <StreakCount c={c} elapsed={elapsed} />
      </View>

      <View style={styles.card}>
        <AppText variant="caption" bold color={colors.inkSoft}>
          {t.week}
        </AppText>
        <View style={styles.week}>
          {week.map((d) => (
            <DayDot key={d.day} d={d} elapsed={elapsed} />
          ))}
        </View>
      </View>

      <View style={[styles.card, c.goalAfter >= c.goal && styles.cardGold]} accessible accessibilityLabel={t.goalLabel(c.goalAfter, c.goal)}>
        <AppText variant="caption" bold color={c.goalAfter >= c.goal ? colors.goldInk : colors.inkSoft}>
          {t.goal}
        </AppText>
        <View style={styles.goalRow}>
          {Array.from({ length: c.goal }, (_, i) => (
            <GoalStar key={i} index={i} c={c} elapsed={elapsed} />
          ))}
        </View>
        <AppText variant="body" bold center color={c.goalAfter >= c.goal ? colors.goldInk : colors.ink}>
          {left > 0 ? t.goalLeft(left) : t.goalDone}
        </AppText>
      </View>

      <View style={styles.spacer} />
      <Animated.View style={buttonAnim} pointerEvents={ready ? 'auto' : 'none'}>
        <BigButton size="big" variant="success" label={t.continue} onPress={onContinue} disabled={!ready} />
      </Animated.View>
    </Screen>
  );
}

const DOT = 40;

const styles = StyleSheet.create({
  root: { justifyContent: 'center', gap: space.s },
  hero: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s },
  count: { alignItems: 'center', minWidth: 96 },
  countNumber: { fontSize: 72, lineHeight: 84, fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 2, borderBottomWidth: 5, borderRadius: radius.m,
    paddingHorizontal: space.m, paddingVertical: space.s, alignItems: 'center', gap: space.xs,
  },
  cardGold: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  week: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  dayCol: { alignItems: 'center', gap: 4, minWidth: DOT },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  dotDone: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  dotPaused: { backgroundColor: colors.oceanSoft, borderColor: colors.ocean },
  dotToday: { backgroundColor: colors.surface, borderColor: colors.gold, borderStyle: 'dashed' },
  dotRest: { backgroundColor: colors.surfaceSunk, borderColor: colors.surfaceSunk },
  dotFuture: { backgroundColor: colors.surface, borderColor: colors.border },
  goalRow: { flexDirection: 'row', gap: space.m, justifyContent: 'center', marginVertical: space.xs },
  goalStar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  goalStarOn: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  goalStarOff: { backgroundColor: colors.surfaceSunk, borderColor: colors.border },
  spacer: { height: space.xs },
});
