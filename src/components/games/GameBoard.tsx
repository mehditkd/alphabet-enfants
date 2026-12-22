// A61 — shows the game of a step (games.ts) and reports its result to the lesson screen.

import { DotsGame, HuntGame, OddGame, YesNoGame } from './TapGames';
import { FlashGame, MatchGame, MemoryGame, NameChoiceGame, SameDiffGame } from './ListenGames';
import { SpeakGame } from './SpeakGame';
import type { GameProps } from './shared';

export type { GameOutcome } from './shared';

type Props = GameProps & {
  /** Letters taught when the lesson starts (flash challenge cards). */
  known: readonly string[];
  /** Best flash score of this child. */
  flashBest: number;
  onFlashBest: (n: number) => void;
  /** Setting « Je vérifie la prononciation ». */
  adultChecks: boolean;
};

export function GameBoard(p: Props) {
  switch (p.step.kind) {
    case 'hunt':
      return <HuntGame {...p} />;
    case 'yes-no':
      return <YesNoGame {...p} />;
    case 'odd-one-out':
      return <OddGame {...p} />;
    case 'dots':
      return <DotsGame {...p} />;
    case 'memory':
      return <MemoryGame {...p} />;
    case 'same-diff':
      return <SameDiffGame {...p} />;
    case 'name-choice':
      return <NameChoiceGame {...p} />;
    case 'match':
      return <MatchGame {...p} />;
    case 'flash':
      return <FlashGame {...p} best={p.flashBest} onBest={p.onFlashBest} />;
    case 'repeat':
    case 'say-sound':
      return <SpeakGame {...p} />;
    default:
      return null;
  }
}
