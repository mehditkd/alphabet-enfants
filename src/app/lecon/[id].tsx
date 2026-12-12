import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  BigButton,
  colors,
  gentleHaptic,
  Icon,
  Nour,
  ProgressBar,
  radius,
  Screen,
  space,
  successHaptic,
  tapHaptic,
  touch,
  type AnswerState,
} from '../../components';
import { ChoiceCards } from '../../components/lesson/ChoiceCards';
import { ExercisePrompt } from '../../components/lesson/ExercisePrompt';
import { FeedbackBar } from '../../components/lesson/FeedbackBar';
import { LessonEnd } from '../../components/lesson/LessonEnd';
import { QuitSheet } from '../../components/lesson/QuitSheet';
import { allLessons, type Lesson } from '../../core/curriculum';
import {
  ensureActiveProfile,
  getDailyStatus,
  getSettings,
  loadLearner,
  recordLesson,
  saveLearner,
  type Profile,
} from '../../core/db/repo';
import {
  answer,
  check,
  checksOnTouch,
  currentStep,
  endSpeech,
  feedbackSpeech,
  hasChoices,
  instructionFor,
  isFirstRetry,
  next,
  progress,
  result,
  select,
  startLesson,
  STREAK_CHEER,
  type LessonRun,
  type RunResult,
} from '../../core/lesson';
import { letterName, letterSound } from '../../core/phrases';
import { dayKey } from '../../core/streak';
import type { Utterance } from '../../core/voice';
import { fr } from '../../i18n/fr';
import type { SqlDb } from '../../core/db/schema';
import { useDb } from '../../storage/database';
import { phrase, useSpeaking, voice } from '../../voice';

// The lesson screen (A11): one exercise at a time, progress bar on top, one big button at the
// bottom. Petits answer with a single touch; Grands touch a card then "Vérifier". After each
// answer: voice, light vibration, Nour, and the right answer shown calmly if needed. Mistakes
// come back at the end. All the rules live in src/core/lesson.ts (tested).

const t = fr.lessonScreen;
/** Replay the instruction once if the child does nothing for this long. */
const IDLE_REPLAY_MS = 12_000;
/** Remind to press "Continuer" once after this long. */
const IDLE_CONTINUE_MS = 9_000;

type Ctx = { profile: Profile; streak: number; haptics: boolean };

function useLessonData(lesson: Lesson | undefined) {
  const db = useDb();
  const [state, setState] = useState<{ ctx: Ctx; run: LessonRun } | null>(null);
  useEffect(() => {
    if (!lesson) return;
    let alive = true;
    (async () => {
      const now = Date.now();
      const profile = await ensureActiveProfile(db, fr.path.defaultChildName, now);
      const [learner, settings, daily] = await Promise.all([
        loadLearner(db, profile.id),
        getSettings(db),
        getDailyStatus(db, profile.id, dayKey(now)),
      ]);
      if (!alive) return;
      setState({
        ctx: { profile, streak: daily.streak.current, haptics: settings.haptics },
        run: startLesson(lesson, profile.level, learner, now),
      });
    })().catch((e) => console.warn('lesson: load failed', e));
    return () => {
      alive = false;
    };
  }, [db, lesson]);
  return state;
}

/** Writes progress one save after the other (never two transactions at once). */
function useSaver(db: SqlDb, childId: string | undefined) {
  const chain = useRef<Promise<void>>(Promise.resolve());
  return useCallback(
    (job: (db: SqlDb, childId: string) => Promise<unknown>) => {
      if (!childId) return chain.current;
      chain.current = chain.current
        .then(() => job(db, childId))
        .then(() => undefined)
        .catch((e) => console.warn('lesson: save failed', e));
      return chain.current;
    },
    [db, childId],
  );
}

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = useMemo(() => allLessons().find((l) => l.id === id), [id]);
  const data = useLessonData(lesson);
  const db = useDb();
  const speaking = useSpeaking();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compact = height < 720;

  const [run, setRun] = useState<LessonRun | null>(null);
  const [heard, setHeard] = useState(false);
  const [quitting, setQuitting] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [final, setFinal] = useState<RunResult | null>(null);
  const lastPraise = useRef<string | undefined>(undefined);
  const save = useSaver(db, data?.ctx.profile.id);

  useEffect(() => {
    if (data && !run) setRun(data.run);
  }, [data, run]);

  const ctx = data?.ctx;
  const step = run ? currentStep(run) : undefined;
  const level = ctx?.profile.level ?? 'petits';
  const oneTouch = checksOnTouch(level);
  const back = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), []);

  // --- Voice ------------------------------------------------------------------------------

  const sayInstruction = useCallback(
    (r: LessonRun, intro: Utterance[] = []) => {
      const s = currentStep(r);
      if (!s) return;
      const pre = isFirstRetry(r) ? [phrase('lesson.retry')] : [];
      voice.say([...intro, ...pre, ...instructionFor(s)]).then((done) => done && setHeard(true));
    },
    [],
  );

  // A new exercise appears: say its instruction (with a welcome for the very first one).
  const stepKey = step?.key;
  const firstSaid = useRef(false);
  useEffect(() => {
    if (!run || !stepKey || run.phase !== 'answer') return;
    setHeard(false);
    const intro = firstSaid.current ? [] : [phrase(lesson?.tutorial ? 'tuto.hello' : 'lesson.start')];
    firstSaid.current = true;
    const handle = setTimeout(() => sayInstruction(run, intro), 250);
    return () => clearTimeout(handle);
    // Only when the exercise changes (not on every answer).
  }, [stepKey]);

  // Silence when leaving the screen.
  useEffect(() => () => void voice.stop(), []);

  // A child who does nothing hears the instruction again (once), or the "continue" reminder.
  const phase = run?.phase;
  useEffect(() => {
    if (!run || quitting || phase === 'done' || speaking) return;
    const s = currentStep(run);
    if (!s) return;
    const waitingAnswer = phase === 'answer' && hasChoices(s) && run.selected === undefined;
    const ms = waitingAnswer ? IDLE_REPLAY_MS : IDLE_CONTINUE_MS;
    const handle = setTimeout(() => {
      if (waitingAnswer) sayInstruction(run);
      else voice.say(phrase(phase === 'answer' && hasChoices(s) ? 'instr.check' : 'instr.continue'));
    }, ms);
    return () => clearTimeout(handle);
    // Re-armed after each action; `speaking` going false after the reminder re-arms it once more,
    // which is fine: a reminder every ~10 s at most, and only while the child is idle.
  }, [run, phase, quitting, speaking, sayInstruction]);

  // --- Actions ----------------------------------------------------------------------------

  const afterCheck = useCallback(
    (checked: LessonRun) => {
      if (checked.phase !== 'feedback') return;
      const s = currentStep(checked)!;
      const said = feedbackSpeech(checked, Math.random, lastPraise.current);
      if (checked.lastCorrect) lastPraise.current = said[0]?.id;
      setFeedbackText(said[0]?.text ?? '');
      if (ctx?.haptics) (checked.lastCorrect ? successHaptic : gentleHaptic)();
      voice.say(said);
      save((d, child) => saveLearner(d, child, checked.learner, s.skills));
    },
    [ctx?.haptics, save],
  );

  const onCard = useCallback(
    (choice: string) => {
      if (!run || run.phase !== 'answer') return;
      if (oneTouch) {
        const checked = answer(run, choice, Date.now());
        setRun(checked);
        afterCheck(checked);
      } else {
        voice.stop();
        setRun(select(run, choice));
      }
    },
    [run, oneTouch, afterCheck],
  );

  const onCheck = useCallback(() => {
    if (!run) return;
    const checked = check(run, Date.now());
    setRun(checked);
    afterCheck(checked);
  }, [run, afterCheck]);

  const finish = useCallback(
    (done: LessonRun) => {
      const now = Date.now();
      const r = result(done, now);
      setFinal(r);
      voice.say(endSpeech(r.stars));
      save(async (d, child) => {
        await saveLearner(d, child, done.learner, r.skills);
        await recordLesson(d, child, r, now);
      });
    },
    [save],
  );

  const onContinue = useCallback(() => {
    if (!run) return;
    voice.stop();
    const n = next(run);
    setRun(n);
    if (n.phase === 'done') finish(n);
  }, [run, finish]);

  const onLetter = useCallback((letterId: string) => {
    voice.say([letterName(letterId), letterSound(letterId)]);
  }, []);

  // Back arrow and Android back button: ask first.
  const askQuit = useCallback(() => {
    tapHaptic();
    setQuitting(true);
    voice.say(phrase('lesson.quit_ask'));
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (final) return false;
      setQuitting((q) => !q);
      return true;
    });
    return () => sub.remove();
  }, [final]);

  const quit = useCallback(() => {
    voice.stop();
    // Answers already given are saved (mastery); the lesson itself is not marked as done.
    save(async () => undefined).then(back);
  }, [save, back]);

  // --- Render -----------------------------------------------------------------------------

  if (!lesson) {
    return (
      <Screen style={styles.centered}>
        <Nour size={150} mood="gentle" />
        <AppText variant="title" center>
          {t.unknown}
        </AppText>
        <BigButton size="big" label={t.back} icon={<Icon name="arrow" size={26} color={colors.onColor} />} onPress={back} />
      </Screen>
    );
  }

  if (!run || !ctx) {
    return (
      <View style={[styles.root, styles.centered]} accessibilityLabel={fr.path.loading}>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <Nour size={140} />
      </View>
    );
  }

  if (run.phase === 'done' || !step) {
    const r = final ?? result(run, Date.now());
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <LessonEnd
          stars={r.stars}
          score={level === 'grands' ? { correct: r.correct, total: r.total } : undefined}
          streak={ctx.streak}
          color={ctx.profile.lanternColor}
          onContinue={() => save(async () => undefined).then(back)}
        />
      </>
    );
  }

  const pr = progress(run);
  const inFeedback = run.phase === 'feedback';
  const choiceStep = hasChoices(step);
  const stateOf = (c: string): AnswerState => {
    if (!inFeedback) return run.selected === c ? 'selected' : 'idle';
    if (c === run.selected) return run.lastCorrect ? 'correct' : 'notYet';
    if (c === step.target) return 'revealed';
    return 'dimmed';
  };
  const nourMood = inFeedback ? (run.lastCorrect ? 'success' : 'gentle') : 'idle';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.quit}
          onPress={askQuit}
          hitSlop={10}
          style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}
        >
          <Icon name="arrow" size={30} color={colors.inkSoft} />
        </Pressable>
        <ProgressBar done={pr.done} total={pr.total} tone={run.correctStreak >= STREAK_CHEER ? 'gold' : 'success'} style={styles.bar} />
        <Nour size={60} streak={ctx.streak} color={ctx.profile.lanternColor} mood={nourMood} playKey={run.attempts.length} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: 200 + insets.bottom }]}
        scrollEnabled={compact}
        key={step.key}
      >
        <ExercisePrompt
          step={step}
          showText={level === 'grands'}
          speaking={speaking}
          invite={!heard && !speaking}
          onSpeaker={() => sayInstruction(run)}
          onLetter={onLetter}
          compact={compact}
        />
        {choiceStep && (
          <ChoiceCards
            choices={step.choices}
            stateOf={stateOf}
            onPress={onCard}
            maxSide={compact ? 128 : 156}
          />
        )}
      </ScrollView>

      {!inFeedback && (!choiceStep || !oneTouch) && (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + space.m }]}>
          <View style={styles.bottomInner}>
            {!choiceStep ? (
              <BigButton size="big" variant="success" label={t.continue} onPress={onContinue} />
            ) : (
              <BigButton size="big" label={t.check} disabled={run.selected === undefined} onPress={onCheck} />
            )}
          </View>
        </View>
      )}

      {inFeedback && (
        <FeedbackBar
          key={`${step.key}-fb`}
          correct={!!run.lastCorrect}
          message={feedbackText}
          answerId={run.lastCorrect ? undefined : step.target}
          onContinue={onContinue}
        />
      )}

      {quitting && (
        <QuitSheet
          color={ctx.profile.lanternColor}
          onStay={() => {
            setQuitting(false);
            sayInstruction(run);
          }}
          onQuit={quit}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: 'center', justifyContent: 'center' },
  top: {
    flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: space.m, paddingTop: space.xs,
    width: '100%', maxWidth: 640, alignSelf: 'center',
  },
  close: { width: touch.min - 8, height: touch.min - 8, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  bar: { flex: 1 },
  body: { flexGrow: 1, justifyContent: 'center', gap: space.xl, paddingHorizontal: space.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.m, paddingTop: space.s, backgroundColor: colors.background },
  bottomInner: { width: '100%', maxWidth: 640, alignSelf: 'center' },
});
