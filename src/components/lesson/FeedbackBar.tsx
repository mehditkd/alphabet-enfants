import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { MOTION, POP_SPRING } from '../../core/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLetter } from '../../core/letters';
import { getOpening, letterNamesFr, openingText } from '../../core/openings';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { DottedLetter } from '../DottedLetter';
import { Icon } from '../Icon';
import { Guided } from './GuideLight';
import { colors, radius, space } from '../theme';
import { AppText, ArabicText, QuranText } from '../Typography';

type Props = {
  correct: boolean;
  /** What is written (the praise or the calm correction just said). */
  message: string;
  /** After a mistake: the right letter, shown with its name. */
  answerId?: string;
  /** A40c: after a mistake, the right answer when it is not a letter (a syllable and its sound). */
  answer?: { content: ReactNode; caption: string; label: string };
  /** Draw the answer's dots in their own colour (find by the dots, A12). */
  dotted?: boolean;
  /** A short written explanation under the message (Grands, e.g. the dots of the right letter). */
  hint?: string;
  /** Match the forms: the forms of the right letter, the one asked marked (A12). */
  forms?: readonly { pos: string; text: string; asked: boolean }[];
  /** A40b: the opening of the exercise (id), shown with its letters one by one. */
  opening?: string;
  onContinue: () => void;
  /** A16 tutorial: Nour's light shows « Continuer ». */
  guide?: boolean;
};

/**
 * Slides up from the bottom after "Vérifier": mint when right, soft apricot when "not yet"
 * (never red, never a cross), with the big "Continuer" button in the same place as "Vérifier".
 */
export function FeedbackBar({ correct, message, answerId, answer, dotted, hint, forms, opening, onContinue, guide }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const y = useSharedValue(reduceMotion ? 0 : 160);
  const pop = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    y.value = withTiming(0, { duration: MOTION.sheetIn, easing: Easing.out(Easing.cubic) });
    // The round badge (check or dot) pops once the banner is up.
    pop.value = withDelay(MOTION.sheetIn * 0.6, withSpring(1, POP_SPRING));
  }, [y, pop, reduceMotion]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const popAnim = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  const bg = correct ? colors.successSoft : colors.gentleSoft;
  const ink = correct ? colors.successDark : colors.gentleDark;
  const letter = answerId && !answer ? getLetter(answerId) : undefined;

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.root, { backgroundColor: bg, borderTopColor: correct ? colors.success : colors.gentle, paddingBottom: insets.bottom + space.m }, anim]}
    >
      <View style={styles.inner}>
        <View style={styles.head}>
          <Animated.View style={[styles.badge, { backgroundColor: correct ? colors.success : colors.gentle }, popAnim]}>
            <Icon name={correct ? 'check' : 'dot'} size={correct ? 30 : 18} color={colors.onColor} />
          </Animated.View>
          <View style={styles.message}>
            <AppText variant="title" color={correct ? colors.successDark : colors.ink}>
              {message}
            </AppText>
            {hint ? (
              <AppText variant="caption" bold color={colors.ink}>
                {hint}
              </AppText>
            ) : null}
          </View>
          {letter && (
            <View style={styles.answer} accessible accessibilityLabel={`${fr.answer.shownAnswer} : ${letter.nameFr}`}>
              {dotted ? <DottedLetter letterId={letter.id} size={44} /> : <ArabicText size={44}>{letter.char}</ArabicText>}
              <AppText variant="caption" bold color={ink}>
                {letter.nameFr}
              </AppText>
            </View>
          )}
          {answer && !correct && (
            <View style={styles.answer} accessible accessibilityLabel={`${fr.answer.shownAnswer} : ${answer.label}`}>
              {answer.content}
              <AppText variant="caption" bold color={ink}>
                {answer.caption}
              </AppText>
            </View>
          )}
        </View>
        {forms && (
          <View style={styles.strip} accessible accessibilityLabel={fr.recognition.formsTitle}>
            {forms.map((f) => (
              <View key={f.pos} style={[styles.stripCell, f.asked && styles.stripAsked]}>
                <ArabicText size={34}>{f.text}</ArabicText>
              </View>
            ))}
          </View>
        )}
        {opening && <OpeningStrip id={opening} />}
        <Guided active={!!guide} x={0.84} y={0.7}>
          <BigButton size="big" variant={correct ? 'success' : 'primary'} label={fr.lessonScreen.continue} onPress={onContinue} />
        </Guided>
      </View>
    </Animated.View>
  );
}

/** A40b: the opening as written in the mushaf (official text), then its letters one by one. */
function OpeningStrip({ id }: { id: string }) {
  const o = getOpening(id);
  return (
    <View style={styles.strip} accessible accessibilityLabel={letterNamesFr(o.letters)}>
      <View style={[styles.stripCell, styles.stripAsked]}>
        <QuranText size={36} style={{ lineHeight: 60 }} numberOfLines={1}>
          {openingText(o.ref)}
        </QuranText>
      </View>
      {o.letters.map((l, i) => (
        <View key={i} style={styles.stripCell}>
          <ArabicText size={30}>{getLetter(l).char}</ArabicText>
        </View>
      ))}
    </View>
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
  strip: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: space.s, justifyContent: 'center', alignItems: 'center' },
  stripCell: {
    minWidth: 60, paddingHorizontal: space.s, borderRadius: radius.m, backgroundColor: colors.surface,
    borderWidth: 2, borderColor: colors.border, alignItems: 'center',
  },
  stripAsked: { borderColor: colors.gold, backgroundColor: colors.goldSoft, borderWidth: 3 },
  answer: {
    alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.m,
    paddingHorizontal: space.m, borderWidth: 2, borderColor: colors.success,
  },
});
