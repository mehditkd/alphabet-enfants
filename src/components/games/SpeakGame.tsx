// A61 — speaking: « Répète après moi » (repeat) and « Quel son fait cette lettre ? » (say-sound).
// The child presses the microphone and says the sound; the recording stops by itself; the child
// hears their own voice, then the model, to compare. Not graded (core/speech.ts explains why),
// unless an adult checks with « Bien dit / À refaire » (setting « Je vérifie la prononciation »).

import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { getLetter } from '../../core/letters';
import { letterSound, phrase } from '../../core/phrases';
import type { Utterance } from '../../core/voice';
import { useMicrophone } from '../../voice/microphone';
import { voice } from '../../voice';
import { AnswerCard } from '../AnswerCard';
import { BigButton } from '../BigButton';
import { tapHaptic } from '../haptics';
import { Icon } from '../Icon';
import { SpeakerButton } from '../SpeakerButton';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';
import { gameText, useCellSide, type GameProps } from './shared';

type Props = GameProps & { adultChecks: boolean };

/** How many « À refaire » before moving on anyway (the child must never be stuck). */
const MAX_TRIES = 3;

export function SpeakGame(p: Props) {
  const target = p.step.target;
  const isRepeat = p.step.kind === 'repeat';
  const mic = useMicrophone();
  const [stage, setStage] = useState<'say' | 'compare' | 'judge'>('say');
  const [playing, setPlaying] = useState<'you' | 'model' | null>(null);
  const [silentCount, setSilentCount] = useState(0);
  const [heardModel, setHeardModel] = useState(false);
  const tries = useRef(0);
  const side = useCellSide(1, p.compact ? 170 : 210);
  const pulse = useSharedValue(0);
  pulse.value = withTiming(mic.state === 'listening' ? mic.level : 0, { duration: 80 });
  const halo = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 0.45 }], opacity: 0.25 + pulse.value * 0.4 }));
  const model: Utterance = letterSound(target);

  // After a recording: your voice, then the model.
  useEffect(() => {
    if (mic.state === 'heard') {
      let alive = true;
      (async () => {
        setStage('compare');
        setPlaying('you');
        await mic.playBack();
        if (!alive) return;
        setPlaying('model');
        await voice.say([model]);
        if (!alive) return;
        setPlaying(null);
        setStage('judge');
        // The app cannot judge the pronunciation (docs/RECOGNITION.md): the child compares.
        if (!p.adultChecks) void voice.say([phrase('instr.same_prompt')]);
      })();
      return () => {
        alive = false;
      };
    }
    if (mic.state === 'silent') {
      setSilentCount((n) => n + 1);
      void voice.say([phrase('instr.not_heard')]);
    }
    if (mic.state === 'tooLong') void voice.say([phrase('instr.too_long')]);
    return undefined;
  }, [mic.state]);

  const press = () => {
    if (p.haptics) tapHaptic();
    if (mic.state === 'listening') mic.stop();
    else {
      void voice.stop();
      void mic.start();
    }
  };
  const again = () => {
    tries.current += 1;
    if (tries.current >= MAX_TRIES) {
      p.onDone({ missed: [target], scored: p.adultChecks });
      return;
    }
    mic.reset();
    setStage('say');
  };

  const letterCard = (
    <AnswerCard arabic={getLetter(target).char} size={side} state={stage === 'judge' ? 'correct' : 'idle'} accessibilityLabel={getLetter(target).nameFr} />
  );

  // Without a microphone the exercise still works: say it aloud, then hear the right sound.
  if (mic.state === 'denied') {
    return (
      <View style={styles.col}>
        {letterCard}
        <SpeakerButton
          onPress={() => {
            setHeardModel(true);
            void voice.say([model]);
          }}
          invite={!heardModel}
          accessibilityLabel={gameText.hearAnswer}
        />
        <AppText variant="body" center>{gameText.micDenied}</AppText>
        {heardModel && <BigButton size="big" variant="success" label={gameText.good} onPress={() => p.onDone({ missed: [], scored: false })} />}
        <AppText variant="caption" center color={colors.inkSoft}>{gameText.micDeniedParent}</AppText>
      </View>
    );
  }

  return (
    <View style={styles.col}>
      {letterCard}
      {(isRepeat || silentCount >= 2 || stage !== 'say') && (
        <View style={styles.row}>
          <SpeakerButton
            onPress={() => void voice.say([model])}
            speaking={playing === 'model'}
            invite={isRepeat ? p.invite : silentCount >= 2}
            accessibilityLabel={isRepeat ? gameText.model : gameText.hearAnswer}
          />
        </View>
      )}

      {stage === 'say' && (
        <View style={styles.micWrap}>
          <Animated.View style={[styles.halo, halo]} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={mic.state === 'listening' ? gameText.micStop : gameText.mic}
            onPress={press}
            style={({ pressed }) => [styles.mic, mic.state === 'listening' && styles.micOn, { transform: [{ scale: pressed ? 0.95 : 1 }] }]}
          >
            <Icon name="mic" size={56} color={colors.onColor} />
          </Pressable>
          <AppText variant="body" center color={colors.inkSoft}>
            {mic.state === 'listening' ? gameText.micListening : mic.state === 'silent' ? gameText.notHeard : mic.state === 'tooLong' ? gameText.tooLong : ''}
          </AppText>
        </View>
      )}

      {stage === 'compare' && (
        <View style={styles.row}>
          <Chip label={gameText.yourVoice} on={playing === 'you'} />
          <Chip label={gameText.model} on={playing === 'model'} />
        </View>
      )}

      {stage === 'judge' && !p.adultChecks && (
        <View style={styles.col}>
          <AppText variant="body" bold center>{gameText.samePrompt}</AppText>
          <View style={styles.row}>
            <BigButton label={gameText.again} variant="secondary" onPress={again} />
            <BigButton label={gameText.sameAsModel} variant="success" onPress={() => p.onDone({ missed: [], scored: false })} />
          </View>
        </View>
      )}
      {stage === 'judge' && p.adultChecks && (
        <View style={styles.col}>
          <AppText variant="caption" center color={colors.inkSoft}>{gameText.parentCheck}</AppText>
          <View style={styles.row}>
            <BigButton label={gameText.parentAgain} variant="secondary" onPress={again} />
            <BigButton label={gameText.parentGood} variant="success" onPress={() => p.onDone({ missed: tries.current > 0 ? [target] : [], scored: true })} />
          </View>
        </View>
      )}
    </View>
  );
}

function Chip({ label, on }: { label: string; on: boolean }) {
  return (
    <View style={[styles.chip, on && styles.chipOn]}>
      <Icon name="speaker" size={22} color={on ? colors.onColor : colors.primary} waves={on ? 2 : 0} />
      <AppText variant="caption" bold color={on ? colors.onColor : colors.primary}>{label}</AppText>
    </View>
  );
}

const MIC = 112;
const styles = StyleSheet.create({
  col: { gap: space.l, alignItems: 'center' },
  row: { flexDirection: 'row', gap: space.m, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' },
  micWrap: { alignItems: 'center', justifyContent: 'center', gap: space.m, minHeight: MIC + 60 },
  halo: { position: 'absolute', top: 0, width: MIC, height: MIC, borderRadius: radius.round, backgroundColor: colors.success },
  mic: { width: MIC, height: MIC, borderRadius: radius.round, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  micOn: { backgroundColor: colors.successDark },
  chip: { flexDirection: 'row', gap: space.xs, alignItems: 'center', paddingHorizontal: space.m, paddingVertical: space.s, borderRadius: radius.round, borderWidth: 2, borderColor: colors.primary },
  chipOn: { backgroundColor: colors.primary },
});
