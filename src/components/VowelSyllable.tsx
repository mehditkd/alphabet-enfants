import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { syllableOverlay, syllableText } from '../core/syllables';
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
 * A tanwin (A40d) works the same; for a madd (A40e) the madd letter is coloured too.
 */
export function VowelSyllable({ id, size, color = colors.ink, markColor = colors.plum, style }: Props) {
  // A40e: for a madd, the madd letter stays coloured with the vowel (laid out, not drawn on top).
  const { ink, hidden } = syllableOverlay(id);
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
        {ink}
        {hidden !== '' && <Text style={styles.hidden}>{hidden}</Text>}
      </ArabicText>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { color: 'transparent' },
});
