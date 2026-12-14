import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  builtParts,
  hintTile,
  isComplete,
  missedLetters,
  startAssemble,
  tapTile,
  type AssembleState,
} from '../../core/assemble';
import type { Level } from '../../core/curriculum';
import type { Step } from '../../core/lesson';
import { getLetter } from '../../core/letters';
import { createTimerBag, MOTION, POP_SPRING } from '../../core/motion';
import { fr } from '../../i18n/fr';
import { AnswerCard } from '../AnswerCard';
import { gentleHaptic, tapHaptic } from '../haptics';
import { SpeakerButton } from '../SpeakerButton';
import { colors, radius, space, type AnswerState } from '../theme';
import { AppText, ArabicText } from '../Typography';
import { Guided } from './GuideLight';

// A40a2 « J'assemble » (rules in src/core/assemble.ts): the chain is drawn faint, the letters
// alone on cards below. Each right card fills the next letter of the chain in colour (in its
// joined shape) and Nour says its name; a wrong card wobbles softly and the chain waits. After
// two wrong touches on the same place, Nour's light shows the right card. Under the chain, one
// mark per letter (right to left) shows where the child is, for those who cannot read yet.

const t = fr.assemble;

type Props = {
  step: Step;
  level: Level;
  speaking: boolean;
  invite: boolean;
  onSpeaker: () => void;
  /** Says a letter's name (card touched). */
  onLetter: (letterId: string) => void;
  haptics: boolean;
  compact?: boolean;
  /** The whole chain is built: letters of the chain missed at least once. */
  onDone: (missed: string[]) => void;
};

/** Pause on the finished chain before the result banner (ms). */
const DONE_PAUSE = 550;
/** How long a wrong card stays « not yet » before it can be touched again (ms). */
const WRONG_FLASH = 650;

export function AssembleBoard({ step, level, speaking, invite, onSpeaker, onLetter, haptics, compact, onDone }: Props) {
  const letters = step.letters ?? [step.target];
  const [state, setState] = useState<AssembleState>(() => startAssemble(letters, level, Math.random));
  const [wrongKey, setWrongKey] = useState<string | undefined>();
  const [hintReplay, setHintReplay] = useState(0);
  const timers = useRef(createTimerBag()).current;
  const reported = useRef(false);
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();

  useEffect(() => () => timers.cancelAll(), [timers]);

  // The chain is complete: a short pause on it, then the result.
  useEffect(() => {
    if (!isComplete(state) || reported.current) return;
    reported.current = true;
    timers.after(reduceMotion ? 150 : DONE_PAUSE, () => onDone(missedLetters(state)));
  }, [state, onDone, timers, reduceMotion]);

  // The chain grows a little each time a letter is placed, and a lot when it is complete.
  const pop = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || state.placed === 0) return;
    const big = isComplete(state) ? 1.12 : 1.05;
    pop.value = withSequence(withTiming(big, { duration: MOTION.bounce, easing: Easing.out(Easing.quad) }), withSpring(1, POP_SPRING));
  }, [state.placed, reduceMotion, pop]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  const onTile = (key: string, letterId: string) => {
    if (wrongKey === key) return;
    const { state: after, result } = tapTile(state, key);
    if (result === 'ignored') return;
    onLetter(letterId);
    if (result === 'placed') {
      if (haptics) tapHaptic();
      setWrongKey(undefined);
    } else {
      if (haptics) gentleHaptic();
      setWrongKey(key);
      timers.after(WRONG_FLASH, () => setWrongKey((k) => (k === key ? undefined : k)));
      if (hintTile(after)) setHintReplay((n) => n + 1);
    }
    setState(after);
  };

  const parts = builtParts(letters, state.placed);
  const done = isComplete(state);
  const hint = hintTile(state);
  const wordSize = compact ? 84 : 104;
  const tiles = state.tiles;
  const area = Math.min(width - space.m * 2, 560);
  const side = Math.floor(Math.min(compact ? 120 : 140, (area - space.m * (tiles.length - 1)) / tiles.length));
  const stateOf = (key: string): AnswerState => {
    if (state.used.includes(key)) return 'correct';
    if (key === wrongKey) return 'notYet';
    return done ? 'dimmed' : 'idle';
  };

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <SpeakerButton size={64} speaking={speaking} invite={invite} onPress={onSpeaker} />
        <Animated.View
          style={[styles.word, done && styles.wordDone, popStyle]}
          accessible
          accessibilityLabel={t.word(state.placed, letters.length)}
        >
          <ArabicText size={wordSize} color={colors.borderStrong}>
            <Text style={{ color: done ? colors.success : colors.primary }}>{parts.done}</Text>
            {parts.rest}
          </ArabicText>
          <View style={styles.marks} importantForAccessibility="no-hide-descendants">
            {letters.map((_, i) => (
              <Mark key={i} state={i < state.placed ? 'done' : i === state.placed ? 'now' : 'todo'} />
            ))}
          </View>
        </Animated.View>
      </View>
      {level === 'grands' && state.placed === 0 && (
        <AppText variant="body" bold center color={colors.inkSoft}>
          {t.next}
        </AppText>
      )}
      <View style={styles.tiles}>
        {tiles.map((tile, i) => (
          <Guided key={tile.key} active={hint === tile.key} replayKey={hintReplay}>
            <AnswerCard
              arabic={getLetter(tile.letterId).char}
              size={side}
              state={stateOf(tile.key)}
              accessibilityLabel={
                state.used.includes(tile.key) ? `${t.tile(getLetter(tile.letterId).nameFr)}, ${t.placed}` : t.tile(getLetter(tile.letterId).nameFr)
              }
              onPress={() => onTile(tile.key, tile.letterId)}
              enterIndex={i}
            />
          </Guided>
        ))}
      </View>
    </View>
  );
}

/** One mark under the chain: placed (green), the place to fill now (blue, breathing), still to do. */
function Mark({ state }: { state: 'done' | 'now' | 'todo' }) {
  const reduceMotion = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (state !== 'now' || reduceMotion) {
      cancelAnimation(s);
      s.value = 1;
      return;
    }
    s.value = withRepeat(withTiming(1.25, { duration: 600, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(s);
  }, [state, reduceMotion, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scaleX: s.value }] }));
  return <Animated.View style={[styles.mark, state === 'done' && styles.markDone, state === 'now' && styles.markNow, anim]} />;
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: space.l },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  word: {
    minWidth: 170, paddingHorizontal: space.l, paddingBottom: space.s, borderRadius: radius.l,
    backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.border, alignItems: 'center', gap: space.xs,
  },
  wordDone: { borderColor: colors.success, backgroundColor: colors.successSoft },
  // Right to left, like the letters: the first mark is under the first letter read.
  marks: { flexDirection: 'row-reverse', gap: 8 },
  mark: { width: 28, height: 10, borderRadius: 5, backgroundColor: colors.surfaceSunk, borderWidth: 2, borderColor: colors.border },
  markNow: { width: 40, backgroundColor: colors.primary, borderColor: colors.primaryDark },
  markDone: { backgroundColor: colors.success, borderColor: colors.success },
  tiles: { flexDirection: 'row-reverse', gap: space.m, justifyContent: 'center', flexWrap: 'wrap' },
});
