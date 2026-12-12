import { Pressable, StyleSheet, View } from 'react-native';
import { instructionFor, type Step } from '../../core/lesson';
import { form, getLetter, type Position } from '../../core/letters';
import { fr } from '../../i18n/fr';
import { tapHaptic } from '../haptics';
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

/** The top of an exercise: what to look at or listen to. One clear thing per screen. */
export function ExercisePrompt({ step, showText, speaking, invite, onSpeaker, onLetter, compact }: Props) {
  const t = fr.lessonScreen;
  const letter = getLetter(step.target);
  const said = instructionFor(step);
  const text = said.find((u) => u.lang === 'fr')?.text ?? '';
  const written = showText && text ? (
    <AppText variant="title" center>
      {text}
    </AppText>
  ) : null;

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

  // Listen and touch, find by the dots, sound → letter: the prompt is the voice itself.
  return (
    <View style={styles.center}>
      <SpeakerButton size={compact ? 96 : 120} speaking={speaking} invite={invite} onPress={onSpeaker} accessibilityLabel={t.listen} />
      {written}
    </View>
  );
}

const styles = StyleSheet.create({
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
