import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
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
  BOUNCE_LIFT,
  BOUNCE_SCALE,
  CARD_START_SCALE,
  cardDelay,
  cardEntranceEndsAt,
  entranceCutShort,
  MOTION,
  POP_SPRING,
  shakeOffsets,
} from '../core/motion';
import { fr } from '../i18n/fr';
import { Icon } from './Icon';
import { Sink } from './Sink';
import { ArabicText } from './Typography';
import { CARD_APPEARANCE, colors, isCardPressable, radius, touch, type, type AnswerState } from './theme';

type Props = {
  /** An Arabic letter or syllable to show big. Use `children` for anything else. */
  arabic?: string;
  children?: ReactNode;
  state?: AnswerState;
  onPress?: () => void;
  /** Spoken by screen readers (e.g. the French name of the letter). */
  accessibilityLabel: string;
  /** Square side in dp (min 96). */
  size?: number;
  /** A40b: a wide card (dp) instead of a square, for an answer longer than one letter. */
  width?: number;
  style?: StyleProp<ViewStyle>;
  /** Position among the cards of the exercise: they pop in one after the other. Omit = no entrance. */
  enterIndex?: number;
};

/**
 * A choice in an exercise. Same 3D look as the buttons; colour tells the result:
 * mint with a check when right, soft apricot when "not yet" (never red, never a cross),
 * and the right answer is then shown calmly.
 */
export function AnswerCard({ arabic, children, state = 'idle', onPress, accessibilityLabel, size = 132, width, style, enterIndex }: Props) {
  const a = CARD_APPEARANCE[state];
  const side = Math.max(96, size);
  const pressable = isCardPressable(state) && !!onPress;
  const reduceMotion = useReducedMotion();

  const entering = enterIndex !== undefined && !reduceMotion;
  const scale = useSharedValue(1);
  const shiftX = useSharedValue(0);
  const lift = useSharedValue(0);
  const enter = useSharedValue(entering ? 0 : 1);
  const badgePop = useSharedValue(1);

  // A67: whether the entrance is over. Reanimated hands React the first frame of an animated
  // style (here: transparent and small) and keeps it as the element's props for the whole life
  // of the card; only its own frame updates make the card visible. On the web, the card could
  // therefore stay hidden when those updates did not run or were overwritten (seen when a card
  // went back to idle after « pas encore »). Once the entrance is over, the entrance style is
  // removed altogether: the card's own props then say « fully there » and nothing can hide it.
  const [entered, setEntered] = useState(!entering);

  // Entrance: the cards pop in one after the other when the exercise appears.
  useEffect(() => {
    if (!entering) return;
    enter.value = withDelay(cardDelay(enterIndex), withSpring(1, POP_SPRING));
    const t = setTimeout(() => setEntered(true), cardEntranceEndsAt(enterIndex));
    return () => clearTimeout(t);
    // Only when the card is created.
  }, []);

  // A card the child has already touched never waits for its entrance.
  useEffect(() => {
    if (!entered && entranceCutShort(state)) setEntered(true);
  }, [state, entered]);

  useEffect(() => {
    if (reduceMotion) return;
    if (state === 'correct' || state === 'revealed') {
      // Happy bounce: up and a little bigger, then settle.
      const big = state === 'correct' ? BOUNCE_SCALE : 1.06;
      scale.value = withSequence(withTiming(big, { duration: MOTION.bounce, easing: Easing.out(Easing.quad) }), withSpring(1, POP_SPRING));
      lift.value = withSequence(
        withTiming(-(state === 'correct' ? BOUNCE_LIFT : BOUNCE_LIFT / 2), { duration: MOTION.bounce, easing: Easing.out(Easing.quad) }),
        withSpring(0, POP_SPRING),
      );
    } else if (state === 'notYet') {
      // A small, soft wobble that fades out ("not yet"), not an angry shake.
      shiftX.value = withSequence(...shakeOffsets().map((x) => withTiming(x, { duration: MOTION.shakeSwing })));
    }
    if (state === 'correct' || state === 'notYet') {
      badgePop.value = 0;
      badgePop.value = withDelay(60, withSpring(1, POP_SPRING));
    }
  }, [state, reduceMotion, scale, shiftX, lift, badgePop]);

  const entrance = useAnimatedStyle(() => ({
    opacity: Math.min(1, enter.value * 1.6),
    transform: [{ scale: CARD_START_SCALE + (1 - CARD_START_SCALE) * enter.value }],
  }));
  // Reactions (press, bounce, soft shake): their first frame is the resting card.
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: shiftX.value }, { translateY: lift.value }, { scale: scale.value }],
  }));
  const badgeAnim = useAnimatedStyle(() => ({ transform: [{ scale: badgePop.value }] }));

  const stateLabel =
    state === 'correct' ? fr.answer.correct
    : state === 'notYet' ? fr.answer.notYet
    : state === 'revealed' ? fr.answer.shownAnswer
    : state === 'selected' ? fr.answer.selected
    : undefined;

  return (
    <Animated.View style={[{ width: width ?? side, height: side + touch.edge }, entered ? null : entrance, style]}>
      <Animated.View style={[styles.fill, animated, { opacity: a.opacity }]}>
        <Sink
          accessibilityLabel={stateLabel ? `${accessibilityLabel}, ${stateLabel}` : accessibilityLabel}
          accessibilityState={{ selected: state === 'selected', disabled: !pressable }}
          disabled={!pressable}
          onPressIn={() => {
            if (!reduceMotion) scale.value = withTiming(0.96, { duration: MOTION.pressDown });
          }}
          onPressOut={() => {
            if (!reduceMotion) scale.value = withSpring(1, POP_SPRING);
          }}
          onPress={onPress}
          hitSlop={0}
          edgeColor={colors[a.edge]}
          height={side}
          borderRadius={radius.l}
          faceStyle={[styles.face, { backgroundColor: colors[a.face], borderColor: colors[a.border] }]}
        >
          {arabic != null ? <ArabicText size={cardArabicSize(side)} color={colors[a.ink]}>{arabic}</ArabicText> : children}
          {a.badge && (
            <Animated.View style={[styles.badge, { backgroundColor: colors[a.border] }, badgeAnim]}>
              <Icon name={a.badge} size={a.badge === 'dot' ? 14 : 20} color={colors.onColor} />
            </Animated.View>
          )}
        </Sink>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  face: {
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  badge: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.surface,
  },
});

/** Font size used for Arabic in a card of the given side (exported for layouts). */
export const cardArabicSize = (side: number) => Math.min(type.arabicHero, Math.round(side * 0.55));
