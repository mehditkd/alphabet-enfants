import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AnswerCard,
  AppText,
  ArabicText,
  BigButton,
  colors,
  gentleHaptic,
  Icon,
  Nour,
  ProgressBar,
  radius,
  Screen,
  space,
  SpeakerButton,
  successHaptic,
  type AnswerState,
  type ColorName,
} from '../components';
import { LANTERN_COLORS } from '../core/db/repo';
import { form, getLetter } from '../core/letters';
import { GLOW_THRESHOLDS, type NourMood } from '../core/nour';
import { fr } from '../i18n/fr';

// Living style guide: every base component in one place, playable as a mini exercise,
// so reviewers (and Mehdi) can check the charter on a real phone.

const t = fr.charter;
const SWATCHES: ColorName[] = ['background', 'surface', 'ink', 'primary', 'gold', 'success', 'gentle', 'locked'];
const CHOICES = ['ba', 'ta', 'tha'] as const;
const ANSWER = 'ba';
const STEPS = 5;

export default function Charter() {
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [mood, setMood] = useState<NourMood>('idle');
  const [play, setPlay] = useState(0);
  const [streak, setStreak] = useState(3);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    Speech.stop();
  }, []);

  const speak = () => {
    // Temporary: the Voice interface (A03) will replace direct expo-speech calls.
    Speech.stop();
    setSpeaking(true);
    Speech.speak(t.speakerHint, {
      language: 'fr-FR',
      rate: 0.9,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSpeaking(false), 4000);
  };

  const stateOf = (id: string): AnswerState => {
    if (!checked) return selected === id ? 'selected' : 'idle';
    if (id === selected) return id === ANSWER ? 'correct' : 'notYet';
    if (id === ANSWER) return 'revealed';
    return 'dimmed';
  };

  const check = () => {
    setChecked(true);
    const ok = selected === ANSWER;
    if (ok) successHaptic();
    else gentleHaptic();
    showMood(ok ? 'success' : 'gentle');
  };

  const showMood = (m: NourMood) => {
    setMood(m);
    setPlay((p) => p + 1);
  };

  const next = () => {
    setChecked(false);
    setSelected(null);
    setDone((d) => (d >= STEPS ? 1 : d + 1));
  };

  const right = checked && selected === ANSWER;

  return (
    <Screen scroll>
      <View style={styles.header}>
        <BigButton label={t.back} variant="secondary" block={false} onPress={() => router.back()} icon={<Icon name="arrow" size={22} color={colors.primary} />} />
      </View>
      <AppText variant="display">{t.title}</AppText>
      <AppText color={colors.inkSoft}>{t.subtitle}</AppText>

      <Section title={t.nour}>
        <AppText variant="caption" color={colors.inkSoft}>{t.nourHint}</AppText>
        <View style={styles.center}>
          <Nour mood={mood} playKey={play} streak={streak} size={220} onMoodEnd={() => setMood('idle')} />
        </View>
        <View style={styles.wrap}>
          <BigButton label={t.nourIdle} variant="secondary" block={false} onPress={() => showMood('idle')} />
          <BigButton label={t.nourSuccess} variant="success" block={false} onPress={() => showMood('success')} />
          <BigButton label={t.nourGentle} variant="secondary" block={false} onPress={() => showMood('gentle')} />
          <BigButton label={t.nourCelebrate} variant="gold" block={false} onPress={() => showMood('celebrate')} />
        </View>
        <View style={styles.row}>
          <BigButton label="−" accessibilityHint={t.nourLess} variant="secondary" block={false} style={styles.step} onPress={() => setStreak((d) => Math.max(0, d - 1))} />
          <AppText style={styles.flexCenter}>{t.nourStreak(streak)}</AppText>
          <BigButton label="+" accessibilityHint={t.nourMore} variant="secondary" block={false} style={styles.step} onPress={() => setStreak((d) => d + 1)} />
        </View>
        <AppText variant="caption" color={colors.inkSoft}>{t.nourLevels}</AppText>
        <View style={styles.wrap}>
          {GLOW_THRESHOLDS.map((d) => (
            <Nour key={d} streak={d} size={96} />
          ))}
        </View>
        <AppText variant="caption" color={colors.inkSoft}>{t.nourColors}</AppText>
        <View style={styles.wrap}>
          {LANTERN_COLORS.map((c) => (
            <Nour key={c} color={c} streak={streak} size={96} />
          ))}
        </View>
      </Section>

      <Section title={t.progress}>
        <ProgressBar done={done} total={STEPS} />
        <ProgressBar done={done} total={STEPS} tone="gold" />
      </Section>

      <Section title={t.speaker}>
        <View style={styles.row}>
          <SpeakerButton onPress={speak} speaking={speaking} invite={!speaking} />
          <AppText style={styles.flex}>{t.speakerHint}</AppText>
        </View>
      </Section>

      <Section title={t.cards}>
        <AppText variant="caption" color={colors.inkSoft}>{t.cardsHint}</AppText>
        <View style={styles.cards}>
          {CHOICES.map((id) => {
            const l = getLetter(id);
            return (
              <AnswerCard
                key={id}
                arabic={l.char}
                accessibilityLabel={l.nameFr}
                size={100}
                state={stateOf(id)}
                onPress={() => setSelected(id)}
              />
            );
          })}
        </View>
        {checked ? (
          <BigButton label={fr.common.continue} variant={right ? 'success' : 'primary'} onPress={next} />
        ) : (
          <BigButton label={fr.common.check} onPress={check} disabled={!selected} />
        )}
      </Section>

      <Section title={t.buttons}>
        <BigButton label={t.primary} onPress={() => {}} />
        <BigButton label={t.success} variant="success" onPress={() => {}} />
        <BigButton label={t.gold} variant="gold" onPress={() => {}} icon={<Icon name="star" size={24} color={colors.goldInk} />} />
        <BigButton label={t.secondary} variant="secondary" onPress={() => {}} />
        <BigButton label={t.disabled} onPress={() => {}} disabled />
      </Section>

      <Section title={t.typography}>
        <AppText variant="title">{t.latinTitle}</AppText>
        <AppText>{t.latinSample}</AppText>
        <View style={styles.forms}>
          {(['final', 'medial', 'initial', 'isolated'] as const).map((p) => (
            <ArabicText key={p} size={56}>{form(getLetter('ba'), p)}</ArabicText>
          ))}
        </View>
      </Section>

      <Section title={t.colors}>
        <View style={styles.swatches}>
          {SWATCHES.map((c) => (
            <View key={c} style={styles.swatchItem}>
              <View style={[styles.swatch, { backgroundColor: colors[c] }]} />
              <AppText variant="caption" color={colors.inkSoft}>{c}</AppText>
            </View>
          ))}
        </View>
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="title">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row' },
  section: {
    gap: space.m,
    padding: space.m,
    backgroundColor: colors.surface,
    borderRadius: radius.l,
    borderWidth: 2,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  flex: { flex: 1 },
  flexCenter: { flex: 1, textAlign: 'center' },
  center: { alignItems: 'center' },
  step: { width: 80 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  cards: { flexDirection: 'row-reverse', justifyContent: 'center', gap: space.m, paddingTop: space.s },
  forms: { flexDirection: 'row', justifyContent: 'space-around' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  swatchItem: { alignItems: 'center', gap: space.xs, width: 76 },
  swatch: { width: 56, height: 56, borderRadius: radius.s, borderWidth: 2, borderColor: colors.border },
});
