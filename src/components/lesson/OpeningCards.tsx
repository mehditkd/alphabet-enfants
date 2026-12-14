import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { getLetter } from '../../core/letters';
import { getOpening, letterNamesFr, openingText } from '../../core/openings';
import { AnswerCard } from '../AnswerCard';
import { CARD_APPEARANCE, colors, space, type AnswerState } from '../theme';
import { ArabicText, QuranText } from '../Typography';

type Props = {
  /** Opening ids ("2-1"). */
  choices: readonly string[];
  /**
   * `letters`: the letters of each opening one by one (read-opening: the child reads the
   * official opening above and finds its letters); `quran`: the official openings (find-opening).
   */
  show: 'letters' | 'quran';
  stateOf: (id: string) => AnswerState;
  onPress: (id: string) => void;
  /** Card height (dp): smaller on short screens. */
  height?: number;
};

/**
 * A40b: the answers of the section 3 exercises, one wide card per row (an opening has up to 5
 * letters: too long for the square letter cards). They pop in one after the other.
 */
export function OpeningCards({ choices, show, stateOf, onPress, height = 104 }: Props) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - space.m * 2, 420);
  return (
    <View style={styles.root}>
      {choices.map((id, i) => {
        const o = getOpening(id);
        const state = stateOf(id);
        const ink = colors[CARD_APPEARANCE[state].ink];
        return (
          <AnswerCard key={id} size={height} width={cardWidth} state={state} accessibilityLabel={letterNamesFr(o.letters)} onPress={() => onPress(id)} enterIndex={i}>
            {show === 'letters' ? (
              // Letters from letters.ts, one by one, right to left: not Quran text.
              <View style={styles.letters}>
                {o.letters.map((l, j) => (
                  <ArabicText key={j} size={Math.round(height * (o.letters.length > 4 ? 0.4 : 0.48))} color={ink}>
                    {getLetter(l).char}
                  </ArabicText>
                ))}
              </View>
            ) : (
              <QuranText size={Math.round(height * 0.5)} color={ink} style={{ lineHeight: Math.round(height * 0.9) }} numberOfLines={1}>
                {openingText(o.ref)}
              </QuranText>
            )}
          </AnswerCard>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.m, alignItems: 'center' },
  letters: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.l },
});
