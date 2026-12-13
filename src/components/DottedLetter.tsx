import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { getLetter } from '../core/letters';
import { skeletonOf } from '../core/recognition';
import { colors } from './theme';
import { ArabicText } from './Typography';

type Props = {
  letterId: string;
  size: number;
  /** Colour of the body of the letter. */
  color?: string;
  /** Colour of the dots (find by the dots). */
  dotsColor?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * An isolated letter whose dots are drawn in their own colour (A12): the whole letter in the
 * dots colour, and on top of it the same letter without dots (its Unicode "dotless" twin, same
 * width in Noto Naskh Arabic) in the body colour. A letter without dots is drawn as usual.
 */
export function DottedLetter({ letterId, size, color = colors.ink, dotsColor = colors.dots, style }: Props) {
  const letter = getLetter(letterId);
  const body = skeletonOf(letterId);
  if (!body) {
    return (
      <View style={style}>
        <ArabicText size={size} color={color}>
          {letter.char}
        </ArabicText>
      </View>
    );
  }
  return (
    <View style={style}>
      <ArabicText size={size} color={dotsColor}>
        {letter.char}
      </ArabicText>
      <ArabicText
        size={size}
        color={color}
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no"
        aria-hidden
      >
        {body}
      </ArabicText>
    </View>
  );
}
