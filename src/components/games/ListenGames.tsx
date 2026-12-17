// A61 — the listening games: memory (letter ↔ sound), same or different, flash challenge.

import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { seededRandom } from '../../core/curriculum';
import { FLASH_GOOD, FLASH_SECONDS, flashCards, isPair, parseCard, sameDiffAnswer } from '../../core/games';
import { getLetter } from '../../core/letters';
import { letterName, letterSound } from '../../core/phrases';
import { playSound } from '../../sound';
import { AnswerCard, cardArabicSize } from '../AnswerCard';
import { BigButton } from '../BigButton';
import { gentleHaptic, tapHaptic } from '../haptics';
import { Icon } from '../Icon';
import { SpeakerButton } from '../SpeakerButton';
import { colors, radius, space, type AnswerState } from '../theme';
import { AppText, ArabicText } from '../Typography';
import { Counter, Grid, RoundChoice, gameText, useCellSide, type GameProps } from './shared';

function useLater() {
  const ts = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => ts.current.forEach(clearTimeout), []);
  return (ms: number, f: () => void) => {
    ts.current.push(setTimeout(f, ms));
  };
}

// --- Mémory --------------------------------------------------------------------------------

export function MemoryGame(p: GameProps) {
  const deck = p.step.deck ?? [];
  const perRow = deck.length >= 8 ? 4 : 3;
  const side = useCellSide(perRow, p.compact ? 100 : 120);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrongPair, setWrongPair] = useState(false);
  const mismatches = useRef(0);
  const later = useLater();

  const press = (i: number) => {
    if (wrongPair || matched.has(i) || open.includes(i) || open.length >= 2) return;
    const c = parseCard(deck[i]);
    if (c.face === 'sound') p.say([letterSound(c.id)]);
    if (p.haptics) tapHaptic();
    const now = [...open, i];
    setOpen(now);
    if (now.length < 2) return;
    const [a, b] = now;
    if (isPair(deck[a], deck[b])) {
      const m = new Set(matched).add(a).add(b);
      later(350, () => {
        setMatched(m);
        setOpen([]);
        if (m.size === deck.length) {
          // A few misses are part of the game; many mean the sounds are not known yet (« à valider »).
          const target = p.step.target;
          later(500, () => p.onDone({ missed: mismatches.current > deck.length / 2 ? [target] : [] }));
        } else playSound('correct');
      });
    } else {
      mismatches.current += 1;
      setWrongPair(true);
      later(450, () => playSound('wrong'));
      later(1300, () => {
        setOpen([]);
        setWrongPair(false);
      });
    }
  };

  const face = (i: number) => {
    const c = parseCard(deck[i]);
    if (!matched.has(i) && !open.includes(i)) return <Icon name="dot" size={Math.round(side * 0.28)} color={colors.borderStrong} />;
    return c.face === 'letter'
      ? <ArabicText size={cardArabicSize(side)}>{getLetter(c.id).char}</ArabicText>
      : <Icon name="speaker" size={Math.round(side * 0.42)} color={colors.primary} />;
  };
  const stateOf = (i: number): AnswerState => (matched.has(i) ? 'correct' : open.includes(i) ? (wrongPair ? 'notYet' : 'selected') : 'idle');
  return (
    <View style={styles.col}>
      <Grid perRow={perRow}>
        {deck.map((d, i) => {
          const c = parseCard(d);
          const shownFace = matched.has(i) || open.includes(i);
          return (
            <AnswerCard
              key={i}
              size={side}
              state={stateOf(i)}
              accessibilityLabel={!shownFace ? gameText.hidden : c.face === 'letter' ? gameText.cardLetter(getLetter(c.id).nameFr) : gameText.cardSound}
              onPress={() => press(i)}
              enterIndex={i}
            >
              {face(i)}
            </AnswerCard>
          );
        })}
      </Grid>
      <Counter text={gameText.found(matched.size / 2, deck.length / 2)} />
    </View>
  );
}

// --- Pareil ou différent ------------------------------------------------------------------

export function SameDiffGame(p: GameProps) {
  const [a, b] = p.step.letters ?? [p.step.target, p.step.target];
  const expected = sameDiffAnswer([a, b]);
  const [given, setGiven] = useState<'same' | 'diff' | null>(null);
  const later = useLater();
  const press = (g: 'same' | 'diff') => {
    if (given) return;
    setGiven(g);
    const ok = g === expected;
    playSound(ok ? 'correct' : 'wrong');
    if (p.haptics) (ok ? tapHaptic : gentleHaptic)();
    if (!ok) later(400, () => p.say([letterSound(a), letterSound(b)]));
    later(ok ? 600 : 2200, () => p.onDone({ missed: ok ? [] : [b === p.step.target ? a : b] }));
  };
  const hl = (g: 'same' | 'diff') => (!given ? undefined : g === expected ? 'correct' : g === given ? 'notYet' : undefined);
  return (
    <View style={styles.col}>
      <View style={styles.pairRow}>
        <View style={styles.listen}>
          <SpeakerButton onPress={() => p.say([letterSound(a)])} accessibilityLabel={gameText.listenA} invite={p.invite} />
          <AppText variant="caption" color={colors.inkSoft}>1</AppText>
        </View>
        <View style={styles.listen}>
          <SpeakerButton onPress={() => p.say([letterSound(b)])} accessibilityLabel={gameText.listenB} />
          <AppText variant="caption" color={colors.inkSoft}>2</AppText>
        </View>
      </View>
      {given && (
        <View style={styles.pairRow}>
          <ArabicText size={56}>{getLetter(a).char}</ArabicText>
          <ArabicText size={56}>{getLetter(b).char}</ArabicText>
        </View>
      )}
      <View style={styles.pairRow}>
        <RoundChoice label={gameText.same} icon="check" tone="success" onPress={() => press('same')} disabled={!!given} highlight={hl('same')} />
        <RoundChoice label={gameText.diff} icon="cross" tone="primary" onPress={() => press('diff')} disabled={!!given} highlight={hl('diff')} />
      </View>
    </View>
  );
}

// --- Défi éclair ---------------------------------------------------------------------------

type FlashProps = GameProps & { best: number; onBest: (n: number) => void; known: readonly string[] };

export function FlashGame(p: FlashProps) {
  const targets = p.step.letters ?? [p.step.target];
  const [phase, setPhase] = useState<'ready' | 'play' | 'end'>('ready');
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(FLASH_SECONDS);
  const [wrong, setWrong] = useState<string | null>(null);
  const [newBest, setNewBest] = useState(false);
  const later = useLater();
  const side = useCellSide(3, p.compact ? 110 : 130);
  const target = targets[round % targets.length];
  const cards = useMemo(() => flashCards(target, p.known, seededRandom(round + 11)), [target, round, p.known]);
  const scoreRef = useRef(0);

  useEffect(() => {
    if (phase !== 'play') return;
    const started = Date.now();
    const iv = setInterval(() => {
      const l = Math.max(0, FLASH_SECONDS - Math.floor((Date.now() - started) / 1000));
      setLeft(l);
      if (l === 0) {
        clearInterval(iv);
        setPhase('end');
      }
    }, 250);
    return () => clearInterval(iv);
  }, [phase]);

  useEffect(() => {
    if (phase === 'play') p.say([letterName(target)]);
    // say each new letter once
  }, [phase, round]);

  useEffect(() => {
    if (phase !== 'end') return;
    playSound('complete');
    const n = scoreRef.current;
    if (n > p.best) {
      setNewBest(true);
      p.onBest(n);
    }
    later(2400, () => p.onDone({ missed: n >= FLASH_GOOD[p.level] ? [] : [p.step.target] }));
  }, [phase]);

  const press = (id: string) => {
    if (phase !== 'play' || wrong) return;
    if (id === target) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      playSound('correct');
      if (p.haptics) tapHaptic();
      setRound((r) => r + 1);
    } else {
      setWrong(id);
      playSound('wrong');
      if (p.haptics) gentleHaptic();
      later(450, () => {
        setWrong(null);
        setRound((r) => r + 1);
      });
    }
  };

  if (phase === 'ready') {
    return (
      <View style={styles.col}>
        <View style={styles.bolt}>
          <Icon name="bolt" size={96} color={colors.gold} />
        </View>
        {p.best > 0 && <Counter text={gameText.flashBest(p.best)} />}
        <BigButton size="big" variant="gold" label={gameText.flashStart} onPress={() => setPhase('play')} />
      </View>
    );
  }
  if (phase === 'end') {
    return (
      <View style={styles.col}>
        <View style={styles.bolt}>
          <Icon name="bolt" size={80} color={colors.gold} />
        </View>
        <AppText variant="display" bold center>
          {gameText.flashScore(scoreRef.current)}
        </AppText>
        <AppText variant="body" center color={newBest ? colors.goldDark : colors.inkSoft} bold={newBest}>
          {newBest ? gameText.flashNewBest : gameText.flashBest(Math.max(p.best, scoreRef.current))}
        </AppText>
      </View>
    );
  }
  return (
    <View style={styles.col}>
      <View style={styles.timer}>
        <View style={[styles.timerFill, { width: `${(left / FLASH_SECONDS) * 100}%` }]} />
      </View>
      <View style={styles.pairRow}>
        <SpeakerButton onPress={() => p.say([letterName(target)])} />
        <AppText variant="title" bold>{score}</AppText>
      </View>
      <Grid perRow={3}>
        {cards.map((id) => (
          <AnswerCard
            key={`${round}-${id}`}
            arabic={getLetter(id).char}
            size={side}
            state={wrong === id ? 'notYet' : wrong && id === target ? 'revealed' : 'idle'}
            accessibilityLabel={getLetter(id).nameFr}
            onPress={() => press(id)}
          />
        ))}
      </Grid>
      <Counter text={gameText.seconds(left)} />
    </View>
  );
}

const styles = StyleSheet.create({
  col: { gap: space.l, alignItems: 'center' },
  pairRow: { flexDirection: 'row', gap: space.xl, justifyContent: 'center', alignItems: 'center' },
  listen: { alignItems: 'center', gap: space.xs },
  bolt: { width: 150, height: 150, borderRadius: radius.round, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  timer: { width: '100%', maxWidth: 420, height: 16, borderRadius: radius.round, backgroundColor: colors.surfaceSunk, overflow: 'hidden' },
  timerFill: { height: '100%', backgroundColor: colors.gold, borderRadius: radius.round },
});
