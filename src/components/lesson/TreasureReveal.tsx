import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Polygon } from 'react-native-svg';
import { POP_SPRING } from '../../core/motion';
import { treasureName, type Treasure } from '../../core/treasures';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { successHaptic } from '../haptics';
import { Icon } from '../Icon';
import { TreasureArt } from '../house/TreasureArt';
import { Screen } from '../Screen';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';

// A21 — After a lesson that won a treasure (after the stars and the day screens): the new
// treasure comes out of a slowly turning gold sunburst, with a light vibration. Nothing is said
// and no sound is played (A08, rule 10). Two choices: put it in the house now, or later (the
// house button on the path keeps a gold dot until the child has seen it).

/** When the treasure pops and when the buttons come (ms). Reduced motion: all at once. */
export const REVEAL_TIMING = { popAt: 350, buttonsAt: 1100 } as const;

type Props = {
  treasures: readonly Treasure[];
  haptics?: boolean;
  onHouse: () => void;
  onLater: () => void;
};

const t = fr.treasure;

/** Rays of light behind the treasure: a 16-pointed star, turning slowly. */
function Sunburst({ size }: { size: number }) {
  const reduce = useReducedMotion();
  const r = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    r.value = withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(r);
  }, [reduce, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  const pts: string[] = [];
  for (let i = 0; i < 32; i++) {
    const rad = i % 2 === 0 ? 50 : 30;
    const a = (Math.PI * i) / 16 - Math.PI / 2;
    pts.push(`${(50 + rad * Math.cos(a)).toFixed(2)},${(50 + rad * Math.sin(a)).toFixed(2)}`);
  }
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Polygon points={pts.join(' ')} fill={colors.goldSoft} />
      </Svg>
    </Animated.View>
  );
}

function why(tr: Treasure): string {
  return tr.unlock.by === 'stars' ? t.whyStars : t.whyDays(tr.unlock.n);
}

export function TreasureReveal({ treasures, haptics = true, onHouse, onLater }: Props) {
  const reduce = useReducedMotion();
  const pop = useSharedValue(reduce ? 1 : 0);
  const buttons = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      if (haptics) successHaptic();
      return;
    }
    pop.value = withDelay(REVEAL_TIMING.popAt, withSequence(withTiming(1.15, { duration: 260, easing: Easing.out(Easing.back(2)) }), withSpring(1, POP_SPRING)));
    buttons.value = withDelay(REVEAL_TIMING.buttonsAt, withTiming(1, { duration: 240 }));
    const id = setTimeout(() => haptics && successHaptic(), REVEAL_TIMING.popAt + 120);
    return () => clearTimeout(id);
  }, [reduce, haptics, pop, buttons]);
  const popStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, pop.value * 2), transform: [{ scale: pop.value }] }));
  const buttonStyle = useAnimatedStyle(() => ({ opacity: buttons.value, transform: [{ translateY: (1 - buttons.value) * 16 }] }));

  const one = treasures.length === 1;
  const size = one ? 150 : treasures.length === 2 ? 104 : 84;
  const first = treasures[0];
  return (
    <Screen style={styles.root}>
      <AppText variant="display" center color={colors.goldDark} accessibilityRole="header">
        {one ? t.title : t.titleMany(treasures.length)}
      </AppText>
      <View style={styles.stage}>
        <Sunburst size={300} />
        <Animated.View style={[styles.row, popStyle]}>
          {treasures.map((tr) => (
            <View key={tr.id} accessible accessibilityLabel={treasureName(tr)} style={styles.center}>
              <TreasureArt treasure={tr} size={tr.kind === 'lantern' ? size * 0.8 : size} />
            </View>
          ))}
        </Animated.View>
      </View>
      {first && (
        <View style={styles.caption}>
          <AppText variant="title" center>
            {one ? treasureName(first) : treasures.map((x) => treasureName(x)).join(' · ')}
          </AppText>
          <View style={styles.why}>
            <Icon name={first.unlock.by === 'stars' ? 'star' : 'sun'} size={22} color={colors.goldDark} />
            <AppText variant="body" bold color={colors.inkSoft}>
              {why(first)}
            </AppText>
          </View>
        </View>
      )}
      <View style={styles.spacer} />
      <Animated.View style={[styles.buttons, buttonStyle]}>
        <BigButton size="big" variant="gold" label={t.toHouse} icon={<Icon name="house" size={30} color={colors.goldInk} />} onPress={onHouse} />
        <BigButton variant="secondary" label={t.later} onPress={onLater} />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { justifyContent: 'center', gap: space.m },
  center: { alignItems: 'center', justifyContent: 'center' },
  stage: { height: 300, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: space.m },
  caption: { alignItems: 'center', gap: space.xs },
  why: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs, backgroundColor: colors.goldSoft, borderRadius: radius.round,
    paddingHorizontal: space.m, paddingVertical: space.xs,
  },
  spacer: { height: space.s },
  buttons: { gap: space.m },
});
