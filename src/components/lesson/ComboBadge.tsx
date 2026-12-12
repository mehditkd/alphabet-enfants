import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming, withDelay } from 'react-native-reanimated';
import { fr } from '../../i18n/fr';
import { Icon } from '../Icon';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';

/** « 3 d'affilée ! » — pops in gold above the result banner, like Duolingo's combo. Visual only. */
export function ComboBadge({ count }: { count: number }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : 0);
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduce) s.value = withSequence(withSpring(1.15, { damping: 8 }), withSpring(1));
    o.value = withDelay(1400, withTiming(0, { duration: 400 }));
  }, [reduce, s, o]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: '-4deg' }], opacity: o.value }));
  return (
    <Animated.View pointerEvents="none" style={[styles.root, anim]}>
      <Icon name="star" size={28} color={colors.goldInk} />
      <AppText variant="title" color={colors.goldInk}>
        {fr.lessonScreen.combo(count)}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute', alignSelf: 'center', bottom: 230, flexDirection: 'row', alignItems: 'center', gap: space.s,
    backgroundColor: colors.gold, borderColor: colors.goldDark, borderWidth: 3, borderBottomWidth: 6,
    borderRadius: radius.round, paddingHorizontal: space.l, paddingVertical: space.s,
  },
});
