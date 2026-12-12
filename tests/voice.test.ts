import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fr } from '../src/i18n/fr';
import { LETTERS } from '../src/core/letters';
import {
  letterName, letterSound, madd, phrase, randomGentle, randomPraise, recordingList, renderRecordingList, syllable, tanwin, withLetter,
} from '../src/core/phrases';
import { VoiceQueue, maxDurationMs, pickVoice, type PlayCallbacks, type Timers, type Utterance, type VoiceBackend } from '../src/core/voice';

// A fake backend: records what is played; the test decides when each sound ends.
class FakeBackend implements VoiceBackend {
  log: string[] = [];
  playing: { u: Utterance; cb: PlayCallbacks } | null = null;
  stops = 0;
  play(u: Utterance, cb: PlayCallbacks) {
    if (this.playing) throw new Error(`overlap: ${u.id} while ${this.playing.u.id}`);
    this.log.push(u.id);
    this.playing = { u, cb };
  }
  stop() {
    this.stops++;
    this.playing = null;
    return Promise.resolve();
  }
  finish() {
    const p = this.playing;
    this.playing = null;
    p?.cb.onEnd();
  }
}

class FakeTimers implements Timers {
  now = 0;
  private next = 1;
  private tasks = new Map<number, { at: number; fn: () => void }>();
  setTimeout(fn: () => void, ms: number) {
    const id = this.next++;
    this.tasks.set(id, { at: this.now + ms, fn });
    return id;
  }
  clearTimeout(h: unknown) {
    this.tasks.delete(h as number);
  }
  advance(ms: number) {
    this.now += ms;
    for (const [id, t] of [...this.tasks]) {
      if (t.at <= this.now) {
        this.tasks.delete(id);
        t.fn();
      }
    }
  }
}

const u = (id: string, text = id, lang: 'fr' | 'ar' = 'fr'): Utterance => ({ id, text, lang });
const tick = () => new Promise((r) => setTimeout(r, 0));

function setup() {
  const backend = new FakeBackend();
  const timers = new FakeTimers();
  return { backend, timers, q: new VoiceQueue(backend, timers) };
}

describe('VoiceQueue', () => {
  it('says a sequence in order, one at a time, then resolves true', async () => {
    const { backend, q } = setup();
    const done = q.say([u('a'), u('b'), u('c')]);
    expect(backend.log).toEqual(['a']);
    expect(q.isSpeaking()).toBe(true);
    backend.finish();
    backend.finish();
    expect(backend.log).toEqual(['a', 'b', 'c']);
    backend.finish();
    await expect(done).resolves.toBe(true);
    expect(q.isSpeaking()).toBe(false);
  });

  it('queues without overlapping when interrupt is false', async () => {
    const { backend, q } = setup();
    const first = q.say(u('a'));
    const second = q.say(u('b'), { interrupt: false });
    expect(backend.log).toEqual(['a']);
    backend.finish();
    await expect(first).resolves.toBe(true);
    expect(backend.log).toEqual(['a', 'b']);
    backend.finish();
    await expect(second).resolves.toBe(true);
  });

  it('a new instruction cuts the current one and drops the queue', async () => {
    const { backend, q } = setup();
    const first = q.say([u('a'), u('b')]);
    const queued = q.say(u('x'), { interrupt: false });
    const second = q.say(u('c'));
    await expect(first).resolves.toBe(false);
    await expect(queued).resolves.toBe(false);
    expect(backend.stops).toBe(1);
    await tick(); // waits for backend.stop() before playing again
    expect(backend.log).toEqual(['a', 'c']);
    backend.finish();
    await expect(second).resolves.toBe(true);
  });

  it('ignores a late "end" event from a stopped sound', async () => {
    const { backend, q } = setup();
    q.say(u('a'));
    const stale = backend.playing!.cb;
    q.say([u('b'), u('c')]);
    await tick();
    expect(backend.log).toEqual(['a', 'b']);
    stale.onEnd(); // the engine reports the end of "a" late: must not skip "b"
    expect(backend.log).toEqual(['a', 'b']);
  });

  it('moves on if the engine never reports the end (child never stuck)', async () => {
    const { backend, timers, q } = setup();
    const done = q.say([u('a'), u('b')]);
    backend.playing = null; // engine went silent without callback
    timers.advance(maxDurationMs(u('a')));
    expect(backend.log).toEqual(['a', 'b']);
    backend.finish();
    await expect(done).resolves.toBe(true);
  });

  it('continues when the backend throws', async () => {
    const backend: VoiceBackend = { play: () => { throw new Error('no engine'); }, stop: () => Promise.resolve() };
    const q = new VoiceQueue(backend, new FakeTimers());
    await expect(q.say([u('a'), u('b')])).resolves.toBe(true);
  });

  it('stop() silences everything and notifies listeners', async () => {
    const { backend, q } = setup();
    const changes: boolean[] = [];
    q.subscribe(() => changes.push(q.isSpeaking()));
    const done = q.say(u('a'));
    await q.stop();
    await expect(done).resolves.toBe(false);
    expect(backend.playing).toBeNull();
    expect(q.isSpeaking()).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it('skips empty texts', async () => {
    const { backend, q } = setup();
    await expect(q.say([u('a', ' ')])).resolves.toBe(true);
    expect(backend.log).toEqual([]);
  });

  it('gives Arabic more time than French', () => {
    expect(maxDurationMs(u('x', 'بَاء', 'ar'))).toBeGreaterThan(maxDurationMs(u('x', 'baaa', 'fr')));
  });
});

describe('pickVoice', () => {
  const voices = [
    { identifier: 'en', language: 'en-US' },
    { identifier: 'fr-ca', language: 'fr-CA', quality: 'Enhanced' },
    { identifier: 'fr-fr', language: 'fr-FR', quality: 'Default' },
    { identifier: 'fr-fr-hq', language: 'fr_FR', quality: 'Enhanced' },
    { identifier: 'ar-eg', language: 'ar-EG' },
  ];
  it('prefers the exact locale, then enhanced quality', () => {
    expect(pickVoice(voices, 'fr')?.identifier).toBe('fr-fr-hq');
  });
  it('falls back to another variant of the language', () => {
    expect(pickVoice(voices, 'ar')?.identifier).toBe('ar-eg');
  });
  it('returns undefined when the language is missing', () => {
    expect(pickVoice([voices[0]], 'ar')).toBeUndefined();
  });
});

describe('phrases', () => {
  it('builds French phrases and letter names with stable ids', () => {
    expect(phrase('praise.1')).toEqual({ id: 'fr.praise.1', text: fr.voice['praise.1'], lang: 'fr' });
    expect(letterName('ba')).toMatchObject({ id: 'ar.name.ba', lang: 'ar' });
    expect(withLetter('instr.touch_letter', 'ta').map((x) => x.id)).toEqual(['fr.instr.touch_letter', 'ar.name.ta']);
  });
  it('builds syllables from the letter and combining marks', () => {
    expect(syllable('ba', 'fatha').text).toBe('بَ');
    expect(syllable('alif', 'kasra').text).toBe('إِ'); // hamza below
    expect(tanwin('ba', 'fathatan').text).toBe('بًا');
    expect(madd('ba', 'damma').text).toBe('بُو');
    expect(() => madd('alif', 'fatha')).toThrow();
  });
  it('never repeats the previous praise or correction', () => {
    for (let i = 0; i < 20; i++) {
      const r = () => (i % 7) / 7;
      expect(randomPraise(r, 'fr.praise.1').id).not.toBe('fr.praise.1');
      expect(randomGentle(r, 'fr.gentle.2').id).not.toBe('fr.gentle.2');
    }
  });
  it('praise and corrections stay positive', () => {
    const neg = /\b(non|faux|nul|mauvais|perdu|raté|erreur)\b/i;
    for (const text of Object.values(fr.voice)) expect(text).not.toMatch(neg);
  });
});

describe('recording list', () => {
  it('has unique ids and covers every phrase and letter', () => {
    const all = recordingList().flatMap((s) => s.items);
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
    for (const id of Object.keys(fr.voice)) expect(all.some((x) => x.id === `fr.${id}`)).toBe(true);
    for (const l of LETTERS) {
      expect(all.some((x) => x.id === `ar.name.${l.id}`)).toBe(true);
      // the letter's sound is the fatha syllable: one recording, same text
      expect(letterSound(l.id)).toMatchObject({ id: syllable(l.id, 'fatha').id, text: syllable(l.id, 'fatha').text });
    }
  });
  it('docs/RECORDING-LIST.md is up to date', () => {
    const path = join(__dirname, '..', 'docs', 'RECORDING-LIST.md');
    const expected = renderRecordingList();
    if (process.env.UPDATE_RECORDINGS) writeFileSync(path, expected);
    expect(readFileSync(path, 'utf8'), 'run: UPDATE_RECORDINGS=1 npx vitest run tests/voice.test.ts').toBe(expected);
  });
});
