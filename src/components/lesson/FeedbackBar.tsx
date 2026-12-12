import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLetter } from '../../core/letters';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { Icon } from '../Icon';
import { colors, motion, radius, space } from '../theme';
import { AppText, ArabicText } from '../Typography';

type Props = {
  correct: boolean;
  /** What is written (the praise or the calm correction just said). */
  message: string;
  /** After a mistake: the right letter, shown with its name. */
  answerId?: string;
  onContinue: () => void;
};

/**
 * Slides up from the bottom after "Vérifier": mint when right, soft apricot when "not yet"
 * (never red, never a cross), with the big "Continuer" button in the same place as "Vérifier".
 */
export function FeedbackBar({ correct, message, answerId, onContinue }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const y = useSharedValue(reduceMotion ? 0 : 160);
  useEffect(() => {
    y.value = withTiming(0, { duration: motion.feedback + 60, easing: Easing.out(Easing.cubic) });
  }, [y]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  const bg = correct ? colors.successSoft : colors.gentleSoft;
  const ink = correct ? colors.successDark : colors.gentleDark;
  const letter = answerId ? getLetter(answerId) : undefined;

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.root, { backgroundColor: bg, borderTopColor: correct ? colors.success : colors.gentle, paddingBottom: insets.bottom + space.m }, anim]}
    >
      <View style={styles.inner}>
        <View style={styles.head}>
          <View style={[styles.badge, { backgroundColor: correct ? colors.success : colors.gentle }]}>
            <Icon name={correct ? 'check' : 'dot'} size={correct ? 30 : 18} color={colors.onColor} />
          </View>
          <AppText variant="title" color={correct ? colors.successDark : colors.ink} style={styles.message}>
            {message}
          </AppText>
          {letter && (
            <View style={styles.answer} accessible accessibilityLabel={`${fr.answer.shownAnswer} : ${letter.nameFr}`}>
              <ArabicText size={44}>{letter.char}</ArabicText>
              <AppText variant="caption" bold color={ink}>
                {letter.nameFr}
              </AppText>
            </View>
          )}
        </View>
        <BigButton size="big" variant={correct ? 'success' : 'primary'} label={fr.lessonScreen.continue} onPress={onContinue} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    borderTopWidth: 3, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l,
    paddingTop: space.m, paddingHorizontal: space.m,
  },
  inner: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: space.m },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64 },
  badge: { width: 48, height: 48, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  message: { flex: 1 },
  answer: {
    alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.m,
    paddingHorizontal: space.m, borderWidth: 2, borderColor: colors.success,
  },
});
