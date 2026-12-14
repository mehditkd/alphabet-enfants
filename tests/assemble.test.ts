import { describe, expect, it } from 'vitest';
import {
  assembleTiles,
  builtParts,
  extraTileFor,
  HINT_AFTER,
  hintTile,
  isComplete,
  missedLetters,
  nextLetter,
  startAssemble,
  tapTile,
  type AssembleState,
} from '../src/core/assemble';
import { allLessons, exercisesFor, getLesson, seededRandom } from '../src/core/curriculum';
import { wordText, ZWJ } from '../src/core/joinedWords';
import {
  answerSound,
  assembleDone,
  afterAnswerSpeech,
  currentStep,
  instructionFor,
  isFinishedWork,
  next,
  progress,
  result,
  startLesson,
  SUPPORTED_KINDS,
  type LessonRun,
} from '../src/core/lesson';
import { getLetter } from '../src/core/letters';
import { emptyLearner, skill } from '../src/core/mastery';

const T0 = 1_800_000_000_000;
const asmLessons = allLessons().filter((l) => l.id.startsWith('s2-assemble-'));
const chains = asmLessons.flatMap((l) => l.exercises).filter((e) => e.kind === 'assemble').map((e) => e.letters!);

/** Touches the right cards in order. */
function build(s: AssembleState): AssembleState {
  let st = s;
  while (!isComplete(st)) {
    const tile = st.tiles.find((x) => !st.used.includes(x.key) && x.letterId === nextLetter(st))!;
    st = tapTile(st, tile.key).state;
  }
  return st;
}

describe('assemble: cards', () => {
  it('Petits get exactly the letters of the chain, Grands one more', () => {
    for (const c of chains) {
      const p = assembleTiles(c, 'petits', seededRandom(3));
      expect(p.map((x) => x.letterId).sort()).toEqual([...c].sort());
      const g = assembleTiles(c, 'grands', seededRandom(3));
      expect(g).toHaveLength(c.length + 1);
      expect(new Set(g.map((x) => x.key)).size).toBe(g.length);
    }
  });

  it('never starts in reading order (first card on the right is not the first letter)', () => {
    for (const c of chains) {
      for (let seed = 0; seed < 40; seed++) {
        for (const level of ['petits', 'grands'] as const) {
          expect(assembleTiles(c, level, seededRandom(seed))[0].letterId, c.join(' ')).not.toBe(c[0]);
        }
      }
    }
  });

  it("Grands' extra card is a letter outside the chain, a look-alike when there is one", () => {
    for (const c of chains) {
      const extra = extraTileFor(c);
      expect(c).not.toContain(extra);
      expect(extraTileFor(c)).toBe(extra); // stable
    }
    // ب ا: ب has free look-alikes (ت ث …)
    expect(getLetter(extraTileFor(['ba', 'alif'])).family).toBe(getLetter('ba').family);
  });

  it('a chain has at least 2 letters', () => {
    expect(() => startAssemble(['ba'], 'petits', seededRandom(1))).toThrow();
  });
});

describe('assemble: touching the cards', () => {
  it('right cards in reading order build the chain, without anything missed', () => {
    const s = build(startAssemble(['nun', 'waw', 'ra'], 'petits', seededRandom(2)));
    expect(isComplete(s)).toBe(true);
    expect(s.placed).toBe(3);
    expect(missedLetters(s)).toEqual([]);
    expect(nextLetter(s)).toBeUndefined();
  });

  it('a wrong card does not move the chain and marks its place as missed (once)', () => {
    let s = startAssemble(['ba', 'alif'], 'petits', seededRandom(5));
    const wrong = s.tiles.find((x) => x.letterId === 'alif')!;
    let r = tapTile(s, wrong.key);
    expect(r.result).toBe('wrong');
    expect(r.state.placed).toBe(0);
    r = tapTile(r.state, wrong.key);
    expect(r.state.missed).toEqual([0]);
    s = build(r.state);
    expect(missedLetters(s)).toEqual(['ba']);
  });

  it('a placed card, or any card once complete, is ignored', () => {
    let s = startAssemble(['ba', 'alif'], 'petits', seededRandom(5));
    const ba = s.tiles.find((x) => x.letterId === 'ba')!;
    s = tapTile(s, ba.key).state;
    expect(tapTile(s, ba.key).result).toBe('ignored');
    expect(tapTile(s, 'nope').result).toBe('ignored');
    s = build(s);
    for (const tile of s.tiles) expect(tapTile(s, tile.key).result).toBe('ignored');
  });

  it('a letter twice in the chain: either card fits each place', () => {
    const s0 = startAssemble(['ba', 'alif', 'ba'], 'petits', seededRandom(9));
    const bas = s0.tiles.filter((x) => x.letterId === 'ba');
    expect(bas).toHaveLength(2);
    let s = tapTile(s0, bas[1].key).state;
    s = tapTile(s, s.tiles.find((x) => x.letterId === 'alif')!.key).state;
    const r = tapTile(s, bas[0].key);
    expect(r.result).toBe('placed');
    expect(isComplete(r.state)).toBe(true);
  });

  it(`Nour's light shows the right card after ${HINT_AFTER} wrong touches on the same place, then goes`, () => {
    let s = startAssemble(['qaf', 'lam', 'mim'], 'grands', seededRandom(4));
    const wrong = s.tiles.find((x) => x.letterId !== 'qaf')!;
    for (let i = 0; i < HINT_AFTER; i++) {
      expect(hintTile(s)).toBeUndefined();
      s = tapTile(s, wrong.key).state;
    }
    const hint = hintTile(s)!;
    expect(s.tiles.find((x) => x.key === hint)!.letterId).toBe('qaf');
    s = tapTile(s, hint).state;
    expect(hintTile(s)).toBeUndefined();
    expect(s.wrongHere).toBe(0);
  });
});

describe('assemble: the chain drawn while it grows', () => {
  it('placed and remaining parts always make the whole chain, joiners aside', () => {
    for (const c of chains) {
      for (let p = 0; p <= c.length; p++) {
        const { done, rest } = builtParts(c, p);
        expect((done + rest).split(ZWJ).join('')).toBe(wordText(c));
      }
    }
  });

  it('a cut after a joining letter keeps both sides joined (zero width joiner)', () => {
    const { done, rest } = builtParts(['ba', 'ya', 'ta'], 1);
    expect(done.endsWith(ZWJ)).toBe(true);
    expect(rest.startsWith(ZWJ)).toBe(true);
    // ا never joins the next letter: nothing to keep after it.
    const after = builtParts(['ba', 'alif', 'ba'], 2);
    expect(after.done.endsWith(ZWJ)).toBe(false);
    expect(builtParts(['ba', 'alif'], 0).done).toBe('');
    expect(builtParts(['ba', 'alif'], 2).rest).toBe('');
  });

  it('no Arabic is typed in the chains: every character comes from letters.ts', () => {
    const chars = new Set(allLessons().length ? chains.flat().map((id) => getLetter(id).char) : []);
    for (const c of chains) for (const ch of wordText(c)) expect(chars.has(ch)).toBe(true);
  });
});

describe('assemble lessons', () => {
  it('assemble is playable and every lesson gives Petits 4 chains to assemble, alternated with finding', () => {
    expect(SUPPORTED_KINDS.has('assemble')).toBe(true);
    expect(asmLessons).toHaveLength(3);
    for (const l of asmLessons) {
      const kinds = exercisesFor(l, 'petits').map((e) => e.kind);
      expect(kinds.filter((k) => k === 'assemble'), l.id).toHaveLength(4);
      expect(kinds.slice(0, 2), l.id).toEqual(['find-in-word', 'assemble']);
      const g = exercisesFor(l, 'grands');
      expect(g.length).toBeGreaterThan(kinds.length);
      expect(g.filter((e) => e.kind === 'assemble')).toHaveLength(4);
    }
  });

  it('the instruction names the letters of the chain in reading order', () => {
    const run = startLesson(getLesson('s2-assemble-3'), 'petits', emptyLearner(), T0, { rnd: seededRandom(1) });
    const step = run.steps.find((s) => s.kind === 'assemble')!;
    const said = instructionFor(step);
    expect(said[0]).toMatchObject({ id: 'fr.instr.assemble', lang: 'fr' });
    expect(said.slice(1).map((u) => u.id)).toEqual(step.letters!.map((id) => `ar.name.${id}`));
    expect(isFinishedWork('assemble')).toBe(true);
  });
});

describe('lesson engine with assemble', () => {
  function toAssemble(): LessonRun {
    let run = startLesson(getLesson('s2-assemble-1'), 'petits', emptyLearner(), T0, { rnd: seededRandom(2) });
    // Skip to the first assemble step by answering the find-in-word right.
    while (currentStep(run)!.kind !== 'assemble') {
      const s = currentStep(run)!;
      run = next({ ...run, phase: 'feedback', resolved: [...run.resolved, s.origin] });
    }
    return run;
  }

  it('« Continuer » does nothing before the chain is built', () => {
    const run = toAssemble();
    expect(next(run)).toBe(run);
  });

  it('built alone: right, every letter of the chain known a bit more, never asked again', () => {
    const run = toAssemble();
    const step = currentStep(run)!;
    const done = assembleDone(run, [], T0 + 1000);
    expect(done.phase).toBe('feedback');
    expect(done.lastCorrect).toBe(true);
    expect(done.correctStreak).toBe(run.correctStreak + 1);
    for (const id of step.letters!) expect(skill(done.learner, `${id}:forms`).p).toBeGreaterThan(skill(run.learner, `${id}:forms`).p);
    expect(done.steps).toHaveLength(run.steps.length);
    expect(answerSound(done)).toBe('correct');
    expect(afterAnswerSpeech(done)).toEqual([]);
    expect(progress(next(done)).done).toBe(progress(run).done + 1);
  });

  it('built after a wrong card: not right (stars), still shown as done, the missed letter recorded', () => {
    const run = toAssemble();
    const step = currentStep(run)!;
    const missed = step.letters![0];
    const done = assembleDone(run, [missed], T0 + 1000);
    expect(done.lastCorrect).toBe(false);
    expect(done.correctStreak).toBe(0);
    const other = step.letters!.find((id) => id !== missed)!;
    const alone = assembleDone(run, [], T0 + 1000);
    expect(skill(done.learner, `${missed}:forms`).p).toBeLessThan(skill(alone.learner, `${missed}:forms`).p);
    expect(skill(done.learner, `${other}:forms`).p).toBe(skill(alone.learner, `${other}:forms`).p);
    expect(answerSound(done)).toBe('correct');
    expect(afterAnswerSpeech(done)).toEqual([]);
    expect(done.steps).toHaveLength(run.steps.length); // no retry at the end
    const r = result(done, T0 + 2000);
    expect(r.total).toBeGreaterThanOrEqual(1);
  });

  it('is ignored outside an assemble step', () => {
    const run = startLesson(getLesson('s2-assemble-1'), 'petits', emptyLearner(), T0, { rnd: seededRandom(2) });
    expect(currentStep(run)!.kind).toBe('find-in-word');
    expect(assembleDone(run, [], T0)).toBe(run);
  });
});
