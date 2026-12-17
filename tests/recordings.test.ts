import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { LETTERS } from '../src/core/letters';
import { letterSound } from '../src/core/phrases';

// src/voice/recordings.ts uses require() on mp3 files, so it is checked as text here.
const src = readFileSync('src/voice/recordings.ts', 'utf8');
const entries = [...src.matchAll(/'([\w.]+)': require\('\.\.\/\.\.\/(assets\/voice\/[\w/]+\.mp3)'\)/g)];

describe('recordings', () => {
  it('every listed recording exists and is documented', () => {
    const sources = readFileSync('docs/DATA-SOURCES.md', 'utf8');
    expect(entries.length).toBeGreaterThan(0);
    for (const [, , file] of entries) {
      expect(existsSync(file)).toBe(true);
    }
    expect(sources).toContain('assets/voice/ar/');
  });
  it('the 28 letter sounds are recorded with the ids used by the app', () => {
    const ids = new Set(entries.map((e) => e[1]));
    for (const l of LETTERS) expect(ids.has(letterSound(l.id).id)).toBe(true);
  });

  it('A62: a letter name and its sound are two different recordings (« a », not « alif »)', async () => {
    const { letterName } = await import('../src/core/phrases');
    const fileOf = new Map(entries.map((e) => [e[1], e[2]]));
    for (const l of LETTERS) {
      const name = fileOf.get(letterName(l.id).id);
      const sound = fileOf.get(letterSound(l.id).id);
      expect(name, l.id).toBe(`assets/voice/ar/name/${l.id}.mp3`);
      expect(sound, l.id).toBe(`assets/voice/ar/sound/${l.id}.mp3`);
    }
  });
});

describe('instant letter sound', () => {
  it('a letter name and sound sharing one recording are played once', async () => {
    const { dedupeRecordings } = await import('../src/voice/dedupe');
    const { letterName } = await import('../src/core/phrases');
    const ids = dedupeRecordings([letterName('ba'), letterSound('ba')], (id) => (id.includes('.ba') ? 7 : undefined));
    expect(ids).toHaveLength(1);
    const two = dedupeRecordings([letterSound('ba'), letterSound('ta')], (id) => (id.includes('.ba') ? 7 : id.includes('.ta') ? 8 : undefined));
    expect(two).toHaveLength(2);
  });
});
