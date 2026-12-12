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
  /** Shown to Grands only (they can read): right the first time / total. */
  score?: { correct: number; total: number };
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
export function LessonEnd({ stars, score, streak, color, onContinue }: Props) {
  const t = fr.lessonScreen;
  return (
    <Screen style={styles.root}>
      <View style={styles.center}>
        <Nour mood="celebrate" streak={streak} color={color} size={230} />
      </View>
      <AppText variant="display" center>
        {t.done}
      </AppText>
      <View style={styles.stars} accessible accessibilityLabel={t.stars(stars)}>
        {[0, 1, 2].map((i) => (
          <Star key={i} index={i} on={i < stars} />
        ))}
      </View>
      {score && score.total > 0 && (
        <AppText variant="body" center color={colors.inkSoft}>
          {t.score(score.correct, score.total)}
        </AppText>
      )}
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
});
