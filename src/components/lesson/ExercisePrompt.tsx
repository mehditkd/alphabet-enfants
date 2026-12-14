import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import type { Step } from '../../core/lesson';
import { form, getLetter, type Position } from '../../core/letters';
import { wordParts } from '../../core/joinedWords';
import { getOpening, letterNamesFr, openingText, surahNameLatin } from '../../core/openings';
import { dotsKey, hasDots } from '../../core/recognition';
import { fr } from '../../i18n/fr';
import { DottedLetter } from '../DottedLetter';
import { Nour } from '../Nour';
import { Sink } from '../Sink';
import { GuideLight } from './GuideLight';
import { SpeakerButton } from '../SpeakerButton';
import { arabicLineHeight, colors, radius, space } from '../theme';
import { AppText, ArabicText, QuranText } from '../Typography';

type Props = {
  step: Step;
  /** Grands also read a short written instruction (SPEC §1). */
  showText: boolean;
  speaking: boolean;
  /** True until the child has heard the instruction once: the speaker invites to be pressed. */
  invite: boolean;
  /** Replays the instruction. */
  onSpeaker: () => void;
  /** Says a letter's name and sound (discover screens). */
  onLetter: (letterId: string) => void;
  compact?: boolean;
  /** Find by the dots: show the clue (the body with the dots to find, A12). */
  clue?: boolean;
  /** Discover: the child has not touched the big letter yet (it invites to be touched). */
  inviteTouch?: boolean;
  /** A16 tutorial: Nour's light shows the big letter to touch. */
  guide?: boolean;
  /** A40b: the opening (all its letters) or one of its letters was touched: say their names. */
  onOpening?: (openingId: string, letterId?: string) => void;
};

const POSITIONS: readonly Position[] = ['isolated', 'initial', 'medial', 'final'];

/** Distinct forms of a letter: four, or two for a letter that never joins the next one. */
export function distinctForms(letterId: string): { pos: Position; text: string }[] {
  const l = getLetter(letterId);
  const positions = l.joinsNext ? POSITIONS : (['isolated', 'final'] as const);
  return positions.map((pos) => ({ pos, text: form(l, pos) }));
}

/**
 * Duolingo-style heading, always written in big bold letters (Mehdi: « inspire-toi de
 * Duolingo »). Never spoken: the voice only says the Arabic content.
 */
export function ExerciseHeading({ kind, isNew }: { kind: string; isNew?: boolean }) {
  // `kind` is a heading key (recognition.ts headingKey), usually the exercise kind.
  const t = fr.lessonScreen;
  return (
    <View style={styles.heading}>
      {isNew && (
        <View style={styles.badge}>
          <AppText variant="caption" bold color={colors.onColor}>
            {t.newBadge}
          </AppText>
        </View>
      )}
      <AppText variant="title" style={styles.headingText}>
        {t.heading[kind] ?? ''}
      </AppText>
    </View>
  );
}

/** The top of an exercise: what to look at or listen to. One clear thing per screen. */
/** A ring that breathes around something to touch (the discover letter until it is touched). */
export function TouchHalo({ active, size, height = size, radiusPx }: { active: boolean; size: number; height?: number; radiusPx: number }) {
  const reduceMotion = useReducedMotion();
  const halo = useSharedValue(0);
  useEffect(() => {
    if (active && !reduceMotion) {
      halo.value = 0;
      halo.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false);
    } else {
      cancelAnimation(halo);
      halo.value = withTiming(0, { duration: 200 });
    }
  }, [active, reduceMotion, halo]);
  const style = useAnimatedStyle(() => ({
    opacity: active ? (reduceMotion ? 0.5 : 0.55 * (1 - halo.value)) : 0,
    transform: [{ scale: 1 + 0.16 * halo.value }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.touchHalo, { width: size, height, borderRadius: radiusPx }, style]}
    />
  );
}

/** The written dots of a letter, with small coloured dots (Grands read the words). */
function DotsChip({ letterId, showText }: { letterId: string; showText: boolean }) {
  const key = dotsKey(letterId);
  const count = key === 'none' ? 0 : Number(key[0]);
  const label = fr.recognition.dots[key];
  return (
    <View style={styles.dotsChip} accessible accessibilityLabel={label}>
      <View style={styles.dotsRow}>
        {count === 0 ? (
          <View style={[styles.dot, styles.dotEmpty]} />
        ) : (
          Array.from({ length: count }, (_, i) => <View key={i} style={styles.dot} />)
        )}
      </View>
      {showText && (
        <AppText variant="caption" bold color={colors.ink}>
          {label}
        </AppText>
      )}
    </View>
  );
}

export function ExercisePrompt(props: Props) {
  const { step } = props;
  if (step.kind === 'discover-opening' || step.kind === 'read-opening') return <OpeningPrompt {...props} />;
  // find-opening: Nour says the letters, like the listening exercises below.
  if (step.kind === 'find-opening') return <ListenPrompt {...props} />;
  return <LetterPrompt {...props} />;
}

function ListenPrompt({ speaking, invite, onSpeaker, compact }: Props) {
  const t = fr.lessonScreen;
  return (
    <View style={styles.speakRow}>
      <Nour size={compact ? 96 : 120} mood={speaking ? 'success' : 'idle'} />
      <View style={styles.speech}>
        <View style={styles.speechTip} />
        <SpeakerButton size={compact ? 80 : 96} speaking={speaking} invite={invite} onPress={onSpeaker} accessibilityLabel={t.listen} />
      </View>
    </View>
  );
}

/**
 * A40b: the opening of a surah, as written in the mushaf (official KFGQPC text, never typed).
 * Discover: the opening and its letters, each one touchable (its name is said). Read: the
 * opening alone; the child finds its letters among the cards below (nothing is said, that
 * would give the answer).
 */
function OpeningPrompt({ step, showText, speaking, invite, onSpeaker, compact, inviteTouch, onOpening }: Props) {
  const o = getOpening(step.target);
  const t = fr.lessonScreen;
  const discover = step.kind === 'discover-opening';
  const w = compact ? 220 : 260;
  const h = compact ? 128 : 150;
  const text = (
    <QuranText size={Math.round(h * 0.48)} style={{ lineHeight: Math.round(h * 0.92) }} numberOfLines={1}>
      {openingText(o.ref)}
    </QuranText>
  );
  return (
    <View style={styles.center}>
      <View style={styles.row}>
        <SpeakerButton size={64} speaking={speaking} invite={invite && !inviteTouch} onPress={onSpeaker} />
        {discover ? (
          <View>
            <TouchHalo active={!!inviteTouch} size={w} height={h + 7} radiusPx={radius.l} />
            <Sink
              accessibilityLabel={`${t.openingOf(surahNameLatin(o.ref.surah))}, ${t.touchToHear}`}
              onPress={() => onOpening?.(o.id)}
              edgeColor={colors.gold}
              edge={7}
              height={h}
              borderRadius={radius.l}
              style={{ width: w }}
              faceStyle={styles.hero}
            >
              {text}
            </Sink>
          </View>
        ) : (
          <View style={[styles.shown, { minWidth: w - 40, height: h }]} accessible accessibilityLabel={t.openingOf(surahNameLatin(o.ref.surah))}>
            {text}
          </View>
        )}
      </View>
      {showText && (
        <AppText variant="caption" bold center color={colors.inkSoft}>
          {t.openingOf(surahNameLatin(o.ref.surah))}
        </AppText>
      )}
      {discover && (
        <View style={[styles.openingLetters, o.letters.length > 4 && { gap: 6 }]}>
          {o.letters.map((id, i) => (
            <Sink
              key={i}
              accessibilityLabel={`${getLetter(id).nameFr}, ${t.touchToHear}`}
              onPress={() => onOpening?.(o.id, id)}
              edgeColor={colors.border}
              height={compact ? 96 : 108}
              borderRadius={radius.m}
              // Up to 5 letters on one row at 360 dp.
              style={[styles.formOuter, o.letters.length > 4 && { minWidth: 58, width: 58 }]}
              faceStyle={styles.formCard}
            >
              <ArabicText size={compact ? 38 : 44} style={{ lineHeight: compact ? 60 : 68 }}>{getLetter(id).char}</ArabicText>
              <AppText variant="caption" bold color={colors.inkSoft}>
                {getLetter(id).nameFr}
              </AppText>
            </Sink>
          ))}
        </View>
      )}
      {discover && inviteTouch && showText && (
        <AppText variant="body" bold center color={colors.inkSoft}>
          {t.touchOpening}
        </AppText>
      )}
    </View>
  );
}

function LetterPrompt({ step, showText, speaking, invite, onSpeaker, onLetter, compact, clue, inviteTouch, guide }: Props) {
  const t = fr.lessonScreen;
  const letter = getLetter(step.target);
  // The written instruction is now the ExerciseHeading above the exercise (A08).
  const written = null;

  if (step.kind === 'discover') {
    const side = compact ? 190 : 230;
    return (
      <View style={styles.center}>
        {written}
        <View>
          <TouchHalo active={!!inviteTouch} size={side} radiusPx={radius.l} />
          <Sink
            accessibilityLabel={`${letter.nameFr}, ${t.touchToHear}`}
            onPress={() => onLetter(letter.id)}
            edgeColor={colors.gold}
            edge={7}
            height={side}
            borderRadius={radius.l}
            style={{ width: side }}
            faceStyle={styles.hero}
          >
            <DottedLetter letterId={letter.id} size={Math.round(side * 0.62)} />
          </Sink>
          {guide && <GuideLight x={0.74} y={0.78} />}
        </View>
        <AppText variant="display" center color={colors.primary}>
          {letter.nameFr}
        </AppText>
        <View style={styles.row}>
          <SpeakerButton size={72} speaking={speaking} invite={invite && !inviteTouch} onPress={onSpeaker} />
          {hasDots(letter.id) || showText ? <DotsChip letterId={letter.id} showText={showText} /> : null}
        </View>
        {inviteTouch && showText && (
          <AppText variant="body" bold center color={colors.inkSoft}>
            {fr.recognition.touchLetter}
          </AppText>
        )}
      </View>
    );
  }

  if (step.kind === 'discover-forms') {
    const forms = distinctForms(letter.id);
    const formSize = compact ? 52 : 64;
    const formHeight = arabicLineHeight(formSize) + (showText ? 22 : 0);
    return (
      <View style={styles.center}>
        {written}
        <View style={styles.forms}>
          {forms.map((f) => (
            <Sink
              key={f.pos}
              accessibilityLabel={`${letter.nameFr} ${t.formLabel[f.pos]}`}
              onPress={() => onLetter(letter.id)}
              edgeColor={colors.border}
              height={formHeight}
              borderRadius={radius.m}
              style={styles.formOuter}
              faceStyle={styles.formCard}
            >
              <ArabicText size={formSize}>{f.text}</ArabicText>
              {showText && (
                <AppText variant="caption" color={colors.inkSoft}>
                  {t.formLabel[f.pos]}
                </AppText>
              )}
            </Sink>
          ))}
        </View>
        <AppText variant="display" center color={colors.primary}>
          {letter.nameFr}
        </AppText>
        <SpeakerButton speaking={speaking} invite={invite} onPress={onSpeaker} />
      </View>
    );
  }

  if (step.kind === 'match-forms' && step.position) {
    return (
      <View style={styles.center}>
        {written}
        <View style={styles.row}>
          <SpeakerButton size={64} speaking={speaking} invite={invite} onPress={onSpeaker} />
          <View style={styles.shownCol}>
            <View style={styles.shown} accessible accessibilityLabel={`${t.shownForm}, ${t.formLabel[step.position]}`}>
              <ArabicText size={compact ? 76 : 96}>{form(letter, step.position)}</ArabicText>
            </View>
            {showText && (
              <AppText variant="caption" bold center color={colors.inkSoft}>
                {t.formLabel[step.position]}
              </AppText>
            )}
          </View>
        </View>
      </View>
    );
  }

  // A40a: a chain of joined letters, the one to find in colour, and where it sits (début,
  // milieu, fin) as a row of little marks that a child who cannot read still understands.
  if (step.kind === 'find-in-word' && step.letters && step.index !== undefined && step.position) {
    const parts = wordParts(step.letters, step.index);
    const size = compact ? 80 : 96;
    return (
      <View style={styles.center}>
        <View style={styles.row}>
          <SpeakerButton size={64} speaking={speaking} invite={invite} onPress={onSpeaker} />
          <View style={styles.shownCol}>
            <View
              style={[styles.shown, styles.word]}
              accessible
              accessibilityLabel={t.shownWord(t.formLabel[step.position])}
            >
              <ArabicText size={size} color={colors.borderStrong}>
                {parts.before}
                <Text style={{ color: colors.primary }}>{parts.target}</Text>
                {parts.after}
              </ArabicText>
            </View>
            <View style={styles.slots} importantForAccessibility="no-hide-descendants">
              {step.letters.map((_, i) => (
                <View key={i} style={[styles.slot, i === step.index && styles.slotOn]} />
              ))}
            </View>
            {showText && (
              <AppText variant="caption" bold center color={colors.inkSoft}>
                {t.formLabel[step.position]}
              </AppText>
            )}
          </View>
        </View>
      </View>
    );
  }

  // Find by the dots, with its clue: the shared body, faint, and the dots to find, bright.
  if (step.kind === 'find-by-dots' && clue) {
    const label = fr.recognition.clue(fr.recognition.dots[dotsKey(letter.id)]);
    const side = compact ? 120 : 140;
    return (
      <View style={styles.center}>
        <View style={styles.row}>
          <SpeakerButton size={compact ? 64 : 72} speaking={speaking} invite={invite} onPress={onSpeaker} accessibilityLabel={t.listen} />
          <View style={[styles.clue, { width: side, height: side }]} accessible accessibilityLabel={label}>
            <DottedLetter letterId={letter.id} size={Math.round(side * 0.6)} color={colors.borderStrong} />
          </View>
        </View>
        {showText && <DotsChip letterId={letter.id} showText />}
      </View>
    );
  }

  // Listen and touch, find by the dots, sound → letter: Nour "speaks" in a bubble, like
  // Duolingo's character, and the big speaker replays the sound.
  return <ListenPrompt step={step} showText={showText} speaking={speaking} invite={invite} onSpeaker={onSpeaker} onLetter={onLetter} compact={compact} />;
}

const styles = StyleSheet.create({
  heading: { alignSelf: 'stretch', gap: space.xs },
  headingText: { fontSize: 26, lineHeight: 32 },
  badge: {
    alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: radius.round,
    paddingHorizontal: space.s, paddingVertical: 2,
  },
  speakRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.m },
  speech: {
    backgroundColor: colors.surface, borderRadius: radius.l, borderWidth: 3, borderColor: colors.border,
    borderBottomWidth: 6, padding: space.m,
  },
  speechTip: {
    position: 'absolute', left: -12, top: '50%', marginTop: -10, width: 0, height: 0,
    borderTopWidth: 10, borderBottomWidth: 10, borderRightWidth: 12,
    borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: colors.border,
  },
  center: { alignItems: 'center', gap: space.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  touchHalo: { position: 'absolute', left: 0, top: 0, backgroundColor: colors.gold },
  dotsChip: {
    flexDirection: 'row', alignItems: 'center', gap: space.s, backgroundColor: colors.surface,
    borderRadius: radius.round, borderWidth: 2, borderColor: colors.border, paddingHorizontal: space.m, minHeight: 48,
  },
  dotsRow: { flexDirection: 'row', gap: 4 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.dots },
  dotEmpty: { backgroundColor: 'transparent', borderWidth: 2, borderColor: colors.borderStrong },
  clue: {
    borderRadius: radius.l, backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.border, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
  },
  shownCol: { alignItems: 'center', gap: space.xs },
  word: { backgroundColor: colors.surface, borderColor: colors.border, paddingHorizontal: space.m },
  // Right to left, like the letters: the first mark is under the first letter read.
  slots: { flexDirection: 'row-reverse', gap: 8 },
  slot: { width: 28, height: 10, borderRadius: 5, backgroundColor: colors.surfaceSunk, borderWidth: 2, borderColor: colors.border },
  slotOn: { width: 40, backgroundColor: colors.primary, borderColor: colors.primaryDark },
  hero: { backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.gold },
  forms: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  // A40b: the letters of an opening, in reading order (right to left).
  openingLetters: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  formOuter: { minWidth: 76 },
  formCard: { paddingHorizontal: space.s, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border },
  shown: {
    minWidth: 150, paddingHorizontal: space.l, borderRadius: radius.l, backgroundColor: colors.goldSoft,
    borderWidth: 3, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center',
  },
});
