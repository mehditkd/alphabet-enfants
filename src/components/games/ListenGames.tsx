// A61 — the listening games: memory (letter ↔ sound), same or different, flash challenge.

import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { PanResponder, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { seededRandom } from '../../core/curriculum';
import { FLASH_GOOD, FLASH_SECONDS, flashCards, isPair, matchHit, parseCard, sameDiffAnswer, type MatchLayout } from '../../core/games';
import { getLetter } from '../../core/letters';
import { letterHeard, letterName } from '../../core/phrases';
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
    if (!ok) later(400, () => p.say([letterHeard(a), letterHeard(b)]));
    later(ok ? 600 : 2200, () => p.onDone({ missed: ok ? [] : [b === p.step.target ? a : b] }));
  };
  const hl = (g: 'same' | 'diff') => (!given ? undefined : g === expected ? 'correct' : g === given ? 'notYet' : undefined);
  return (
    <View style={styles.col}>
      <View style={styles.pairRow}>
        <View style={styles.listen}>
          <SpeakerButton onPress={() => p.say([letterHeard(a)])} accessibilityLabel={gameText.listenA} invite={p.invite} />
          <AppText variant="caption" color={colors.inkSoft}>1</AppText>
        </View>
        <View style={styles.listen}>
          <SpeakerButton onPress={() => p.say([letterHeard(b)])} accessibilityLabel={gameText.listenB} />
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
  wrapRow: { flexWrap: 'wrap', gap: space.m },
  nameOpt: { alignItems: 'center', gap: space.xs, padding: space.xs, borderRadius: radius.l, borderWidth: 3, borderColor: 'transparent' },
  nameOptOn: { borderColor: colors.primary },
  nameOptOk: { borderColor: colors.success, backgroundColor: colors.successSoft },
  nameOptNo: { borderColor: colors.gentle },
  matchCell: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  matchDone: { position: 'absolute', bottom: 2, width: 14, height: 14, borderRadius: 7, backgroundColor: colors.success },
  timerFill: { height: '100%', backgroundColor: colors.gold, borderRadius: radius.round },
});

// --- Relie (A63, A64: drawn with the finger) ------------------------------------------------

const MATCH_GAP = 14;

/**
 * Hear a letter (speaker on the left), link it to the right letter (right column).
 * A64 (Mehdi: « qu'on puisse tracer à la main directement »): the child draws the line with the
 * finger from a speaker to a letter. Touching a speaker then a letter still works too.
 */
export function MatchGame(p: GameProps) {
  const speakers = p.step.letters ?? [];
  const column = p.step.deck ?? [];
  const { width } = useWindowDimensions();
  const rowH = Math.min(p.compact ? 84 : 104, Math.floor(((p.compact ? 360 : 460) - MATCH_GAP * (speakers.length - 1)) / speakers.length));
  const boxW = Math.min(width - space.m * 2, 420);
  const speakerW = rowH + 8;
  const layout: MatchLayout = { rows: speakers.length, rowH, gap: MATCH_GAP, width: boxW, speakerW };
  const [picked, setPicked] = useState<number | null>(null);
  const [linked, setLinked] = useState<Record<number, number>>({});
  const [wrong, setWrong] = useState<number | null>(null);
  const [finger, setFinger] = useState<{ x: number; y: number } | null>(null);
  const missed = useRef<string[]>([]);
  const later = useLater();
  const done = useRef(false);
  const board = useRef<ComponentRef<typeof View>>(null);
  const origin = useRef({ x: 0, y: 0 });
  const dragFrom = useRef<number | null>(null);
  // The latest state for the gesture handlers (created once).
  const live = useRef({ linked, picked, wrong });
  live.current = { linked, picked, wrong };

  const pickSpeaker = (i: number) => {
    if (done.current || live.current.linked[i] !== undefined) return;
    live.current.picked = i;
    setPicked(i);
    if (p.haptics) tapHaptic();
    p.say([letterHeard(speakers[i])]);
  };
  const link = (from: number, j: number) => {
    const { linked: l0 } = live.current;
    if (done.current || l0[from] !== undefined || Object.values(l0).includes(j)) return;
    if (column[j] === speakers[from]) {
      const l = { ...l0, [from]: j };
      live.current.linked = l;
      live.current.picked = null;
      setLinked(l);
      setPicked(null);
      if (p.haptics) tapHaptic();
      if (Object.keys(l).length === speakers.length) {
        done.current = true;
        later(600, () => p.onDone({ missed: missed.current }));
      } else playSound('correct');
    } else {
      setWrong(j);
      setPicked(null);
      if (!missed.current.includes(speakers[from])) missed.current.push(speakers[from]);
      playSound('wrong');
      if (p.haptics) gentleHaptic();
      later(650, () => setWrong(null));
    }
  };
  const pickLetter = (j: number) => {
    if (done.current || live.current.wrong !== null) return;
    const from = live.current.picked;
    if (from === null) {
      p.say([letterName(column[j])]);
      return;
    }
    link(from, j);
  };

  // Where the board is on the screen (measured again at each touch: the page may have moved).
  const measure = () => board.current?.measureInWindow((x: number, yy: number) => (origin.current = { x, y: yy }));
  const measureThen = (f: () => void) => {
    if (!board.current) return f();
    board.current.measureInWindow((x: number, yy: number) => {
      origin.current = { x, y: yy };
      f();
    });
  };
  const local = (pageX: number, pageY: number) => ({ x: pageX - origin.current.x, y: pageY - origin.current.y });
  // The board takes every touch itself (on the web, the buttons inside would keep it otherwise):
  // a touch that does not move is a tap on the speaker or letter under it; a move draws a line.
  const startHit = useRef<ReturnType<typeof matchHit>>(null);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        // The board may have moved (screen sliding in, scrolling): measure it at each touch, then decide.
        onPanResponderGrant: (e) => {
          const { pageX, pageY } = e.nativeEvent;
          measureThen(() => {
            const start = local(pageX, pageY);
            const hit = matchHit(start.x, start.y, layout);
            startHit.current = hit;
            dragFrom.current = hit?.side === 'speaker' && live.current.linked[hit.index] === undefined ? hit.index : null;
            if (dragFrom.current !== null) pickSpeaker(dragFrom.current);
          });
        },
        onPanResponderMove: (_, g) => {
          if (dragFrom.current !== null && Math.abs(g.dx) + Math.abs(g.dy) > 8) setFinger(local(g.moveX, g.moveY));
        },
        onPanResponderRelease: (_, g) => {
          const moved = Math.abs(g.dx) + Math.abs(g.dy) > 8;
          const { x0, y0, moveX, moveY } = g;
          setFinger(null);
          measureThen(() => {
            const hit0 = startHit.current ?? matchHit(local(x0, y0).x, local(x0, y0).y, layout);
            const from = dragFrom.current ?? (hit0?.side === 'speaker' && live.current.linked[hit0.index] === undefined ? hit0.index : null);
            dragFrom.current = null;
            startHit.current = null;
            if (!moved) {
              if (hit0?.side === 'letter') pickLetter(hit0.index);
              return;
            }
            if (from === null) return;
            const end = local(moveX, moveY);
            const hit = matchHit(end.x, end.y, layout);
            if (hit?.side === 'letter') link(from, hit.index);
          });
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: () => {
          dragFrom.current = null;
          startHit.current = null;
          setFinger(null);
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rowH, boxW, speakers.length],
  );

  const y = (i: number) => i * (rowH + MATCH_GAP) + rowH / 2;
  const leftX = speakerW / 2 + rowH / 2;
  const rightX = boxW - rowH;
  const height = speakers.length * rowH + (speakers.length - 1) * MATCH_GAP;
  const drawing = finger !== null && picked !== null;
  return (
    <View style={styles.col}>
      <View
        ref={board}
        onLayout={measure}
        onTouchStart={measure}
        style={{ width: boxW, height, touchAction: 'none' } as object}
        {...pan.panHandlers}
      >
        <Svg width={boxW} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          {Object.entries(linked).map(([i, j]) => (
            <Line key={i} x1={leftX} y1={y(Number(i))} x2={rightX} y2={y(j)} stroke={colors.success} strokeWidth={8} strokeLinecap="round" />
          ))}
          {drawing && <Line x1={leftX} y1={y(picked)} x2={finger.x} y2={finger.y} stroke={colors.primary} strokeWidth={8} strokeLinecap="round" strokeDasharray="2 14" />}
        </Svg>
        {speakers.map((id, i) => (
          <View key={`s${i}`} style={[styles.matchCell, { top: i * (rowH + MATCH_GAP), left: 0, width: speakerW, height: rowH }]}>
            <SpeakerButton
              onPress={() => pickSpeaker(i)}
              accessibilityLabel={gameText.matchSpeaker(i + 1)}
              speaking={picked === i}
              invite={picked === null && linked[i] === undefined && i === speakers.findIndex((_, k) => linked[k] === undefined)}
            />
            {linked[i] !== undefined && <View style={styles.matchDone} />}
          </View>
        ))}
        {column.map((id, j) => {
          const isLinked = Object.values(linked).includes(j);
          return (
            <View key={`l${j}`} style={[styles.matchCell, { top: j * (rowH + MATCH_GAP), right: 0, width: rowH, height: rowH }]}>
              <AnswerCard
                arabic={getLetter(id).char}
                size={rowH}
                state={isLinked ? 'correct' : wrong === j ? 'notYet' : 'idle'}
                accessibilityLabel={getLetter(id).nameFr}
                onPress={() => pickLetter(j)}
              />
            </View>
          );
        })}
      </View>
      <Counter text={Object.keys(linked).length === 0 ? gameText.matchHow : gameText.found(Object.keys(linked).length, speakers.length)} />
    </View>
  );
}

// --- Comment s'appelle cette lettre ? (A64) -------------------------------------------------

/**
 * The letter is shown, never named. Three (Grands: four) speakers each say a name: the child
 * listens, touches one (it says its name again and is chosen), then « Vérifier ».
 * Reading before hearing (Mehdi's choice, 22/12).
 */
export function NameChoiceGame(p: GameProps) {
  const options = p.step.letters ?? [];
  const target = p.step.target;
  const side = useCellSide(1, p.compact ? 150 : 190);
  const [chosen, setChosen] = useState<number | null>(null);
  const [result, setResult] = useState<'ok' | 'no' | null>(null);
  const later = useLater();
  const right = options.indexOf(target);

  const listen = (i: number) => {
    if (result) return;
    setChosen(i);
    if (p.haptics) tapHaptic();
    p.say([letterName(options[i])]);
  };
  const check = () => {
    if (chosen === null || result) return;
    const ok = chosen === right;
    setResult(ok ? 'ok' : 'no');
    playSound(ok ? 'correct' : 'wrong');
    if (p.haptics) (ok ? tapHaptic : gentleHaptic)();
    if (!ok) later(500, () => p.say([letterName(target)]));
    later(ok ? 700 : 2000, () => p.onDone({ missed: ok ? [] : [options[chosen]] }));
  };
  const tone = (i: number): 'correct' | 'notYet' | undefined =>
    !result ? undefined : i === right ? 'correct' : i === chosen ? 'notYet' : undefined;
  return (
    <View style={styles.col}>
      <AnswerCard arabic={getLetter(target).char} size={side} state={result === 'ok' ? 'correct' : 'idle'} accessibilityLabel={gameText.cardLetter('?')} />
      <View style={[styles.pairRow, styles.wrapRow]}>
        {options.map((id, i) => {
          const t = tone(i);
          return (
            <View key={id} style={[styles.nameOpt, chosen === i && !result && styles.nameOptOn, t === 'correct' && styles.nameOptOk, t === 'notYet' && styles.nameOptNo]}>
              <SpeakerButton onPress={() => listen(i)} accessibilityLabel={gameText.nameOption(i + 1)} speaking={chosen === i && !result} invite={chosen === null && i === 0 && p.invite} />
              <AppText variant="caption" bold color={colors.inkSoft}>{i + 1}</AppText>
            </View>
          );
        })}
      </View>
      <BigButton size="big" variant="success" label={gameText.check} onPress={check} disabled={chosen === null || !!result} />
    </View>
  );
}
