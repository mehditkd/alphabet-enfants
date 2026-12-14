import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { MOTION, POP_SPRING } from '../../core/motion';
import type { LanternColor } from '../../core/db/repo';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { Nour } from '../Nour';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';

type Props = { color: LanternColor; onStay: () => void; onQuit: () => void };

/**
 * "On s'arrête ?" — asked before leaving a lesson, so a child who touched the back arrow by
 * mistake loses nothing. Staying is the big button; touching outside also stays.
 */
export function QuitSheet({ color, onStay, onQuit }: Props) {
  const t = fr.lessonScreen;
  const reduceMotion = useReducedMotion();
  const shade = useSharedValue(reduceMotion ? 1 : 0);
  const rise = useSharedValue(reduceMotion ? 0 : 60);
  useEffect(() => {
    if (reduceMotion) return;
    shade.value = withTiming(1, { duration: MOTION.sheetIn * 0.6, easing: Easing.out(Easing.quad) });
    rise.value = withSpring(0, POP_SPRING);
  }, [reduceMotion, shade, rise]);
  const shadeAnim = useAnimatedStyle(() => ({ opacity: shade.value }));
  const sheetAnim = useAnimatedStyle(() => ({ opacity: shade.value, transform: [{ translateY: rise.value }] }));
  return (
    <Animated.View style={[styles.backdrop, shadeAnim]}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={t.keepGoing} onPress={onStay} />
      <Animated.View style={[styles.sheet, sheetAnim]} accessibilityViewIsModal>
        <Nour size={130} color={color} mood="gentle" />
        <AppText variant="title" center>
          {t.quitTitle}
        </AppText>
        <BigButton size="big" label={t.keepGoing} onPress={onStay} />
        <BigButton label={t.stop} variant="secondary" onPress={onQuit} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(34,35,79,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.m,
  },
  sheet: {
    width: '100%', maxWidth: 420, alignItems: 'center', gap: space.m,
    backgroundColor: colors.background, borderRadius: radius.l, padding: space.l,
    borderWidth: 3, borderColor: colors.border,
  },
});
