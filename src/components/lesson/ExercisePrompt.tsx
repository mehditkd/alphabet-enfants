import { Pressable, StyleSheet, View } from 'react-native';
import type { Step } from '../../core/lesson';
import { form, getLetter, type Position } from '../../core/letters';
import { fr } from '../../i18n/fr';
import { tapHaptic } from '../haptics';
import { Nour } from '../Nour';
import { SpeakerButton } from '../SpeakerButton';
import { colors, radius, space } from '../theme';
import { AppText, ArabicText } from '../Typography';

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
export function ExercisePrompt({ step, showText, speaking, invite, onSpeaker, onLetter, compact }: Props) {
  const t = fr.lessonScreen;
  const letter = getLetter(step.target);
  // The written instruction is now the ExerciseHeading above the exercise (A08).
  const written = null;

  if (step.kind === 'discover') {
    const side = compact ? 190 : 230;
    return (
      <View style={styles.center}>
        {written}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${letter.nameFr}, ${t.touchToHear}`}
          onPressIn={tapHaptic}
          onPress={() => onLetter(letter.id)}
          style={({ pressed }) => [styles.hero, { width: side, height: side }, pressed && styles.heroPressed]}
        >
          <ArabicText size={Math.round(side * 0.62)}>{letter.char}</ArabicText>
        </Pressable>
        <AppText variant="display" center color={colors.primary}>
          {letter.nameFr}
        </AppText>
        <SpeakerButton speaking={speaking} invite={invite} onPress={onSpeaker} />
      </View>
    );
  }

  if (step.kind === 'discover-forms') {
    const forms = distinctForms(letter.id);
    return (
      <View style={styles.center}>
        {written}
        <View style={styles.forms}>
          {forms.map((f) => (
            <Pressable
              key={f.pos}
              accessibilityRole="button"
              accessibilityLabel={`${letter.nameFr} ${t.formLabel[f.pos]}`}
              onPressIn={tapHaptic}
              onPress={() => onLetter(letter.id)}
              style={({ pressed }) => [styles.formCard, pressed && styles.heroPressed]}
            >
              <ArabicText size={compact ? 52 : 64}>{f.text}</ArabicText>
              {showText && (
                <AppText variant="caption" color={colors.inkSoft}>
                  {t.formLabel[f.pos]}
                </AppText>
              )}
            </Pressable>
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
          <View style={styles.shown} accessible accessibilityLabel={t.shownForm}>
            <ArabicText size={compact ? 76 : 96}>{form(letter, step.position)}</ArabicText>
          </View>
        </View>
      </View>
    );
  }

  // Listen and touch, find by the dots, sound → letter: Nour "speaks" in a bubble, like
  // Duolingo's character, and the big speaker replays the sound.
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
  hero: {
    borderRadius: radius.l, backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.gold,
    borderBottomWidth: 8, alignItems: 'center', justifyContent: 'center',
  },
  heroPressed: { transform: [{ scale: 0.97 }] },
  forms: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  formCard: {
    minWidth: 76, paddingHorizontal: space.s, borderRadius: radius.m, backgroundColor: colors.surface,
    borderWidth: 2, borderColor: colors.border, borderBottomWidth: 5, alignItems: 'center',
  },
  shown: {
    minWidth: 150, paddingHorizontal: space.l, borderRadius: radius.l, backgroundColor: colors.goldSoft,
    borderWidth: 3, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center',
  },
});
