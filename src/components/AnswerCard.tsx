import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { fr } from '../i18n/fr';
import { tapHaptic } from './haptics';
import { Icon } from './Icon';
import { ArabicText } from './Typography';
import { CARD_APPEARANCE, colors, isCardPressable, motion, radius, touch, type, type AnswerState } from './theme';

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
  style?: StyleProp<ViewStyle>;
};

/**
 * A choice in an exercise. Same 3D look as the buttons; colour tells the result:
 * mint with a check when right, soft apricot when "not yet" (never red, never a cross),
 * and the right answer is then shown calmly.
 */
export function AnswerCard({ arabic, children, state = 'idle', onPress, accessibilityLabel, size = 132, style }: Props) {
  const a = CARD_APPEARANCE[state];
  const side = Math.max(96, size);
  const pressable = isCardPressable(state) && !!onPress;
  const reduceMotion = useReducedMotion();

  const scale = useSharedValue(1);
  const shiftX = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    if (state === 'correct' || state === 'revealed') {
      scale.value = withSequence(withTiming(1.08, { duration: motion.feedback }), withSpring(1));
    } else if (state === 'notYet') {
      // A small, soft wobble ("not yet"), not an angry shake.
      shiftX.value = withSequence(
        withTiming(-5, { duration: 70 }),
        withTiming(5, { duration: 110 }),
        withTiming(0, { duration: 80 }),
      );
    }
  }, [state, reduceMotion, scale, shiftX]);

  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: shiftX.value }, { scale: scale.value }] }));

  const stateLabel =
    state === 'correct' ? fr.answer.correct
    : state === 'notYet' ? fr.answer.notYet
    : state === 'revealed' ? fr.answer.shownAnswer
    : state === 'selected' ? fr.answer.selected
    : undefined;

  return (
    <Animated.View style={[{ width: side, height: side + touch.edge, opacity: a.opacity }, animated, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={stateLabel ? `${accessibilityLabel}, ${stateLabel}` : accessibilityLabel}
        accessibilityState={{ selected: state === 'selected', disabled: !pressable }}
        disabled={!pressable}
        onPressIn={() => {
          if (!pressable) return;
          tapHaptic();
          if (!reduceMotion) scale.value = withTiming(0.95, { duration: motion.press });
        }}
        onPressOut={() => {
          if (!reduceMotion) scale.value = withSpring(1);
        }}
        onPress={onPress}
        style={styles.fill}
      >
        {({ pressed }) => {
          const sunk = pressed && pressable;
          return (
            <View style={[styles.edge, { height: side, backgroundColor: colors[a.edge] }]}>
              <View
                style={[
                  styles.face,
                  { height: side, backgroundColor: colors[a.face], borderColor: colors[a.border], top: sunk ? 0 : -touch.edge },
                ]}
              >
                {arabic != null ? <ArabicText size={cardArabicSize(side)} color={colors[a.ink]}>{arabic}</ArabicText> : children}
                {a.badge && (
                  <View style={[styles.badge, { backgroundColor: colors[a.border] }]}>
                    <Icon name={a.badge} size={a.badge === 'dot' ? 14 : 20} color={colors.onColor} />
                  </View>
                )}
              </View>
            </View>
          );
        }}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  edge: { top: touch.edge, borderRadius: radius.l },
  face: {
    borderRadius: radius.l,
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
