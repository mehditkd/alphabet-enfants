import { useEffect } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LanternColor } from '../../core/db/repo';
import { introTileSize, type LessonIntro as Intro } from '../../core/lessonScreens';
import { getLetter } from '../../core/letters';
import { getOpening, letterNamesFr, openingText } from '../../core/openings';
import { isMadd, isShadda, isSukun, isTanwin, parseSyllable, type Mark } from '../../core/syllables';
import { CARD_START_SCALE, POP_SPRING } from '../../core/motion';
import { surahNames, verseWords } from '../../core/verses';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { Guided } from './GuideLight';
import { Icon } from '../Icon';
import { Nour } from '../Nour';
import { Sink } from '../Sink';
import { colors, radius, space, touch } from '../theme';
import { AppText, ArabicText, QuranText } from '../Typography';
import { VowelSyllable } from '../VowelSyllable';
import { latinOf } from './SyllablePrompt';

type Props = {
  intro: Intro;
  color: LanternColor;
  streak: number;
  /** A letter tile was touched: say its name and sound (Arabic content only). */
  onLetter: (letterId: string) => void;
  /** A40b: an opening tile was touched: say the names of its letters. */
  onOpening?: (openingId: string) => void;
  /** A40c: a syllable tile was touched: say the syllable. */
  onSyllable?: (syllableId: string) => void;
  onStart: () => void;
  /** A16 tutorial: Nour's light shows « C'est parti ! ». */
  guide?: boolean;
  onClose: () => void;
};

const t = fr.lessonIntro;

/** Something that rises and fades in after `delay` ms (instant with "réduire les animations"). */
function Rise({ delay, children, style }: { delay: number; children: React.ReactNode; style?: object }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(reduce ? 0 : 18);
  const o = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    y.value = withDelay(delay, withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) }));
    o.value = withDelay(delay, withTiming(1, { duration: 240 }));
  }, [delay, o, y, reduce]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }] }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

/** A big letter tile that pops in; touching it says the letter. */
function LetterTile({ id, size, index, isNew, onPress, text, syllable }: { id: string; size: number; index: number; isNew: boolean; onPress: () => void; text?: string; syllable?: string }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : CARD_START_SCALE);
  const o = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    const delay = 260 + index * 120;
    s.value = withDelay(delay, withSpring(1, POP_SPRING));
    o.value = withDelay(delay, withTiming(1, { duration: 160 }));
  }, [index, o, s, reduce]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  const letter = getLetter(syllable ? parseSyllable(syllable).letterId : id);
  const face = isNew ? colors.goldSoft : colors.surface;
  const edge = isNew ? colors.goldDark : colors.borderStrong;
  return (
    <Animated.View style={anim}>
      <Sink
        onPress={onPress}
        edgeColor={edge}
        edge={6}
        height={size}
        borderRadius={radius.l}
        style={{ width: size }}
        faceStyle={[styles.tileFace, { backgroundColor: face, borderColor: isNew ? colors.gold : colors.border }]}
        accessibilityLabel={t.hear(syllable ? latinOf(syllable) : letter.nameFr)}
      >
        {syllable ? (
          <VowelSyllable id={syllable} size={Math.round(size * 0.5)} />
        ) : (
          <ArabicText size={Math.round(size * 0.58)} style={{ lineHeight: Math.round(size * 0.95) }}>
            {text ?? letter.char}
          </ArabicText>
        )}
        <View style={styles.tileSpeaker} pointerEvents="none">
          <Icon name="speaker" size={18} color={isNew ? colors.goldInk : colors.inkSoft} />
        </View>
      </Sink>
    </Animated.View>
  );
}

/** A40b: a tile with the official opening of a surah (KFGQPC text); touching it says its letters. */
function OpeningTile({ id, width, index, onPress }: { id: string; width: number; index: number; onPress: () => void }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : CARD_START_SCALE);
  const o = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    const delay = 260 + index * 120;
    s.value = withDelay(delay, withSpring(1, POP_SPRING));
    o.value = withDelay(delay, withTiming(1, { duration: 160 }));
  }, [index, o, s, reduce]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  const opening = getOpening(id);
  const height = Math.round(width * 0.62);
  return (
    <Animated.View style={anim}>
      <Sink
        onPress={onPress}
        edgeColor={colors.goldDark}
        edge={6}
        height={height}
        borderRadius={radius.l}
        style={{ width }}
        faceStyle={[styles.tileFace, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}
        accessibilityLabel={t.hear(letterNamesFr(opening.letters))}
      >
        <QuranText size={Math.round(height * 0.42)} style={{ lineHeight: Math.round(height * 0.9) }} numberOfLines={1}>
          {openingText(opening.ref)}
        </QuranText>
        <View style={styles.tileSpeaker} pointerEvents="none">
          <Icon name="speaker" size={18} color={colors.goldInk} />
        </View>
      </Sink>
    </Animated.View>
  );
}

/**
 * A41: the surah of the lesson — its name as written in the official list, and the end-of-verse
 * marks of the verses read (official text, never typed).
 */
function SurahTile({ surah, verses, width }: { surah: number; verses: readonly string[]; width: number }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : CARD_START_SCALE);
  const o = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    s.value = withDelay(260, withSpring(1, POP_SPRING));
    o.value = withDelay(260, withTiming(1, { duration: 160 }));
  }, [o, s, reduce]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  const names = surahNames(surah);
  const marks = verses.map((id) => verseWords(id).end).filter((x): x is string => !!x).slice(0, 12);
  return (
    <Animated.View style={[styles.surahTile, { width }, anim]} accessible accessibilityLabel={t.surah(names.latin, verses.length)}>
      <QuranText size={44} color={colors.goldInk} style={{ lineHeight: 80 }} numberOfLines={1}>
        {names.ar}
      </QuranText>
      <View style={styles.marks}>
        {marks.map((m, i) => (
          <QuranText key={i} size={26} color={colors.goldDark} style={{ lineHeight: 44 }}>
            {m}
          </QuranText>
        ))}
      </View>
    </Animated.View>
  );
}

/** One dot per exercise: a child sees how long the lesson is without reading. */
function Dots({ count }: { count: number }) {
  const shown = Math.min(count, 14);
  return (
    <View style={styles.dots} accessible accessibilityLabel={t.exercises(count)}>
      {Array.from({ length: shown }, (_, i) => (
        <View key={i} style={styles.dot} />
      ))}
    </View>
  );
}

/** The start button breathes gently so a 4-year-old knows where to touch. */
function Breathing({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    s.value = withDelay(
      900,
      withRepeat(withSequence(withTiming(1.04, { duration: 650, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: 650, easing: Easing.inOut(Easing.quad) })), -1),
    );
  }, [reduce, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/**
 * Start screen of a lesson (A09c, « comme Duolingo »): where we are on the path, the letter(s)
 * of the lesson big enough to touch and hear, one dot per exercise, Nour, and one big button.
 * Nothing is said automatically: the first touch ("C'est parti !") also unlocks the sound on
 * phones and browsers that need a gesture before playing audio.
 */
/** Label of a new syllable lesson: « Voyelles courtes », « Le tanwin » (A40d), « Les sons longs » (A40e), « Le soukoun » (A40f), « La chadda » (A40g). */
function markKicker(m: Mark): string {
  if (isTanwin(m)) return t.kickerTanwin;
  if (isMadd(m)) return t.kickerMadd;
  if (isSukun(m)) return t.kickerSukun;
  if (isShadda(m)) return t.kickerShadda;
  return t.kickerVowel;
}

export function LessonIntro({ intro, color, streak, onLetter, onOpening, onSyllable, onStart, onClose, guide }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const compact = height < 720;
  const size = Math.round(introTileSize(intro.syllables?.length ?? intro.forms?.length ?? intro.letters.length, width) * (compact ? 0.82 : 1));
  const kicker = intro.tutorial ? t.tutorial : intro.forms ? t.kickerForms : intro.syllables && intro.isNew
    ? markKicker(parseSyllable(intro.syllables[0]).vowel)
    : intro.openings ? t.kickerOpenings : intro.verses ? t.kickerQuran : t.kicker[intro.kind](intro.letters.length);
  // A40b: one big opening, or two per row.
  const openingWidth = intro.openings && intro.openings.length > 1
    ? Math.min(170, Math.floor((Math.min(width, 640) - 2 * space.m - 12) / 2))
    : Math.min(260, width - 2 * space.m);
  const kickerTone = intro.isNew ? styles.kickerNew : intro.kind === 'review' ? styles.kickerReview : styles.kickerPractice;
  const kickerInk = intro.isNew ? colors.goldInk : colors.onColor;
  // « Entraînement » / « Révision » are already the lesson title: no need to write them twice.
  const showKicker = kicker.toLowerCase() !== intro.title.toLowerCase();

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + space.m }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.close}
          onPress={onClose}
          hitSlop={10}
          style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}
        >
          <Icon name="arrow" size={30} color={colors.inkSoft} />
        </Pressable>
        <AppText variant="caption" bold color={colors.inkSoft} style={styles.where} numberOfLines={1}>
          {intro.sectionId > 0 ? `${t.part(intro.sectionId)} · ${intro.unitTitle}` : intro.unitTitle}
        </AppText>
      </View>

      <View style={styles.middle}>
        <Rise delay={0}>
          <Nour size={compact ? 110 : 150} color={color} streak={streak} mood="idle" />
        </Rise>
        {showKicker && (
          <Rise delay={120} style={styles.center}>
            <View style={[styles.kicker, kickerTone]}>
              <AppText variant="caption" bold color={kickerInk}>
                {kicker.toUpperCase()}
              </AppText>
            </View>
          </Rise>
        )}
        <Rise delay={180}>
          <AppText variant="display" center accessibilityRole="header">
            {intro.title}
          </AppText>
          {intro.story && (
            <AppText variant="body" center color={colors.inkSoft} style={{ marginTop: 6 }}>
              {intro.story}
            </AppText>
          )}
        </Rise>
        <View style={[styles.tiles, intro.openings && styles.tilesWrap]}>
          {intro.verses && intro.surah
            ? <SurahTile surah={intro.surah} verses={intro.verses} width={Math.min(320, width - 2 * space.m)} />
            : intro.openings
            ? intro.openings.map((id, i) => (
              <OpeningTile key={id} id={id} index={i} width={Math.round(openingWidth * (compact ? 0.85 : 1))} onPress={() => onOpening?.(id)} />
            ))
            : intro.syllables
            ? intro.syllables.map((id, i) => (
              <LetterTile key={id} id={id} syllable={id} index={i} size={size} isNew={intro.isNew} onPress={() => onSyllable?.(id)} />
            ))
            : intro.forms
            ? intro.forms.map((text, i) => (
              <LetterTile key={text} id={intro.letters[0]} text={text} index={i} size={size} isNew={false} onPress={() => onLetter(intro.letters[0])} />
            ))
            : intro.letters.map((id, i) => (
              <LetterTile key={id} id={id} index={i} size={size} isNew={intro.isNew} onPress={() => onLetter(id)} />
            ))}
        </View>
        {intro.exercises > 0 && (
          <Rise delay={520}>
            <Dots count={intro.exercises} />
          </Rise>
        )}
      </View>

      <View style={styles.bottom}>
        <Guided active={!!guide} x={0.84} y={0.7}>
          <Breathing>
            <BigButton
              size="big"
              variant="success"
              label={t.start}
              onPress={onStart}
            />
          </Breathing>
        </Guided>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  top: {
    flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: space.m, paddingTop: space.xs,
    width: '100%', maxWidth: 640, alignSelf: 'center',
  },
  close: { width: touch.min - 8, height: touch.min - 8, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  where: { flex: 1 },
  middle: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m, paddingHorizontal: space.m,
    width: '100%', maxWidth: 640, alignSelf: 'center',
  },
  center: { alignItems: 'center' },
  kicker: { paddingHorizontal: space.m, paddingVertical: space.xs, borderRadius: radius.round, borderWidth: 2 },
  kickerNew: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  kickerPractice: { backgroundColor: colors.primary, borderColor: colors.primaryDark },
  kickerReview: { backgroundColor: colors.teal, borderColor: colors.tealDark },
  tiles: { flexDirection: 'row-reverse', justifyContent: 'center', gap: 12, marginTop: space.s },
  tilesWrap: { flexWrap: 'wrap', maxWidth: 360 },
  tileFace: { borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  surahTile: {
    alignItems: 'center', paddingVertical: space.s, paddingHorizontal: space.m, borderRadius: radius.l,
    backgroundColor: colors.goldSoft, borderWidth: 3, borderColor: colors.gold,
  },
  marks: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  tileSpeaker: { position: 'absolute', right: 8, bottom: 6, opacity: 0.8 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, maxWidth: 260 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.surfaceSunk, borderWidth: 2, borderColor: colors.borderStrong },
  bottom: { paddingHorizontal: space.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
});
