import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { getLetter } from '../../core/letters';
import { AnswerCard } from '../AnswerCard';
import { space, type AnswerState } from '../theme';

type Props = {
  choices: readonly string[];
  /** State of each card (letter id → state). */
  stateOf: (letterId: string) => AnswerState;
  onPress: (letterId: string) => void;
  /** Max width of the area (dp). */
  maxWidth?: number;
  /** Max card side (dp): smaller on short screens. */
  maxSide?: number;
};

/**
 * The answer cards of an exercise: 2–3 cards on one row, 4 cards in a 2 × 2 grid.
 * Cards are drawn in the reading order of Arabic (first choice on the right) and pop in in that
 * order when the exercise appears (A09b).
 */
export function ChoiceCards({ choices, stateOf, onPress, maxWidth = 560, maxSide = 156 }: Props) {
  const { width } = useWindowDimensions();
  const area = Math.min(width - space.m * 2, maxWidth);
  const perRow = choices.length === 4 ? 2 : choices.length;
  const side = Math.floor(Math.min(maxSide, (area - space.m * (perRow - 1)) / perRow));
  const rows = choices.length === 4 ? [choices.slice(0, 2), choices.slice(2)] : [choices];
  return (
    <View style={styles.root}>
      {rows.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((id, j) => (
            <AnswerCard
              key={id}
              arabic={getLetter(id).char}
              size={side}
              state={stateOf(id)}
              accessibilityLabel={getLetter(id).nameFr}
              onPress={() => onPress(id)}
              enterIndex={i * perRow + j}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.m, alignItems: 'center' },
  // Right to left, like the letters themselves.
  row: { flexDirection: 'row-reverse', gap: space.m, justifyContent: 'center' },
});
