// A61 — the touch games: hunt, yes/no, odd one out, dots. Each one is played to the end, then
// reports the letters missed (empty = right the first time) to the lesson (gameDone).

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getLetter } from '../../core/letters';
import { skeletonOf } from '../../core/recognition';
import { huntDone, yesNoAnswer } from '../../core/games';
import { letterName } from '../../core/phrases';
import { playSound } from '../../sound';
import { AnswerCard, cardArabicSize } from '../AnswerCard';
import { DottedLetter } from '../DottedLetter';
import { gentleHaptic, tapHaptic } from '../haptics';
import { SpeakerButton } from '../SpeakerButton';
import { colors, space, type AnswerState } from '../theme';
import { ArabicText } from '../Typography';
import { Counter, Grid, RoundChoice, gameText, useCellSide, type GameProps } from './shared';

const NEXT_MS = 650;

function useLater() {
  const ts = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => ts.current.forEach(clearTimeout), []);
  return (ms: number, f: () => void) => {
    ts.current.push(setTimeout(f, ms));
  };
}

function SpeakerRow({ p }: { p: GameProps }) {
  return (
    <View style={styles.speakerRow}>
      <SpeakerButton onPress={p.onSpeaker} speaking={p.speaking} invite={p.invite} />
    </View>
  );
}

// --- Chasse à la lettre --------------------------------------------------------------------

export function HuntGame(p: GameProps) {
  const cells = p.step.letters ?? [];
  const perRow = 3;
  const side = useCellSide(perRow, p.compact ? 110 : 130);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<number | null>(null);
  const missed = useRef<string[]>([]);
  const later = useLater();
  const done = useRef(false);

  const press = (i: number) => {
    if (done.current || found.has(i)) return;
    if (cells[i] === p.step.target) {
      const f = new Set(found).add(i);
      setFound(f);
      if (p.haptics) tapHaptic();
      if (huntDone(cells, p.step.target, f)) {
        done.current = true;
        later(450, () => p.onDone({ missed: missed.current }));
      } else playSound('correct');
    } else {
      setWrong(i);
      if (!missed.current.includes(cells[i])) missed.current.push(cells[i]);
      playSound('wrong');
      if (p.haptics) gentleHaptic();
      later(600, () => setWrong(null));
    }
  };
  const total = cells.filter((c) => c === p.step.target).length;
  return (
    <View style={styles.col}>
      <SpeakerRow p={p} />
      <Grid perRow={perRow}>
        {cells.map((c, i) => (
          <AnswerCard
            key={i}
            arabic={getLetter(c).char}
            size={side}
            state={found.has(i) ? 'correct' : wrong === i ? 'notYet' : 'idle'}
            accessibilityLabel={getLetter(c).nameFr}
            onPress={() => press(i)}
            enterIndex={i}
          />
        ))}
      </Grid>
      <Counter text={gameText.found(found.size, total)} />
    </View>
  );
}

// --- Oui ou non ----------------------------------------------------------------------------

export function YesNoGame(p: GameProps) {
  const seq = p.step.letters ?? [];
  const [i, setI] = useState(0);
  const [shown, setShown] = useState<{ ok: boolean; given: boolean } | null>(null);
  const missed = useRef<string[]>([]);
  const later = useLater();
  const side = useCellSide(1, p.compact ? 170 : 210);
  const letter = seq[Math.min(i, seq.length - 1)];

  const press = (yes: boolean) => {
    if (shown || i >= seq.length) return;
    const ok = yesNoAnswer(letter, p.step.target) === yes;
    setShown({ ok, given: yes });
    if (ok) {
      playSound('correct');
      if (p.haptics) tapHaptic();
    } else {
      playSound('wrong');
      if (p.haptics) gentleHaptic();
      if (!missed.current.includes(letter)) missed.current.push(letter);
    }
    later(ok ? NEXT_MS : 1100, () => {
      setShown(null);
      if (i + 1 >= seq.length) p.onDone({ missed: missed.current });
      else setI(i + 1);
    });
  };
  const cardState: AnswerState = shown ? (shown.ok ? 'correct' : 'notYet') : 'idle';
  const expectedYes = letter === p.step.target;
  return (
    <View style={styles.col}>
      <SpeakerRow p={p} />
      <AnswerCard key={i} arabic={getLetter(letter).char} size={side} state={cardState} accessibilityLabel={getLetter(letter).nameFr} enterIndex={0} />
      <View style={styles.choices}>
        <RoundChoice
          label={gameText.yes}
          icon="check"
          tone="success"
          onPress={() => press(true)}
          disabled={!!shown}
          highlight={shown && expectedYes ? 'correct' : shown && shown.given && !shown.ok ? 'notYet' : undefined}
        />
        <RoundChoice
          label={gameText.no}
          icon="cross"
          tone="primary"
          onPress={() => press(false)}
          disabled={!!shown}
          highlight={shown && !expectedYes ? 'correct' : shown && !shown.given && !shown.ok ? 'notYet' : undefined}
        />
      </View>
      <Counter text={gameText.round(Math.min(i + 1, seq.length), seq.length)} />
    </View>
  );
}

// --- L'intrus ------------------------------------------------------------------------------

export function OddGame(p: GameProps) {
  const cells = p.step.letters ?? [];
  const oddAt = p.step.index ?? 0;
  const side = useCellSide(2, p.compact ? 130 : 160);
  const [picked, setPicked] = useState<number | null>(null);
  const later = useLater();

  const press = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === oddAt;
    playSound(ok ? 'correct' : 'wrong');
    if (p.haptics) (ok ? tapHaptic : gentleHaptic)();
    later(ok ? 500 : 1200, () => p.onDone({ missed: ok ? [] : [cells[oddAt]] }));
  };
  const stateOf = (i: number): AnswerState => {
    if (picked === null) return 'idle';
    if (i === oddAt) return picked === i ? 'correct' : 'revealed';
    return picked === i ? 'notYet' : 'dimmed';
  };
  return (
    <View style={styles.col}>
      <SpeakerRow p={p} />
      <Grid perRow={2}>
        {cells.map((c, i) => (
          <AnswerCard key={i} arabic={getLetter(c).char} size={side} state={stateOf(i)} accessibilityLabel={getLetter(c).nameFr} onPress={() => press(i)} enterIndex={i} />
        ))}
      </Grid>
    </View>
  );
}

// --- Les points ----------------------------------------------------------------------------

/** Only the dots of a letter: the letter in the dots colour, its dotless body painted over in the card colour. */
function DotsOnly({ id, size, bg = colors.surface }: { id: string; size: number; bg?: string }) {
  const body = skeletonOf(id);
  return (
    <View>
      <ArabicText size={size} color={colors.dots}>
        {getLetter(id).char}
      </ArabicText>
      {body && (
        // The shadow in the same colour hides the thin outline left by anti-aliasing.
        <ArabicText size={size} color={bg} style={[StyleSheet.absoluteFill, { textShadowColor: bg, textShadowRadius: 2, textShadowOffset: { width: 0, height: 0 } }]}>
          {body}
        </ArabicText>
      )}
    </View>
  );
}

export function DotsGame(p: GameProps) {
  const options = p.step.letters ?? [];
  const target = p.step.target;
  const big = useCellSide(1, p.compact ? 160 : 200);
  const perRow = options.length === 4 ? 2 : options.length;
  const side = useCellSide(perRow, p.compact ? 100 : 120);
  const [wrong, setWrong] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const missed = useRef<string[]>([]);
  const later = useLater();
  const body = skeletonOf(target) ?? getLetter(target).char;

  const press = (id: string) => {
    if (solved || wrong) return;
    if (id === target) {
      setSolved(true);
      playSound('correct');
      if (p.haptics) tapHaptic();
      p.say([letterName(target)]);
      later(900, () => p.onDone({ missed: missed.current }));
    } else {
      setWrong(id);
      if (!missed.current.includes(id)) missed.current.push(id);
      playSound('wrong');
      if (p.haptics) gentleHaptic();
      later(650, () => setWrong(null));
    }
  };
  return (
    <View style={styles.col}>
      <SpeakerRow p={p} />
      <AnswerCard arabic={solved ? undefined : body} size={big} state={solved ? 'correct' : 'idle'} accessibilityLabel={getLetter(target).nameFr}>
        {solved ? <DottedLetter letterId={target} size={cardArabicSize(big)} color={colors.ink} /> : undefined}
      </AnswerCard>
      <Grid perRow={perRow}>
        {options.map((id, i) => (
          <AnswerCard
            key={id}
            size={side}
            state={solved ? (id === target ? 'correct' : 'dimmed') : wrong === id ? 'notYet' : 'idle'}
            accessibilityLabel={gameText.dotsOption(i + 1)}
            onPress={() => press(id)}
            enterIndex={i}
          >
            <DotsOnly id={id} size={cardArabicSize(side)} bg={solved && id === target ? colors.successSoft : wrong === id ? colors.gentleSoft : colors.surface} />
          </AnswerCard>
        ))}
      </Grid>
    </View>
  );
}

const styles = StyleSheet.create({
  col: { gap: space.l, alignItems: 'center' },
  speakerRow: { alignItems: 'center' },
  choices: { flexDirection: 'row', gap: space.l, justifyContent: 'center' },
});
