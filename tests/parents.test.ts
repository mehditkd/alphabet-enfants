import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, LANTERN_COLORS } from '../src/core/db/repo';
import {
  GATE_COOLDOWN_MS,
  GATE_MAX,
  GATE_MAX_TRIES,
  GATE_MIN,
  GATE_OPEN_MS,
  gateReducer,
  initialGate,
  isGateStillOpen,
  isWaiting,
  makeChallenge,
  numberWord,
  waitSeconds,
  type GateAction,
  type GateState,
} from '../src/core/parentGate';
import { canDeleteChild, pauseDays, speechMultiplier, VOICE_SPEEDS, voiceSpeedOf } from '../src/core/parents';
import { formatTime, joinNames, parseTime, reminderContent, shiftTime, timeLabel } from '../src/core/reminder';
import { fr } from '../src/i18n/fr';

/** Deterministic random from a list of values in [0, 1). */
function seq(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

function typeAnswer(s: GateState, n: number, now = 0): GateState {
  let out = s;
  for (const ch of String(n)) out = gateReducer(out, { type: 'digit', digit: Number(ch) }, now);
  return out;
}

describe('parental gate', () => {
  it('asks a multiplication written in words, factors 3 to 9', () => {
    for (let i = 0; i < 200; i++) {
      const c = makeChallenge();
      expect(c.a).toBeGreaterThanOrEqual(GATE_MIN);
      expect(c.b).toBeLessThanOrEqual(GATE_MAX);
      expect(c.answer).toBe(c.a * c.b);
      expect(c.text).not.toMatch(/\d/); // no digit: a young child cannot read it
      expect(c.text).toContain(numberWord(c.a));
    }
    expect(makeChallenge(seq(0.5, 0.99)).text).toBe('Combien font six fois neuf ?');
  });

  it('never repeats the same answer twice in a row', () => {
    const first = makeChallenge(seq(0));
    const next = makeChallenge(seq(0), first); // the same random would give the same question
    expect(next.answer).not.toBe(first.answer);
  });

  it('opens with the right answer', () => {
    let s = initialGate(seq(0.2, 0.7));
    s = typeAnswer(s, s.challenge.answer);
    s = gateReducer(s, { type: 'submit' }, 0);
    expect(s.open).toBe(true);
  });

  it('gives a new question after a wrong answer, and waits after three in a row', () => {
    let s = initialGate(seq(0.1, 0.9));
    for (let i = 0; i < GATE_MAX_TRIES; i++) {
      const before = s.challenge;
      s = typeAnswer(s, before.answer === 10 ? 11 : 10, 1000);
      s = gateReducer(s, { type: 'submit' }, 1000);
      expect(s.open).toBe(false);
      expect(s.lastWrong).toBe(true);
      expect(s.input).toBe('');
      expect(s.challenge.answer).not.toBe(before.answer);
    }
    expect(isWaiting(s, 1000)).toBe(true);
    expect(waitSeconds(s, 1000)).toBe(GATE_COOLDOWN_MS / 1000);
    // Keypad ignored while waiting, even the right answer.
    const blocked = gateReducer(s, { type: 'digit', digit: 1 }, 2000);
    expect(blocked).toBe(s);
    // Works again after the wait.
    const later = 1000 + GATE_COOLDOWN_MS;
    expect(isWaiting(s, later)).toBe(false);
    let t = typeAnswer(s, s.challenge.answer, later);
    t = gateReducer(t, { type: 'submit' }, later);
    expect(t.open).toBe(true);
  });

  it('keypad: two digits at most, no leading zero, erase, empty submit ignored', () => {
    let s = initialGate(seq(0));
    const act = (a: GateAction) => (s = gateReducer(s, a, 0));
    act({ type: 'submit' });
    expect(s.lastWrong).toBe(false);
    act({ type: 'digit', digit: 0 });
    expect(s.input).toBe('');
    act({ type: 'digit', digit: 4 });
    act({ type: 'digit', digit: 2 });
    act({ type: 'digit', digit: 7 });
    expect(s.input).toBe('42');
    act({ type: 'erase' });
    expect(s.input).toBe('4');
    act({ type: 'digit', digit: 12 });
    expect(s.input).toBe('4');
  });

  it('stays open a few minutes only', () => {
    expect(isGateStillOpen(null, 0)).toBe(false);
    expect(isGateStillOpen(1000, 1000 + GATE_OPEN_MS - 1)).toBe(true);
    expect(isGateStillOpen(1000, 1000 + GATE_OPEN_MS)).toBe(false);
    expect(isGateStillOpen(5000, 1000)).toBe(false); // clock moved back
  });

  it('has a French word for every factor', () => {
    for (let n = GATE_MIN; n <= GATE_MAX; n++) expect(numberWord(n).length).toBeGreaterThan(1);
  });
});

describe('parent reminder', () => {
  it('parses and formats times', () => {
    expect(parseTime('07:05')).toEqual({ hour: 7, minute: 5 });
    expect(formatTime({ hour: 7, minute: 5 })).toBe('07:05');
    expect(() => parseTime('24:00')).toThrow();
    expect(() => parseTime('7:05')).toThrow();
    expect(timeLabel('18:00')).toBe('18 h');
    expect(timeLabel('08:30')).toBe('8 h 30');
  });

  it('moves by 15 minutes, snapping and wrapping around midnight', () => {
    expect(shiftTime('18:00', 1)).toBe('18:15');
    expect(shiftTime('18:00', -1)).toBe('17:45');
    expect(shiftTime('17:07', 1)).toBe('17:15');
    expect(shiftTime('17:07', -1)).toBe('17:00');
    expect(shiftTime('23:45', 1)).toBe('00:00');
    expect(shiftTime('00:00', -1)).toBe('23:45');
    expect(shiftTime(DEFAULT_SETTINGS.reminderTime, 0)).toBe(DEFAULT_SETTINGS.reminderTime);
  });

  it('speaks to the parent, kindly, with the children’s names', () => {
    expect(joinNames(['Yasmine'])).toBe('Yasmine');
    expect(joinNames(['Yasmine', 'Adam'])).toBe('Yasmine et Adam');
    expect(joinNames(['Yasmine', 'Adam', 'Sara'])).toBe('Yasmine, Adam et Sara');
    const c = reminderContent(['Yasmine', ' ']);
    expect(c.body).toContain('Yasmine');
    expect(reminderContent([]).body).toBe(fr.parents.reminder.notifBodyNone);
    // Never guilt: no « perdre », « oublié », « série perdue »…
    for (const text of [c.title, c.body, reminderContent([]).body]) {
      expect(text).not.toMatch(/perd|oubli|dommage|vite|dernière chance/i);
    }
  });
});

describe('parent settings helpers', () => {
  it('voice speeds: default stays at multiplier 1, slow is slower', () => {
    expect(voiceSpeedOf(DEFAULT_SETTINGS.voiceRate)).toBe('normal');
    expect(speechMultiplier(DEFAULT_SETTINGS.voiceRate)).toBe(1);
    const slow = VOICE_SPEEDS.find((s) => s.id === 'slow')!.rate;
    const fast = VOICE_SPEEDS.find((s) => s.id === 'fast')!.rate;
    expect(speechMultiplier(slow)).toBeLessThan(1);
    expect(speechMultiplier(fast)).toBeGreaterThan(1);
    expect(voiceSpeedOf(0.72)).toBe('slow');
    expect(voiceSpeedOf(1.2)).toBe('fast');
    expect(speechMultiplier(5)).toBe(speechMultiplier(1.2)); // clamped
    for (const s of VOICE_SPEEDS) expect(s.rate >= 0.5 && s.rate <= 1.2).toBe(true); // valid `voiceRate`
  });

  it('pause: today and tomorrow', () => {
    expect(pauseDays('2026-12-31')).toEqual({ today: '2026-12-31', tomorrow: '2027-01-01' });
  });

  it('never deletes the last child', () => {
    expect(canDeleteChild(1)).toBe(false);
    expect(canDeleteChild(2)).toBe(true);
  });

  it('has French labels for every lantern, level and speed', () => {
    for (const c of LANTERN_COLORS) expect(fr.parents.child.lanternNames[c]).toBeTruthy();
    expect(fr.parents.levels.petits.title).toBe('Petits');
    expect(fr.parents.levels.grands.title).toBe('Grands');
    for (const s of VOICE_SPEEDS) expect(fr.parents.hub.speeds[s.id]).toBeTruthy();
  });
});
