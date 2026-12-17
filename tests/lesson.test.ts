import { GAME_KINDS, isGame } from '../src/core/games';
import { gameDone } from '../src/core/lesson';
import { describe, expect, it } from 'vitest';
import { allLessons, exercisesFor, getLesson, seededRandom, skillId } from '../src/core/curriculum';
import { recordLesson, lessonStars, loadLearner, saveLearner, createProfile } from '../src/core/db/repo';
import { migrate } from '../src/core/db/schema';
import {
  MAX_RETRIES,
  STREAK_CHEER,
  SUPPORTED_KINDS,
  answer,
  answerSpeech,
  check,
  checksOnTouch,
  currentStep,
  endSpeech,
  feedbackSpeech,
  hasChoices,
  instructionFor,
  isFirstRetry,
  isRetry,
  next,
  progress,
  result,
  select,
  startLesson,
  starsFor,
  type LessonRun,
} from '../src/core/lesson';
import { emptyLearner, skill } from '../src/core/mastery';
import { fr } from '../src/i18n/fr';
import { openTestDb } from './helpers/node-sqlite';

const T0 = 1_000_000;
// These tests play choice exercises; tracing (A14, a letter to write) is tested in tracing.test.ts.
const CHOICE_KINDS = new Set([...SUPPORTED_KINDS].filter((k) => k !== 'trace' && !GAME_KINDS.has(k))); // A61 games: games.test.ts
const start = (id = 's1-learn-ba', level: 'petits' | 'grands' = 'petits', seed = 7) =>
  startLesson(getLesson(id), level, emptyLearner(), T0, { rnd: seededRandom(seed), supported: CHOICE_KINDS });

/** Plays the whole lesson; `wrongFirst(step)` decides which first tries are missed. */
function play(run: LessonRun, wrong: (run: LessonRun) => boolean = () => false, maxSteps = 200): LessonRun {
  let r = run;
  let t = T0;
  for (let i = 0; r.phase !== 'done' && i < maxSteps; i++) {
    const step = currentStep(r)!;
    if (hasChoices(step)) {
      const other = step.choices.find((c) => c !== step.target)!;
      r = answer(r, wrong(r) ? other : step.target, (t += 1000));
      expect(r.phase).toBe('feedback');
    }
    r = next(r);
  }
  return r;
}

describe('lesson engine: planning', () => {
  it('keeps only the kinds the screen can show, in the curriculum order', () => {
    const lesson = getLesson('s1-learn-ba');
    const run = startLesson(lesson, 'petits', emptyLearner(), T0, { rnd: seededRandom(7) });
    const expected = exercisesFor(lesson, 'petits').filter((e) => SUPPORTED_KINDS.has(e.kind)).map((e) => e.kind);
    expect(run.steps.map((s) => s.kind)).toEqual(expected);
    expect(run.steps.some((s) => s.kind === 'assemble')).toBe(false);
    expect(run.phase).toBe('answer');
    expect(run.index).toBe(0);
  });

  it('every playable lesson of sections 1–2 has steps for both levels, Grands at least as many', () => {
    for (const l of allLessons()) {
      const p = startLesson(l, 'petits', emptyLearner(), T0, { rnd: seededRandom(1) });
      const g = startLesson(l, 'grands', emptyLearner(), T0, { rnd: seededRandom(1) });
      if (l.exercises.every((e) => !SUPPORTED_KINDS.has(e.kind))) continue; // assemble-only lessons (A40)
      expect(p.steps.length, l.id).toBeGreaterThan(0);
      expect(g.steps.length, l.id).toBeGreaterThanOrEqual(p.steps.length);
      for (const s of [...p.steps, ...g.steps]) {
        if (hasChoices(s)) expect(s.choices).toContain(s.target);
        expect(instructionFor(s).length).toBeGreaterThan(0);
      }
    }
  });

  it('a lesson with nothing to show is done at once', () => {
    const run = startLesson(getLesson('s1-learn-ba'), 'petits', emptyLearner(), T0, { supported: new Set() });
    expect(run.phase).toBe('done');
    expect(progress(run)).toEqual({ done: 0, total: 0 });
  });

  it('Petits answer with one touch, Grands check with the button', () => {
    expect(checksOnTouch('petits')).toBe(true);
    expect(checksOnTouch('grands')).toBe(false);
  });
});

describe('lesson engine: answering', () => {
  it('a discover step needs no answer and moves on with Continuer', () => {
    const run = start();
    expect(currentStep(run)!.kind).toBe('discover');
    expect(check(run, T0)).toBe(run); // nothing to check
    const r = next(run);
    expect(r.index).toBe(1);
    expect(progress(r).done).toBe(1);
  });

  it('an exercise with choices cannot be skipped, and only its own choices can be selected', () => {
    const r = next(start());
    const step = currentStep(r)!;
    expect(hasChoices(step)).toBe(true);
    expect(next(r)).toBe(r);
    expect(select(r, 'zzz')).toBe(r);
    expect(check(r, T0)).toBe(r); // nothing selected yet
    const s = select(r, step.choices[0]);
    expect(s.selected).toBe(step.choices[0]);
    // Grands can change their mind before checking.
    expect(select(s, step.choices[1]).selected).toBe(step.choices[1]);
  });

  it('a right answer raises mastery, counts in the progress and lights a streak', () => {
    const r = next(start());
    const step = currentStep(r)!;
    const a = answer(r, step.target, T0 + 5);
    expect(a.phase).toBe('feedback');
    expect(a.lastCorrect).toBe(true);
    expect(a.correctStreak).toBe(1);
    for (const s of step.skills) expect(skill(a.learner, s).p).toBeGreaterThan(skill(r.learner, s).p);
    expect(a.touched).toEqual(step.skills);
    expect(progress(a).done).toBe(progress(r).done + 1);
    expect(a.steps.length).toBe(r.steps.length); // nothing queued again
    // Cannot answer twice.
    expect(answer(a, step.target, T0 + 6)).toBe(a);
  });

  it('a mistake records the confusion, keeps the progress and comes back at the end with new order', () => {
    const r = next(start());
    const step = currentStep(r)!;
    const wrong = step.choices.find((c) => c !== step.target)!;
    const a = answer(r, wrong, T0 + 5);
    expect(a.lastCorrect).toBe(false);
    expect(a.correctStreak).toBe(0);
    expect(a.learner.confusions[`${step.target}>${wrong}`]).toBe(1);
    expect(progress(a).done).toBe(progress(r).done);
    expect(a.steps.length).toBe(r.steps.length + 1);
    const again = a.steps[a.steps.length - 1];
    expect(again.retry).toBe(1);
    expect(again.origin).toBe(step.origin);
    expect(again.target).toBe(step.target);
    expect([...again.choices].sort()).toEqual([...step.choices].sort());
    expect(again.choices).not.toEqual(step.choices);
    expect(again.key).not.toBe(step.key);
  });

  it('a missed exercise comes back at most MAX_RETRIES times, then the lesson ends', () => {
    let missed = 0;
    const end = play(start(), (r) => {
      const s = currentStep(r)!;
      if (s.origin === 1) {
        missed++;
        return true; // always wrong on exercise 1
      }
      return false;
    });
    expect(end.phase).toBe('done');
    expect(missed).toBe(1 + MAX_RETRIES);
    expect(progress(end).done).toBe(progress(end).total);
  });

  it('retries are flagged, the first one only once', () => {
    let r = next(start());
    const step = currentStep(r)!;
    r = next(answer(r, step.choices.find((c) => c !== step.target)!, T0));
    let firsts = 0;
    while (r.phase !== 'done') {
      if (isFirstRetry(r)) firsts++;
      const s = currentStep(r)!;
      expect(isRetry(r)).toBe(s.retry > 0);
      if (hasChoices(s)) r = answer(r, s.target, T0);
      r = next(r);
    }
    expect(firsts).toBe(1);
  });
});

describe('lesson engine: progress and result', () => {
  it('progress never goes backwards and ends full', () => {
    let r = start('s1-u2-practice', 'grands', 3);
    let last = 0;
    let i = 0;
    while (r.phase !== 'done') {
      const s = currentStep(r)!;
      if (hasChoices(s)) r = answer(r, i++ % 3 === 0 ? s.choices.find((c) => c !== s.target)! : s.target, T0);
      expect(progress(r).done).toBeGreaterThanOrEqual(last);
      last = progress(r).done;
      r = next(r);
    }
    expect(progress(r).done).toBe(progress(r).total);
  });

  it('stars: 3 from 90 %, 2 from 70 %, always at least 1', () => {
    expect(starsFor(10, 10)).toBe(3);
    expect(starsFor(9, 10)).toBe(3);
    expect(starsFor(8, 10)).toBe(2);
    expect(starsFor(7, 10)).toBe(2);
    expect(starsFor(6, 10)).toBe(1);
    expect(starsFor(0, 10)).toBe(1);
    expect(starsFor(0, 0)).toBe(3);
  });

  it('result counts first tries only and lists the skills to save', () => {
    const run = start('s1-learn-ba', 'grands');
    const end = play(run, (r) => currentStep(r)!.origin === 1 && currentStep(r)!.retry === 0);
    const res = result(end, T0 + 60_000);
    const answerable = run.steps.filter(hasChoices).length;
    expect(res.total).toBe(answerable);
    expect(res.correct).toBe(answerable - 1);
    expect(res.durationMs).toBe(60_000);
    expect(res.lessonId).toBe('s1-learn-ba');
    expect(res.skills).toContain(skillId('ba', 'recognize'));
    expect(res.skills).toContain(skillId('ba', 'sound'));
    expect(res.stars).toBe(starsFor(answerable - 1, answerable));
  });

  it('a perfect run gives 3 stars and masters nothing it did not practise', () => {
    const end = play(start());
    const res = result(end, T0 + 1);
    expect(res.stars).toBe(3);
    expect(Object.keys(end.learner.skills).every((s) => res.skills.includes(s))).toBe(true);
  });

  it('saves into the database and the lesson shows as done with its stars', async () => {
    const db = openTestDb();
    await migrate(db);
    const child = await createProfile(db, { name: 'Test', level: 'petits' }, T0);
    const end = play(start());
    const res = result(end, T0 + 1000);
    await saveLearner(db, child.id, end.learner, res.skills);
    await recordLesson(db, child.id, res, T0 + 1000);
    expect((await lessonStars(db, child.id)).get('s1-learn-ba')).toBe(3);
    const loaded = await loadLearner(db, child.id);
    expect(skill(loaded, skillId('ba', 'recognize')).p).toBeCloseTo(skill(end.learner, skillId('ba', 'recognize')).p);
  });
});

describe('lesson engine: what Nour says', () => {
  const ids = (us: { id: string }[]) => us.map((u) => u.id);

  it('instructions name the letter or play its sound, never a hand-typed text', () => {
    const run = start();
    const discover = currentStep(run)!;
    expect(ids(instructionFor(discover))).toEqual(['fr.instr.discover', 'ar.name.ba', 'fr.instr.repeat_after', 'ar.name.ba']); // A63: the name
    for (const s of run.steps) {
      const said = ids(instructionFor(s));
      if (s.kind === 'listen-tap' || s.kind === 'find-by-dots') expect(said).toEqual(['fr.instr.touch_letter', `ar.name.${s.target}`]);
      if (s.kind === 'sound-pair') expect(said).toEqual(['fr.instr.match_sound', `ar.name.${s.target}`]); // A63
    }
    const forms = startLesson(getLesson('s2-forms-ba'), 'petits', emptyLearner(), T0, { rnd: seededRandom(2) });
    expect(ids(instructionFor(forms.steps[0]))).toEqual(['fr.instr.forms', 'ar.name.ba']);
    expect(ids(instructionFor(forms.steps.find((s) => s.kind === 'match-forms')!))).toEqual(['fr.instr.which_letter']);
  });

  it('every voice phrase used exists in fr.voice (so it is in the recording list)', () => {
    const all = new Set(Object.keys(fr.voice).map((k) => `fr.${k}`));
    for (const id of ['fr.instr.forms', 'fr.instr.which_letter', 'fr.lesson.retry', 'fr.lesson.quit_ask', 'fr.lesson.perfect']) {
      expect(all.has(id), id).toBe(true);
    }
    for (const u of [...endSpeech(3), ...endSpeech(1)]) if (u.lang === 'fr') expect(all.has(u.id), u.id).toBe(true);
  });

  it('praise after a right answer, a bigger one every STREAK_CHEER in a row', () => {
    let r = next(start());
    const heard: string[] = [];
    let n = 0;
    while (r.phase !== 'done') {
      const s = currentStep(r)!;
      if (hasChoices(s)) {
        r = answer(r, s.target, T0);
        n++;
        const said = ids(feedbackSpeech(r, seededRandom(n)));
        expect(said).toHaveLength(1);
        if (n % STREAK_CHEER === 0) expect(said[0]).toBe('fr.praise.streak');
        else expect(said[0]).toMatch(/^fr\.praise\.\d$/);
        heard.push(said[0]);
      }
      r = next(r);
    }
    expect(n).toBeGreaterThanOrEqual(2); // A61: the Ba lesson has fewer choice exercises (games instead)
  });

  it('never the same praise twice in a row when the previous one is given', () => {
    const r = answer(next(start()), currentStep(next(start()))!.target, T0);
    for (let i = 0; i < 30; i++) {
      const [u] = feedbackSpeech(r, seededRandom(i), 'fr.praise.1');
      expect(u.id).not.toBe('fr.praise.1');
    }
  });

  it('after a mistake: a calm sentence, then the right answer (name, or sound for sound-pair)', () => {
    const r = next(start());
    const step = currentStep(r)!;
    const a = answer(r, step.choices.find((c) => c !== step.target)!, T0);
    const said = ids(feedbackSpeech(a, seededRandom(1)));
    expect(said[0]).toMatch(/^fr\.gentle\.\d$/);
    expect(said[1]).toBe(answerSpeech(step).id);
    const sp = { ...step, kind: 'sound-pair' as const };
    expect(answerSpeech(sp).id).toBe(`ar.name.${step.target}`); // A63: the name for now
    expect(answerSpeech(step, 'alif').id).toBe('ar.name.alif');
  });

  it('nothing to say when not in feedback', () => {
    expect(feedbackSpeech(start())).toEqual([]);
  });
});
