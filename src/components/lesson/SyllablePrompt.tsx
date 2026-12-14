import { StyleSheet, View } from 'react-native';
import type { Step } from '../../core/lesson';
import { parseSyllable, syllableLatin } from '../../core/syllables';
import { fr } from '../../i18n/fr';
import { Nour } from '../Nour';
import { Sink } from '../Sink';
import { SpeakerButton } from '../SpeakerButton';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';
import { VowelSyllable } from '../VowelSyllable';
import { TouchHalo } from './ExercisePrompt';

type Props = {
  step: Step;
  /** Grands also read short written explanations (SPEC §1). */
  showText: boolean;
  speaking: boolean;
  /** True until the child has heard the instruction once: the speaker invites to be pressed. */
  invite: boolean;
  /** Replays the instruction. */
  onSpeaker: () => void;
  /** Says a syllable (discover screen: every touch counts). */
  onSyllable: (syllableId: string) => void;
  compact?: boolean;
  /** Discover: the child has not touched a syllable yet (the big one invites to be touched). */
  inviteTouch?: boolean;
};

const t = fr.lessonScreen;
export const latinOf = (id: string) => syllableLatin(id, fr.vowels.consonants, fr.vowels.sounds);

/**
 * The top of a short-vowel exercise (A40c, section 4). The vowel mark is always drawn in its
 * own colour: it is the one thing that changes the sound.
 * - discover-vowel: the first letter of the lesson big with the new mark, to touch and hear,
 *   the name of the mark, and four more letters with it (each one speaks);
 * - listen-syllable: Nour « says » a syllable (speaker in a bubble), the child touches it below;
 * - read-syllable (Grands): a syllable to read, the child touches how it sounds below (the
 *   name of the mark is only written after a mistake, in the result banner: it is the answer).
 */
export function SyllablePrompt({ step, showText, speaking, invite, onSpeaker, onSyllable, compact, inviteTouch }: Props) {
  const { vowel } = parseSyllable(step.target);

  if (step.kind === 'discover-vowel') {
    const side = compact ? 170 : 210;
    const tile = compact ? 64 : 72;
    const others = (step.pool ?? []).filter((id) => id !== step.target).slice(0, 4);
    return (
      <View style={styles.center}>
        <View>
          <TouchHalo active={!!inviteTouch} size={side} radiusPx={radius.l} />
          <Sink
            accessibilityLabel={`${t.syllable(latinOf(step.target))}, ${t.touchSyllable}`}
            onPress={() => onSyllable(step.target)}
            edgeColor={colors.gold}
            edge={7}
            height={side}
            borderRadius={radius.l}
            style={{ width: side }}
            faceStyle={styles.hero}
          >
            <VowelSyllable id={step.target} size={Math.round(side * 0.56)} />
          </Sink>
        </View>
        <View style={styles.row}>
          <SpeakerButton size={64} speaking={speaking} invite={invite && !inviteTouch} onPress={onSpeaker} />
          <View style={styles.nameCol}>
            <AppText variant="display" color={colors.plum}>
              {t.vowelName[vowel]}
            </AppText>
            {showText && (
              <AppText variant="caption" bold color={colors.inkSoft}>
                {t.vowelHint[vowel]}
              </AppText>
            )}
          </View>
        </View>
        {others.length > 0 && (
          <View style={styles.strip}>
            {others.map((id) => (
              <Sink
                key={id}
                accessibilityLabel={t.syllable(latinOf(id))}
                onPress={() => onSyllable(id)}
                edgeColor={colors.borderStrong}
                height={tile}
                borderRadius={radius.m}
                style={{ width: tile }}
                faceStyle={styles.tile}
              >
                <VowelSyllable id={id} size={Math.round(tile * 0.5)} />
              </Sink>
            ))}
          </View>
        )}
        {inviteTouch && showText && (
          <AppText variant="body" bold center color={colors.inkSoft}>
            {t.touchSyllable}
          </AppText>
        )}
      </View>
    );
  }

  if (step.kind === 'read-syllable') {
    return (
      <View style={styles.center}>
        <View style={styles.row}>
          <SpeakerButton size={64} speaking={speaking} invite={invite} onPress={onSpeaker} />
          <View style={styles.shown} accessible accessibilityLabel={t.shownSyllableHidden}>
            <VowelSyllable id={step.target} size={compact ? 84 : 104} />
          </View>
        </View>
      </View>
    );
  }

  // listen-syllable: like the other listening exercises, Nour « speaks » in a bubble.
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
  center: { alignItems: 'center', gap: space.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  nameCol: { alignItems: 'flex-start', gap: 2, flexShrink: 1 },
  hero: { backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  // Right to left, like the letters.
  strip: { flexDirection: 'row-reverse', gap: space.s, justifyContent: 'center' },
  tile: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  shown: {
    minWidth: 150, paddingHorizontal: space.l, borderRadius: radius.l, backgroundColor: colors.goldSoft,
    borderWidth: 3, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center',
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
});
