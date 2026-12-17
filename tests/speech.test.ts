import { describe, expect, it } from 'vitest';
import { SPEECH, analyse, meterLevel, noiseFloor, shouldStop, type LevelSample } from '../src/core/speech';

/** Samples every 50 ms: `quiet` ms of room noise, `voice` ms of voice, then `after` ms of silence. */
function take(quiet: number, voice: number, after: number, noise = -55, loud = -25): LevelSample[] {
  const out: LevelSample[] = [];
  let t = 0;
  for (; t < quiet; t += 50) out.push({ t, db: noise });
  for (; t < quiet + voice; t += 50) out.push({ t, db: loud });
  for (; t < quiet + voice + after; t += 50) out.push({ t, db: noise });
  return out;
}

describe('A61 — did the child speak?', () => {
  it('measures the room noise at the start', () => {
    expect(noiseFloor(take(400, 300, 0))).toBe(-55);
  });

  it('a syllable is voice; silence or a click is not', () => {
    expect(analyse(take(400, 300, 300)).spoke).toBe(true);
    expect(analyse(take(400, 0, 1500)).spoke).toBe(false);
    expect(analyse(take(400, 50, 1000)).spoke).toBe(false);
  });

  it('a whisper in a quiet room does not count', () => {
    expect(analyse(take(400, 400, 300, -70, -50)).spoke).toBe(false);
  });

  it('a noisy room needs a louder voice', () => {
    expect(analyse(take(400, 400, 300, -35, -30)).spoke).toBe(false);
    expect(analyse(take(400, 400, 300, -35, -15)).spoke).toBe(true);
  });

  it('stops by itself after the child stops speaking', () => {
    const s = take(300, 300, SPEECH.trailingSilenceMs + 100);
    expect(shouldStop(s.slice(0, 10), s[9].t)).toBe('continue');
    expect(shouldStop(s, s.at(-1)!.t)).toBe('done');
  });

  it('stops and says « not heard » when nothing comes', () => {
    const s = take(SPEECH.noVoiceMs + 100, 0, 0);
    expect(shouldStop(s, s.at(-1)!.t)).toBe('silent');
  });

  it('never records longer than the maximum', () => {
    const s = take(200, SPEECH.maxMs, 0);
    expect(shouldStop(s, s.at(-1)!.t)).toBe('done');
  });

  it('A62: a whole sentence is not a letter sound', async () => {
    const { verdict } = await import('../src/core/speech');
    expect(verdict(take(300, 400, 800))).toBe('ok');
    expect(verdict(take(300, 2500, 800))).toBe('tooLong');
    expect(verdict(take(300, 0, 1500))).toBe('silent');
  });

  it('meter between 0 and 1', () => {
    expect(meterLevel(undefined)).toBe(0);
    expect(meterLevel(-160)).toBe(0);
    expect(meterLevel(0)).toBe(1);
  });
});
