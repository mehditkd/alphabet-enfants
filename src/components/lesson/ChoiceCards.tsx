import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { getLetter } from '../../core/letters';
import { AnswerCard, cardArabicSize } from '../AnswerCard';
import { DottedLetter } from '../DottedLetter';
import { space, type AnswerState } from '../theme';
import { Guided } from './GuideLight';

type Props = {
  choices: readonly string[];
  /** State of each card (letter id → state). */
  stateOf: (letterId: string) => AnswerState;
  onPress: (letterId: string) => void;
  /** Max width of the area (dp). */
  maxWidth?: number;
  /** Max card side (dp): smaller on short screens. */
  maxSide?: number;
  /** Draw the dots of the letters in their own colour (find by the dots, A12). */
  dotted?: boolean;
  /** A16 tutorial: Nour's light shows this card. */
  guide?: string;
  /** Makes the light come again (a touch elsewhere). */
  guideKey?: number;
  /** A40c: what a card shows when the choices are not letters (syllables, Latin sounds). */
  cardFor?: (id: string, side: number) => { label: string; content: ReactNode };
};

/**
 * The answer cards of an exercise: 2–3 cards on one row, 4 cards in a 2 × 2 grid.
 * Cards are drawn in the reading order of Arabic (first choice on the right) and pop in in that
 * order when the exercise appears (A09b).
 */
export function ChoiceCards({ choices, stateOf, onPress, maxWidth = 560, maxSide = 156, dotted = false, guide, guideKey, cardFor }: Props) {
  const { width } = useWindowDimensions();
  const area = Math.min(width - space.m * 2, maxWidth);
  const perRow = choices.length === 4 ? 2 : choices.length;
  const side = Math.floor(Math.min(maxSide, (area - space.m * (perRow - 1)) / perRow));
  const rows = choices.length === 4 ? [choices.slice(0, 2), choices.slice(2)] : [choices];
  return (
    <View style={styles.root}>
      {rows.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((id, j) => {
            const custom = cardFor?.(id, side);
            return (
            <Guided key={id} active={guide === id} replayKey={guideKey}>
            <AnswerCard
              arabic={custom || dotted ? undefined : getLetter(id).char}
              size={side}
              state={stateOf(id)}
              accessibilityLabel={custom ? custom.label : getLetter(id).nameFr}
              onPress={() => onPress(id)}
              enterIndex={i * perRow + j}
            >
              {custom ? custom.content : dotted ? <DottedLetter letterId={id} size={cardArabicSize(side)} /> : undefined}
            </AnswerCard>
            </Guided>
            );
          })}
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
