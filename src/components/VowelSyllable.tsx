import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { syllableBase, syllableText } from '../core/syllables';
import { colors } from './theme';
import { ArabicText } from './Typography';

type Props = {
  /** Syllable id, e.g. "ba.kasra" (core/syllables.ts). */
  id: string;
  size: number;
  /** Colour of the letter. */
  color?: string;
  /** Colour of the vowel mark (A40c: the mark is what the child must look at). */
  markColor?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * A letter with its short vowel, the mark drawn in its own colour (A40c): the whole syllable in
 * the mark colour, and on top of it the same letter without the mark in the letter colour. A
 * vowel mark has no width of its own, so both line up exactly (same trick as DottedLetter).
 */
export function VowelSyllable({ id, size, color = colors.ink, markColor = colors.plum, style }: Props) {
  return (
    <View style={style}>
      <ArabicText size={size} color={markColor}>
        {syllableText(id)}
      </ArabicText>
      <ArabicText
        size={size}
        color={color}
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no"
        aria-hidden
      >
        {syllableBase(id)}
      </ArabicText>
    </View>
  );
}
