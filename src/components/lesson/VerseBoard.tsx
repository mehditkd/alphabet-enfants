import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { Level } from '../../core/curriculum';
import type { Step } from '../../core/lesson';
import { createTimerBag, MOTION, POP_SPRING, shakeOffsets } from '../../core/motion';
import {
  isVerseDone,
  parseVerseId,
  startOrdering,
  startReading,
  surahNames,
  touchWord,
  verseHint,
  verseWords,
  type VerseState,
} from '../../core/verses';
import { fr } from '../../i18n/fr';
import { gentleHaptic, tapHaptic } from '../haptics';
import { Sink } from '../Sink';
import { SpeakerButton } from '../SpeakerButton';
import { colors, radius, space, touch } from '../theme';
import { AppText, QuranText } from '../Typography';
import { Guided } from './GuideLight';

// A41 — section 9 (rules in src/core/verses.ts). The verse is the official KFGQPC text, cut at its
// spaces: nothing here is typed. The page looks like a mushaf page (cream, gold frame).
// - read-verse: the words are touched in reading order (right to left) while the child reads
//   aloud; each word read turns green. Guided: Nour's light is always on the next word. Alone: a
//   word touched too early wobbles, the light comes after two wrong touches.
// - order-verse: the words of a part of the verse wait on cards, out of order; the verse shows
//   empty places for them. Each right card fills the next place.
// No sound is played (no recitation yet, no music): light, colour, movement and a vibration.

const t = fr.verses;

type Props = {
  step: Step;
  level: Level;
  speaking: boolean;
  invite: boolean;
  onSpeaker: () => void;
  haptics: boolean;
  compact?: boolean;
  /** The whole verse is read (or the part is in order): how many places were missed first. */
  onDone: (missed: number) => void;
};

const DONE_PAUSE = 600;
const WRONG_FLASH = 650;

export function VerseBoard({ step, level, speaking, invite, onSpeaker, haptics, compact, onDone }: Props) {
  const ordering = step.kind === 'order-verse';
  const all = useMemo(() => verseWords(step.target), [step.target]);
  const [from, to] = ordering && step.part ? step.part : [0, all.words.length];
  const words = useMemo(() => all.words.slice(from, to), [all, from, to]);
  const [state, setState] = useState<VerseState>(() => (ordering ? startOrdering(words, Math.random) : startReading(words)));
  const [wrongKey, setWrongKey] = useState<string | undefined>();
  const [hintReplay, setHintReplay] = useState(0);
  const timers = useRef(createTimerBag()).current;
  const reported = useRef(false);
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const done = isVerseDone(state);

  useEffect(() => () => timers.cancelAll(), [timers]);

  useEffect(() => {
    if (!done || reported.current) return;
    reported.current = true;
    timers.after(reduceMotion ? 150 : DONE_PAUSE, () => onDone(state.missed.length));
  }, [done, state, onDone, timers, reduceMotion]);

  // The page grows a little when the verse is complete.
  const pop = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || !done) return;
    pop.value = withSequence(withTiming(1.05, { duration: MOTION.bounce, easing: Easing.out(Easing.quad) }), withSpring(1, POP_SPRING));
  }, [done, reduceMotion, pop]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  const onWord = (key: string) => {
    if (wrongKey === key) return;
    const { state: after, result } = touchWord(state, key);
    if (result === 'ignored') return;
    if (result === 'placed') {
      if (haptics) tapHaptic();
      setWrongKey(undefined);
    } else {
      if (haptics) gentleHaptic();
      setWrongKey(key);
      timers.after(WRONG_FLASH, () => setWrongKey((k) => (k === key ? undefined : k)));
      if (verseHint(after, false)) setHintReplay((n) => n + 1);
    }
    setState(after);
  };

  const guided = !!step.guided;
  const hint = verseHint(state, guided);
  const { surah, ayah } = parseVerseId(step.target);
  const names = surahNames(surah);
  const pageWidth = Math.min(width - 2 * space.m, 560);
  const size = compact ? 30 : 36;

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <SpeakerButton size={64} speaking={speaking} invite={invite} onPress={onSpeaker} />
        <View style={styles.where}>
          <QuranText size={compact ? 22 : 26} color={colors.goldInk} style={{ lineHeight: compact ? 40 : 46 }} numberOfLines={1}>
            {names.ar}
          </QuranText>
          <AppText variant="caption" bold color={colors.inkSoft}>
            {t.where(names.latin, ayah)}
          </AppText>
        </View>
      </View>

      <Animated.View
        style={[styles.page, { width: pageWidth }, done && styles.pageDone, popStyle]}
        accessible={ordering}
        accessibilityLabel={ordering ? t.placedCount(state.placed, words.length) : undefined}
      >
        <View style={styles.flow}>
          {all.words.map((w, i) => {
            const inPart = i >= from && i < to;
            if (!ordering) {
              const key = `w${i}`;
              return (
                <WordChip
                  key={key}
                  text={w}
                  size={size}
                  state={state.used.includes(key) ? 'read' : wrongKey === key ? 'wrong' : 'idle'}
                  light={hint === key}
                  lightKey={hintReplay}
                  label={state.used.includes(key) ? t.wordRead(i + 1) : t.word(i + 1)}
                  onPress={() => onWord(key)}
                  disabled={done}
                />
              );
            }
            if (!inPart) {
              return (
                <QuranText key={i} size={size} color={colors.inkSoft} style={[styles.outside, { lineHeight: Math.round(size * 1.9) }]}>
                  {w}
                </QuranText>
              );
            }
            const placed = i - from < state.placed;
            return placed ? (
              <QuranText key={i} size={size} color={done ? colors.successDark : colors.primaryDark} style={[styles.slotFilled, { lineHeight: Math.round(size * 1.9) }]}>
                {w}
              </QuranText>
            ) : (
              <View key={i} style={[styles.slot, i - from === state.placed && styles.slotNow, { height: Math.round(size * 1.6) }]} />
            );
          })}
          {all.end !== undefined && (
            <QuranText size={size} color={colors.goldDark} style={{ lineHeight: Math.round(size * 1.9) }} importantForAccessibility="no">
              {all.end}
            </QuranText>
          )}
        </View>
      </Animated.View>

      {ordering && (
        <View style={styles.cards}>
          {state.tiles.map((tile) => {
            const used = state.used.includes(tile.key);
            return (
              <WordChip
                key={tile.key}
                text={words[tile.index]}
                size={size}
                card
                state={used ? 'gone' : wrongKey === tile.key ? 'wrong' : 'idle'}
                light={hint === tile.key}
                lightKey={hintReplay}
                label={t.card}
                onPress={() => onWord(tile.key)}
                disabled={used || done}
              />
            );
          })}
        </View>
      )}

      {level === 'grands' && !done && state.placed === 0 && (
        <AppText variant="body" bold center color={colors.inkSoft}>
          {ordering ? t.orderHelp : t.readHelp}
        </AppText>
      )}
    </View>
  );
}

type ChipState = 'idle' | 'read' | 'wrong' | 'gone';

/** One word of the verse to touch (on the page) or a card to place (order-verse). */
function WordChip({ text, size, state, light, lightKey, label, onPress, disabled, card }: {
  text: string; size: number; state: ChipState; light: boolean; lightKey: number; label: string;
  onPress: () => void; disabled?: boolean; card?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const shift = useSharedValue(0);
  useEffect(() => {
    if (state !== 'wrong' || reduceMotion) return;
    shift.value = withSequence(...shakeOffsets().map((x) => withTiming(x, { duration: MOTION.shakeSwing })));
  }, [state, reduceMotion, shift]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));
  const h = Math.round(size * (card ? 2.1 : 1.95));
  const face = state === 'read' ? styles.faceRead : state === 'wrong' ? styles.faceWrong : light ? styles.faceNext : card ? styles.faceCard : styles.faceIdle;
  const edge = state === 'read' ? colors.success : state === 'wrong' ? colors.gentle : light ? colors.primaryDark : card ? colors.borderStrong : 'transparent';
  if (state === 'gone') return <View style={[styles.gone, { height: h + 4, minWidth: size * 2 }]} />;
  return (
    <Animated.View style={anim}>
      <Guided active={light} replayKey={lightKey} x={0.5} y={1}>
        <Sink
          onPress={onPress}
          disabled={disabled}
          edgeColor={edge}
          edge={card ? 5 : 3}
          height={h}
          borderRadius={radius.m}
          faceStyle={[styles.face, face]}
          accessibilityLabel={label}
        >
          <QuranText size={size} color={state === 'read' ? colors.successDark : colors.ink} style={{ lineHeight: Math.round(size * 1.85) }}>
            {text}
          </QuranText>
        </Sink>
      </Guided>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: space.l },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m, alignSelf: 'stretch', justifyContent: 'center' },
  where: { alignItems: 'center' },
  page: {
    backgroundColor: colors.goldSoft, borderColor: colors.gold, borderWidth: 3, borderRadius: radius.l,
    paddingVertical: space.m, paddingHorizontal: space.s,
  },
  pageDone: { borderColor: colors.success, backgroundColor: colors.successSoft },
  // Right to left, like the verse: the first word is on the right.
  flow: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 6, rowGap: 18 },
  outside: { opacity: 0.55, paddingHorizontal: 4 },
  slot: { minWidth: touch.min, borderRadius: radius.m, borderWidth: 3, borderStyle: 'dashed', borderColor: colors.borderStrong, backgroundColor: colors.surface },
  slotNow: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  slotFilled: { paddingHorizontal: 6 },
  cards: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: space.s, maxWidth: 560 },
  // A53: a short word (one or two letters) is still a full-size target for a small finger.
  face: { minWidth: touch.min, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  faceIdle: { backgroundColor: colors.surface, borderColor: colors.border },
  faceCard: { backgroundColor: colors.surface, borderColor: colors.borderStrong },
  faceNext: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  faceRead: { backgroundColor: colors.successSoft, borderColor: colors.success },
  faceWrong: { backgroundColor: colors.gentleSoft, borderColor: colors.gentle },
  gone: { borderRadius: radius.m, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, opacity: 0.5 },
});
