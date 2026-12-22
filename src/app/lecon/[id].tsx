import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  cardArabicSize,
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
import { OpeningCards } from '../../components/lesson/OpeningCards';
import { ComboBadge } from '../../components/lesson/ComboBadge';
import { ExerciseHeading, ExercisePrompt } from '../../components/lesson/ExercisePrompt';
import { FeedbackBar } from '../../components/lesson/FeedbackBar';
import { Guided } from '../../components/lesson/GuideLight';
import { DayProgress } from '../../components/lesson/DayProgress';
import { LessonEnd } from '../../components/lesson/LessonEnd';
import { UnitCelebration } from '../../components/lesson/UnitCelebration';
import { celebrationAfter, withLesson, type Celebration } from '../../core/celebration';
import { TreasureReveal } from '../../components/lesson/TreasureReveal';
import { newlyUnlocked, progressAfter, type Treasure, type TreasureProgress } from '../../core/treasures';
import { LessonIntro } from '../../components/lesson/LessonIntro';
import { QuitSheet } from '../../components/lesson/QuitSheet';
import { StepTransition } from '../../components/lesson/StepTransition';
import { TraceBoard } from '../../components/lesson/TraceBoard';
import { AssembleBoard } from '../../components/lesson/AssembleBoard';
import { VerseBoard } from '../../components/lesson/VerseBoard';
import { GameBoard, type GameOutcome } from '../../components/games/GameBoard';
import { LightBurst } from '../../components/lesson/LightBurst';
import { isGame } from '../../core/games';
import { latinOf, SyllablePrompt } from '../../components/lesson/SyllablePrompt';
import { VowelSyllable } from '../../components/VowelSyllable';
import { allLessons, OPENING_KINDS, SYLLABLE_KINDS, type Lesson } from '../../core/curriculum';
import { parseSyllable, syllableSpeech } from '../../core/syllables';
import type { Learner } from '../../core/mastery';
import { buildDailyReview, DAILY_REVIEW_ID } from '../../core/dailyReview';
import {
  ensureActiveProfile,
  getDailyStatus,
  getSettings,
  lessonStars,
  loadLearner,
  markInstructionsHeard,
  saveFlashBest,
  recordLesson,
  dayHistory,
  treasureProgress,
  type DayHistory,
  saveLearner,
  type Profile,
} from '../../core/db/repo';
import {
  afterAnswerSpeech,
  answer,
  assembleDone,
  gameDone,
  isSpeaking,
  answerSound,
  autoPrompt,
  check,
  checksOnTouch,
  currentStep,
  feedbackSpeech,
  hasChoices,
  instructionFor,
  isFinishedWork,
  isFirstRetry,
  isVerseWork,
  verseDone,
  openingNames,
  next,
  progress,
  result,
  select,
  startLesson,
  STREAK_CHEER,
  traceDone,
  type LessonRun,
  type RunResult,
} from '../../core/lesson';
import { lessonIntro } from '../../core/lessonScreens';
import { choiceAllowed, guidedCheck, guidedTouch, guideTarget, isGuided, tutorialActive, tutorialLines } from '../../core/tutorial';
import { getLetter } from '../../core/letters';
import { canContinue, colourDots, dotsHint, formsStrip, headingKey, showDotsClue } from '../../core/recognition';
import { createOnceGate, createTimerBag, MOTION } from '../../core/motion';
import { letterHeard, letterName } from '../../core/phrases';
import { afterLesson, dayCelebration, weekStrip, type DayCelebration, type WeekDay } from '../../core/dayProgress';
import { computeStreak, dayKey, goalProgress } from '../../core/streak';
import type { Utterance } from '../../core/voice';
import { fr } from '../../i18n/fr';
import type { SqlDb } from '../../core/db/schema';
import { useDb } from '../../storage/database';
import { phrase, useSpeaking, voice } from '../../voice';
import { playSound, prepareSounds, setSoundsEnabled } from '../../sound';

// The lesson screen (A11): one exercise at a time, progress bar on top, one big button at the
// bottom. Petits answer with a single touch; Grands touch a card then "Vérifier".
// A08 (Mehdi, « comme Duolingo »): the voice only says the Arabic content; French instructions
// are spoken to Petits only the first times they meet an exercise kind (speaker button to
// replay). Each answer gets a short non-musical sound, a light vibration and Nour — no spoken
// praise. After a mistake, only the right answer is said, in Arabic. Rules: src/core/lesson.ts.
// A09b: exercises slide in and out, cards pop in, every press sinks (src/core/motion.ts); a very
// fast double tap answers or advances only once.
// A09c: every lesson opens on a start screen (letters of the lesson, one dot per exercise, « C'est
// parti ! ») and ends on a screen whose tiles count up. The clock starts on « C'est parti ! ».
// A12: recognition exercises (src/core/recognition.ts): the new letter must be touched once
// before « Continuer »; find-by-dots colours the dots and shows a clue that fades as the letter
// is learnt; match-forms shows the forms of the letter in the result banner.
// A14: tracing (src/core/tracing.ts, TraceBoard): the child writes the letter stroke by stroke;
// the result banner comes when the whole letter is written (always green: the letter is done;
// it counts as right for mastery only without Nour's demonstration). No « Continuer » before.
// A16: the first lesson is a tutorial (src/core/tutorial.ts): the first time each gesture comes,
// Nour's light shows it (GuideLight) and only that gesture works; then « À toi maintenant ! ».
// A40a: section 2 also finds a letter coloured inside a chain of joined letters (find-in-word)
// and writes the joined forms (TraceBoard `form`, templates of A13b).
// A40c: section 4 reads letters with a short vowel (SyllablePrompt, core/syllables.ts): the cards
// show syllables (mark in its own colour) or, for Grands' reading, how they sound in Latin letters.
// A40a2: « J'assemble » (AssembleBoard, core/assemble.ts): the child touches the letters of a
// chain in reading order; like a tracing, the result banner comes when the chain is complete.
// A22: a lesson that finishes a unit (or a section) ends on its celebration (src/core/celebration.ts),
// after the stars and the day screen.
// A40b: section 3 shows the openings of surahs (official text, src/core/openings.ts): discover one
// (its letters touched and heard), read it (which letters?), find it by ear among others.

const t = fr.lessonScreen;

type Ctx = {
  profile: Profile;
  streak: number;
  haptics: boolean;
  spoken: Record<string, number>;
  /** A61: an adult checks pronunciation; best flash score of the child. */
  speakingCheck: boolean;
  flashBest: number;
  /** A64: lessons finished before this one (Nour grows with them). */
  lessonsDone: number;
  /** A16: this lesson is the tutorial and the child has never finished it. */
  tutorial: boolean;
  /** A20: lessons per day and paused days, for the day screen after the lesson. */
  history: DayHistory;
  /** A22: the path when the lesson started (finished lessons, mastery), to see if a unit ends. */
  pathBefore: { stars: ReadonlyMap<string, number>; learner: Learner };
  /** A21: stars and best streak before this lesson, to see which treasures it wins. */
  treasures: TreasureProgress;
};

/** A20: what this lesson did for the day (streak, goal), computed without reading the db again. */
function dayAfter(ctx: Ctx, now: number): { celebration: DayCelebration; week: WeekDay[]; bestStreak: number } {
  const today = dayKey(now);
  const { lessonsByDay, paused } = ctx.history;
  const active = Object.keys(lessonsByDay);
  const todayBefore = lessonsByDay[today] ?? 0;
  const before = {
    goal: goalProgress(todayBefore, ctx.profile.dailyGoal),
    streak: computeStreak(active, paused, today),
  };
  const after = afterLesson(active, paused, today, todayBefore, ctx.profile.dailyGoal);
  const celebration = dayCelebration(before, after);
  return {
    celebration,
    week: weekStrip([...active, today], paused, today, { freshToday: celebration.streakUp }),
    bestStreak: after.streak.best,
  };
}

/**
 * Loads the child and starts the lesson. A curriculum lesson is known in advance; the daily
 * review (A15) is built here from the child's mastery and finished lessons. `missing` = the id
 * matches no lesson (or there is nothing to review).
 */
function useLessonData(id: string | undefined) {
  const db = useDb();
  const [state, setState] = useState<{ ctx: Ctx; run: LessonRun; lesson: Lesson } | { missing: true } | null>(null);
  useEffect(() => {
    const fixed = id === DAILY_REVIEW_ID ? undefined : allLessons().find((l) => l.id === id);
    if (!fixed && id !== DAILY_REVIEW_ID) {
      setState({ missing: true });
      return;
    }
    let alive = true;
    (async () => {
      const now = Date.now();
      const profile = await ensureActiveProfile(db, fr.path.defaultChildName, now);
      const [learner, settings, daily, stars, history, treasures] = await Promise.all([
        loadLearner(db, profile.id),
        getSettings(db),
        getDailyStatus(db, profile.id, dayKey(now)),
        // Finished lessons: the tutorial (A16) and the daily review (A15) both need them.
        lessonStars(db, profile.id),
        dayHistory(db, profile.id),
        treasureProgress(db, profile.id, dayKey(now)),
      ]);
      if (!alive) return;
      const lesson = fixed ?? buildDailyReview(learner, new Set(stars.keys()), profile.level, now, fr.dailyReview.title);
      if (!lesson) {
        setState({ missing: true });
        return;
      }
      setSoundsEnabled(settings.sounds);
      prepareSounds();
      setState({
        lesson,
        ctx: {
          profile,
          streak: daily.streak.current,
          haptics: settings.haptics,
          spoken: settings.spokenInstructions,
          speakingCheck: settings.speakingCheck,
          flashBest: settings.flashBest[profile.id] ?? 0,
          lessonsDone: stars.size,
          tutorial: tutorialActive(lesson, stars),
          history,
          pathBefore: { stars, learner },
          treasures,
        },
        run: startLesson(lesson, profile.level, learner, now),
      });
    })().catch((e) => console.warn('lesson: load failed', e));
    return () => {
      alive = false;
    };
  }, [db, id]);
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

/** The short word written in the result banner (praise or calm correction), never spoken. */
function feedbackText_(run: LessonRun, last: { current: string | undefined }): string {
  const said = feedbackSpeech(run, Math.random, last.current);
  if (run.lastCorrect) last.current = said[0]?.id;
  return said[0]?.text ?? '';
}

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const loaded = useLessonData(id);
  const data = loaded && 'run' in loaded ? loaded : null;
  const lesson = data?.lesson;
  const db = useDb();
  const speaking = useSpeaking();
  const insets = useSafeAreaInsets();
  const { height, width: windowWidth } = useWindowDimensions();
  const compact = height < 720;

  const [run, setRun] = useState<LessonRun | null>(null);
  const [started, setStarted] = useState(false);
  const [heard, setHeard] = useState(false);
  const [quitting, setQuitting] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [final, setFinal] = useState<RunResult | null>(null);
  const [day, setDay] = useState<{ celebration: DayCelebration; week: WeekDay[] } | null>(null);
  const [showDay, setShowDay] = useState(false);
  // A22: a unit (or a section) finished by this lesson, celebrated after the day screen.
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  // A21: treasures won by this lesson, shown after the stars and the day screens.
  const [won, setWon] = useState<Treasure[]>([]);
  const [showTreasure, setShowTreasure] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // Touches of the big letter on the current discover screen (A12).
  const [letterTouches, setLetterTouches] = useState(0);
  // A16: a touch on a dimmed card of a guided exercise makes the light come again.
  const [guideReplay, setGuideReplay] = useState(0);
  // The find-by-dots clue is decided when the exercise appears (not changed by its answer).
  const clueFor = useRef<{ key: string; clue: boolean } | null>(null);
  const reduceMotion = useReducedMotion();
  // One answer per exercise and one "Continuer" per result, whatever the number of taps.
  const answerGate = useRef(createOnceGate()).current;
  const continueGate = useRef(createOnceGate()).current;
  // Delayed things (speech after a mistake, the slide out) cancelled when moving on or leaving.
  const timers = useRef(createTimerBag()).current;
  const lastPraise = useRef<string | undefined>(undefined);
  const save = useSaver(db, data?.ctx.profile.id);

  useEffect(() => {
    if (data && !run) setRun(data.run);
  }, [data, run]);

  const ctx = data?.ctx;
  const step = run ? currentStep(run) : undefined;
  const level = ctx?.profile.level ?? 'petits';
  const oneTouch = checksOnTouch(level);
  const tutorial = !!ctx?.tutorial;
  const back = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), []);

  // --- Voice ------------------------------------------------------------------------------

  /** Speaker button: the full instruction, in French and Arabic. */
  const sayInstruction = useCallback((r: LessonRun) => {
    const s = currentStep(r);
    if (!s) return;
    voice.say(instructionFor(s)).then((done) => done && setHeard(true));
  }, []);

  // Exercise kinds whose French instruction was spoken in this lesson (saved at the end).
  const spokenKinds = useRef<Set<string>>(new Set());

  // A new exercise appears: say what must be heard (Arabic), plus the French instruction for
  // Petits the first times. The tutorial lesson opens with Nour's greeting.
  const stepKey = step?.key;
  const firstSaid = useRef(false);
  useEffect(() => {
    if (!started || !run || !stepKey || run.phase !== 'answer' || !ctx) return;
    const s = currentStep(run)!;
    setHeard(false);
    setLetterTouches(0);
    const heardBefore = ctx.spoken[`${ctx.profile.id}:${s.kind}`] ?? 0;
    const said = autoPrompt(s, level, heardBefore);
    if (said.some((u) => u.lang === 'fr')) spokenKinds.current.add(s.kind);
    const intro: Utterance[] = !firstSaid.current && ctx.tutorial ? [phrase('tuto.hello')] : [];
    const tuto: Utterance[] = tutorialLines(run, ctx.tutorial, level).map((id) => phrase(id));
    const retry: Utterance[] = isFirstRetry(run) && level === 'petits' ? [phrase('lesson.retry')] : [];
    firstSaid.current = true;
    const items = [...intro, ...tuto, ...retry, ...said];
    if (items.length === 0) {
      setHeard(true);
      return;
    }
    const handle = setTimeout(() => voice.say(items).then((done) => done && setHeard(true)), 120);
    return () => clearTimeout(handle);
    // Only when the exercise changes (not on every answer), or when the lesson starts.
  }, [stepKey, started]);

  // Silence when leaving the screen.
  useEffect(
    () => () => {
      timers.cancelAll();
      void voice.stop();
    },
    [timers],
  );

  // --- Actions ----------------------------------------------------------------------------

  const afterCheck = useCallback(
    (checked: LessonRun) => {
      if (checked.phase !== 'feedback') return;
      const s = currentStep(checked)!;
      // Written in the result banner only (never spoken).
      setFeedbackText(feedbackText_(checked, lastPraise));
      const sound = answerSound(checked);
      if (sound) playSound(sound);
      if (ctx?.haptics) (checked.lastCorrect ? successHaptic : gentleHaptic)();
      const said = afterAnswerSpeech(checked);
      if (said.length) timers.after(250, () => void voice.say(said));
      else voice.stop();
      save((d, child) => saveLearner(d, child, checked.learner, s.skills));
    },
    [ctx?.haptics, save, timers],
  );

  const onCard = useCallback(
    (choice: string) => {
      if (!run || run.phase !== 'answer') return;
      if (!choiceAllowed(run, tutorial, choice)) {
        setGuideReplay((n) => n + 1);
        return;
      }
      if (isGuided(run, tutorial)) {
        if (oneTouch && !answerGate.enter(`a:${run.index}`)) return;
        voice.stop();
        const touched = guidedTouch(run, choice);
        setRun(touched);
        afterCheck(touched);
        return;
      }
      if (oneTouch) {
        if (!answerGate.enter(`a:${run.index}`)) return;
        const checked = answer(run, choice, Date.now());
        setRun(checked);
        afterCheck(checked);
      } else {
        // A40c: a Latin reading card says its sound when touched (the child compares, then checks).
        if (currentStep(run)?.kind === 'read-syllable') voice.say(syllableSpeech(choice));
        else voice.stop();
        setRun(select(run, choice));
      }
    },
    [run, oneTouch, tutorial, afterCheck, answerGate],
  );

  const onCheck = useCallback(() => {
    if (!run || run.phase !== 'answer' || run.selected === undefined) return;
    if (!answerGate.enter(`a:${run.index}`)) return;
    const checked = isGuided(run, tutorial) ? guidedCheck(run) : check(run, Date.now());
    setRun(checked);
    afterCheck(checked);
  }, [run, tutorial, afterCheck, answerGate]);

  const finish = useCallback(
    (done: LessonRun) => {
      const now = Date.now();
      const r = result(done, now);
      setFinal(r);
      if (ctx) {
        const d = dayAfter(ctx, now);
        setDay(d);
        setWon(newlyUnlocked(ctx.treasures, progressAfter(ctx.treasures, r.stars, d.bestStreak)));
        // The daily review is not on the path: only its mastery counts (it can master a gate).
        const onPath = !lesson?.focus && lesson ? withLesson(ctx.pathBefore.stars, lesson.id, r.stars) : ctx.pathBefore.stars;
        setCelebration(celebrationAfter(ctx.pathBefore, { stars: onPath, learner: done.learner }));
      }
      voice.stop();
      playSound('complete');
      const kinds = [...spokenKinds.current];
      save(async (d, child) => {
        await saveLearner(d, child, done.learner, r.skills);
        await recordLesson(d, child, r, now);
        await markInstructionsHeard(d, child, kinds);
      });
    },
    [save, ctx, lesson],
  );

  const onContinue = useCallback(() => {
    if (!run) return;
    if (!continueGate.enter(`c:${run.index}`)) return;
    timers.cancelAll();
    voice.stop();
    const advance = () => {
      setLeaving(false);
      const n = next(run);
      setRun(n);
      if (n.phase === 'done') finish(n);
    };
    // The finished exercise slides away first (very short), then the next one comes in.
    if (reduceMotion) advance();
    else {
      setLeaving(true);
      timers.after(MOTION.stepOut, advance);
    }
  }, [run, finish, continueGate, timers, reduceMotion]);

  const onTraced = useCallback(
    (alone: boolean) => {
      if (!run || run.phase !== 'answer') return;
      if (!answerGate.enter(`a:${run.index}`)) return;
      const checked = traceDone(run, alone, Date.now());
      setRun(checked);
      afterCheck(checked);
      setFeedbackText(alone ? fr.tracing.doneAlone : fr.tracing.doneHelped);
    },
    [run, afterCheck, answerGate],
  );

  const onAssembled = useCallback(
    (missed: string[]) => {
      if (!run || run.phase !== 'answer') return;
      if (!answerGate.enter(`a:${run.index}`)) return;
      const checked = assembleDone(run, missed, Date.now());
      setRun(checked);
      afterCheck(checked);
      setFeedbackText(missed.length === 0 ? fr.assemble.doneAlone : fr.assemble.doneHelped);
    },
    [run, afterCheck, answerGate],
  );

  // A41: the verse is read word by word (or its words are in order).
  const onVerseDone = useCallback(
    (missed: number) => {
      if (!run || run.phase !== 'answer') return;
      if (!answerGate.enter(`a:${run.index}`)) return;
      const guided = !!currentStep(run)?.guided;
      const checked = verseDone(run, missed, Date.now());
      setRun(checked);
      afterCheck(checked);
      setFeedbackText(guided ? fr.verses.doneGuided : missed === 0 ? fr.verses.doneAlone : fr.verses.doneHelped);
    },
    [run, afterCheck, answerGate],
  );

  // A61: a game (or a speaking exercise) is finished.
  const onGameDone = useCallback(
    (o: GameOutcome) => {
      if (!run || run.phase !== 'answer') return;
      if (!answerGate.enter(`a:${run.index}`)) return;
      const step = currentStep(run);
      const checked = gameDone(run, o, Date.now());
      setRun(checked);
      afterCheck(checked);
      setFeedbackText(isSpeaking(step?.kind) && o.scored === false ? fr.games.spoke : o.missed.length === 0 ? fr.games.doneAlone : fr.games.doneHelped);
    },
    [run, afterCheck, answerGate],
  );

  // A40a2: a card of the chain touched says the letter's name.
  const onLetterName = useCallback((letterId: string) => {
    voice.say(letterName(letterId));
  }, []);

  const onLetter = useCallback((letterId: string) => {
    setLetterTouches((n) => n + 1);
    voice.say([letterName(letterId), letterHeard(letterId)]);
  }, []);

  // A40b: an opening says its letters by their names; one of its letters says its name only.
  const onOpening = useCallback((openingId: string, letterId?: string) => {
    setLetterTouches((n) => n + 1);
    voice.say(letterId ? [letterName(letterId)] : openingNames(openingId));
  }, []);

  // A40c: a syllable touched (discover screen, start screen) says itself.
  const onSyllable = useCallback((syllableId: string) => {
    setLetterTouches((n) => n + 1);
    voice.say(syllableSpeech(syllableId));
  }, []);

  // Back arrow and Android back button: ask first.
  const askQuit = useCallback(() => {
    tapHaptic();
    setQuitting(true);
    voice.stop();
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (final || !started) return false;
      setQuitting((q) => !q);
      return true;
    });
    return () => sub.remove();
  }, [final, started]);

  // « C'est parti ! »: the lesson (and its clock) really starts now.
  const start = useCallback(() => {
    setRun((r) => (r ? { ...r, startedAt: Date.now() } : r));
    setStarted(true);
  }, []);

  const quit = useCallback(() => {
    voice.stop();
    // Answers already given are saved (mastery); the lesson itself is not marked as done.
    save(async () => undefined).then(back);
  }, [save, back]);

  // --- Render -----------------------------------------------------------------------------

  if (loaded && 'missing' in loaded) {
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

  if (!run || !ctx || !lesson) {
    return (
      <View style={[styles.root, styles.centered]} accessibilityLabel={fr.path.loading}>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <Nour size={140} />
      </View>
    );
  }

  if (!started && run.phase !== 'done' && step) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <LessonIntro
          intro={lessonIntro(lesson, run.steps.length)}
          color={ctx.profile.lanternColor}
          streak={ctx.streak}
          onLetter={onLetter}
          onOpening={(id) => onOpening(id)}
          onSyllable={onSyllable}
          onStart={start}
          onClose={back}
          guide={tutorial}
        />
      </>
    );
  }

  /** Back to the path once everything is saved. */
  const leave = () => save(async () => undefined).then(back);
  /** After the unit celebration (or the day screen): the new treasures, if this lesson won any (A21). */
  const afterCelebration = () => (won.length > 0 ? setShowTreasure(true) : leave());
  /** After the stars (and the day screen): the unit celebration, if this lesson finished one (A22). */
  const afterDay = () => (celebration ? setShowCelebration(true) : afterCelebration());

  if ((run.phase === 'done' || !step) && showTreasure && won.length > 0) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <TreasureReveal
          treasures={won.slice(0, 3)}
          haptics={ctx.haptics}
          onHouse={() => save(async () => undefined).then(() => router.replace({ pathname: '/maison', params: { new: won[0].id } }))}
          onLater={leave}
        />
      </>
    );
  }

  if ((run.phase === 'done' || !step) && showCelebration && celebration) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <UnitCelebration
          celebration={celebration}
          color={ctx.profile.lanternColor}
          haptics={ctx.haptics}
          onLetter={(letterId) => voice.say([letterName(letterId), letterHeard(letterId)])}
          onContinue={afterCelebration}
        />
      </>
    );
  }

  if ((run.phase === 'done' || !step) && showDay && day) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <DayProgress
          celebration={day.celebration}
          week={day.week}
          color={ctx.profile.lanternColor}
          haptics={ctx.haptics}
          onContinue={afterDay}
        />
      </>
    );
  }

  if (run.phase === 'done' || !step) {
    const r = final ?? result(run, Date.now());
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <LessonEnd
          stars={r.stars}
          score={{ correct: r.correct, total: r.total }}
          durationMs={r.durationMs}
          streak={ctx.streak}
          color={ctx.profile.lanternColor}
          learned={lesson.newLetters}
          haptics={ctx.haptics}
          lessonsDone={ctx.lessonsDone + (ctx.pathBefore.stars.has(lesson.id) ? 0 : 1)}
          onContinue={() => (day?.celebration.show ? setShowDay(true) : afterDay())}
        />
      </>
    );
  }

  const pr = progress(run);
  const guide = guideTarget(run, { tutorial, started, letterTouches });
  const guidedNow = isGuided(run, tutorial);
  const inFeedback = run.phase === 'feedback';
  const choiceStep = hasChoices(step);
  const openingStep = OPENING_KINDS.has(step.kind);
  const stateOf = (c: string): AnswerState => {
    // A16: on a guided choice, only the card shown by the light can be touched.
    if (!inFeedback && guidedNow && c !== step.target) return 'dimmed';
    if (!inFeedback) return run.selected === c ? 'selected' : 'idle';
    if (c === run.selected) return run.lastCorrect ? 'correct' : 'notYet';
    if (c === step.target) return 'revealed';
    return 'dimmed';
  };
  if (clueFor.current?.key !== step.key) clueFor.current = { key: step.key, clue: showDotsClue(step, run.learner) };
  const clue = clueFor.current.clue;
  const dotted = colourDots(step.kind);
  const hintKeys = inFeedback && !run.lastCorrect && level === 'grands' ? dotsHint(step.kind, step.target, run.selected) : undefined;
  const hint = hintKeys
    ? fr.recognition.hint(getLetter(step.target).nameFr, fr.recognition.dots[hintKeys.expected])
    // A40c: after a mistake on a syllable, Grands read what the right mark is and how it sounds.
    : inFeedback && !run.lastCorrect && level === 'grands' && SYLLABLE_KINDS.has(step.kind)
      ? fr.lessonScreen.vowelHint[parseSyllable(step.target).vowel]
      : undefined;
  const tracing = step.kind === 'trace';
  const verseWork = isVerseWork(step.kind); // A41
  const assembling = step.kind === 'assemble' || isGame(step.kind) || verseWork; // A61: games also hide « Continuer »
  const gaming = isGame(step.kind);
  // A finished tracing (or chain) is always shown as a success: the whole thing is done.
  const shownCorrect = !!run.lastCorrect || isFinishedWork(step.kind);
  const nourMood = inFeedback ? (shownCorrect ? 'success' : 'gentle') : 'idle';
  // The writing area: as big as the screen allows, under the heading and the model.
  const syllables = SYLLABLE_KINDS.has(step.kind);
  // A40c: syllable cards (listen) or how they sound in Latin letters (read, Grands).
  const syllableCard = (id: string, side: number) =>
    step.kind === 'read-syllable'
      ? {
        label: latinOf(id),
        content: (
          <AppText variant="display" style={{ fontSize: Math.round(side * 0.3), lineHeight: Math.round(side * 0.4) }}>
            {latinOf(id)}
          </AppText>
        ),
      }
      : { label: fr.lessonScreen.syllable(latinOf(id)), content: <VowelSyllable id={id} size={cardArabicSize(side)} /> };
  const boardSide = Math.round(Math.max(220, Math.min(Math.min(windowWidth, 640) - 2 * space.m - 12, 360, height - 360)));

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
        scrollEnabled={compact && step.kind !== 'trace' && step.kind !== 'match'} // A64: the finger draws in « Relie »
        key={step.key}
      >
        <StepTransition leaving={leaving}>
          <ExerciseHeading
            kind={headingKey(step, clue)}
            isNew={step.kind === 'discover' || step.kind === 'discover-opening' || (step.kind === 'discover-vowel' && lesson.id.endsWith('-1'))}
          />
          {gaming ? (
            <GameBoard
              key={step.key}
              step={step}
              level={level}
              onDone={onGameDone}
              say={(u) => void voice.say(u)}
              speaking={speaking}
              invite={!heard && !speaking}
              onSpeaker={() => sayInstruction(run)}
              haptics={ctx.haptics}
              compact={compact}
              known={lesson.known}
              flashBest={ctx.flashBest}
              onFlashBest={(n) => void saveFlashBest(db, ctx.profile.id, n).catch(() => undefined)}
              adultChecks={ctx.speakingCheck}
            />
          ) : tracing ? (
            <TraceBoard
              letterId={step.target}
              form={step.position ?? 'isolated'}
              level={level}
              side={boardSide}
              haptics={ctx.haptics}
              speaking={speaking}
              invite={!heard && !speaking}
              onSpeaker={() => sayInstruction(run)}
              onDone={onTraced}
              guided={guide.at === 'board'}
              fromMemory={!!step.fromMemory}
            />
          ) : verseWork ? (
            <VerseBoard
              key={step.key}
              step={step}
              level={level}
              speaking={speaking}
              invite={!heard && !speaking}
              onSpeaker={() => sayInstruction(run)}
              haptics={ctx.haptics}
              compact={compact}
              onDone={onVerseDone}
            />
          ) : assembling ? (
            <AssembleBoard
              step={step}
              level={level}
              speaking={speaking}
              invite={!heard && !speaking}
              onSpeaker={() => sayInstruction(run)}
              onLetter={onLetterName}
              haptics={ctx.haptics}
              compact={compact}
              onDone={onAssembled}
            />
          ) : syllables ? (
            <SyllablePrompt
              step={step}
              showText={level === 'grands'}
              speaking={speaking}
              invite={!heard && !speaking}
              onSpeaker={() => sayInstruction(run)}
              onSyllable={onSyllable}
              compact={compact}
              inviteTouch={!canContinue(step.kind, letterTouches)}
            />
          ) : (
          <ExercisePrompt
            step={step}
            showText={level === 'grands'}
            speaking={speaking}
            invite={!heard && !speaking}
            onSpeaker={() => sayInstruction(run)}
            onLetter={onLetter}
            onOpening={onOpening}
            compact={compact}
            clue={clue}
            inviteTouch={!canContinue(step.kind, letterTouches)}
            guide={guide.at === 'letter'}
          />
          )}
          {choiceStep && openingStep && (
            <OpeningCards
              choices={step.choices}
              show={step.kind === 'read-opening' ? 'letters' : 'quran'}
              stateOf={stateOf}
              onPress={onCard}
              height={compact ? 88 : 104}
            />
          )}
          {choiceStep && !openingStep && (
            <ChoiceCards
              choices={step.choices}
              stateOf={stateOf}
              onPress={onCard}
              maxSide={compact ? 150 : 190}
              dotted={dotted}
              guide={guide.at === 'card' ? guide.card : undefined}
              guideKey={guideReplay}
              cardFor={syllables ? syllableCard : undefined}
            />
          )}
        </StepTransition>
      </ScrollView>

      {!inFeedback && !tracing && !assembling && (!choiceStep || !oneTouch) && (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + space.m }]}>
          <View style={styles.bottomInner}>
            <Guided active={guide.at === 'continue' || guide.at === 'check'} x={0.84} y={0.7}>
              {!choiceStep ? (
                <BigButton
                  size="big"
                  variant="success"
                  label={t.continue}
                  disabled={!canContinue(step.kind, letterTouches)}
                  onPress={onContinue}
                />
              ) : (
                <BigButton size="big" label={t.check} disabled={run.selected === undefined} onPress={onCheck} />
              )}
            </Guided>
          </View>
        </View>
      )}

      {inFeedback && run.lastCorrect && (
        <LightBurst key={`burst-${run.attempts.length}-${run.index}`} big={run.correctStreak >= STREAK_CHEER || gaming} />
      )}

      {inFeedback && run.lastCorrect && run.correctStreak >= STREAK_CHEER && (
        <ComboBadge key={`combo-${run.attempts.length}`} count={run.correctStreak} />
      )}

      {inFeedback && (
        <FeedbackBar
          key={`${step.key}-fb`}
          correct={shownCorrect}
          message={feedbackText}
          answerId={shownCorrect || openingStep ? undefined : step.target}
          answer={syllables ? { content: <VowelSyllable id={step.target} size={44} />, caption: latinOf(step.target), label: latinOf(step.target) } : undefined}
          dotted={dotted}
          hint={hint}
          forms={(step.kind === 'match-forms' || step.kind === 'find-in-word') && step.position ? formsStrip(step.target, step.position) : undefined}
          opening={openingStep ? step.target : undefined}
          onContinue={onContinue}
          guide={guide.at === 'continue'}
        />
      )}

      {quitting && (
        <QuitSheet
          color={ctx.profile.lanternColor}
          onStay={() => setQuitting(false)}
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
  body: { flexGrow: 1, justifyContent: 'flex-start', paddingTop: space.l, gap: space.xl, paddingHorizontal: space.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.m, paddingTop: space.s, backgroundColor: colors.background },
  bottomInner: { width: '100%', maxWidth: 640, alignSelf: 'center' },
});
