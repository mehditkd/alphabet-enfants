// A61 — speaking exercises: did the child really speak? (pure logic, tested in tests/speech.test.ts)
//
// The app does NOT judge the pronunciation itself (docs/RECOGNITION.md): reliable open-source
// models exist for Quran recitation, not for a single letter said by a 4-year-old, and they are
// far too big to run on a phone without sending the voice to a server (forbidden: SPEC, children).
// What we can do on the phone, offline: notice that the child spoke (sound level above the room
// noise for long enough), stop the recording by itself after the child stops, and let the child
// compare their voice with the model — or an adult check (setting « Je vérifie la prononciation »).

export type LevelSample = { t: number; db: number };

/** Thresholds (dBFS) and durations (ms) — « à valider » on real phones. */
export const SPEECH = {
  /** Above the measured room noise by this much = voice. */
  overNoise: 12,
  /** Never below this level (very quiet rooms): a whisper does not count. */
  minDb: -42,
  /** Voice must last at least this long (a syllable is ~200–400 ms). */
  minVoiceMs: 140,
  /** Stop after this much silence following the voice. */
  trailingSilenceMs: 700,
  /** Stop anyway after this long. */
  maxMs: 4000,
  /** Nothing heard after this long: stop and say « je ne t'ai pas entendu ». */
  noVoiceMs: 3000,
  /** A62: a letter sound is short; more voice than this = a word or a sentence (« dis juste le son »). */
  maxVoiceMs: 1500,
  /** Samples used to measure the room noise at the start. */
  noiseWindowMs: 250,
} as const;

/** Room noise: the median level of the first samples (the child has not started yet). */
export function noiseFloor(samples: readonly LevelSample[]): number {
  if (samples.length === 0) return -60;
  const t0 = samples[0].t;
  const first = samples.filter((s) => s.t - t0 <= SPEECH.noiseWindowMs).map((s) => s.db).sort((a, b) => a - b);
  return first[Math.floor(first.length / 2)] ?? -60;
}

export function voiceThreshold(samples: readonly LevelSample[]): number {
  return Math.max(SPEECH.minDb, Math.min(noiseFloor(samples) + SPEECH.overNoise, -20));
}

export type SpeechAnalysis = { spoke: boolean; voiceMs: number; peakDb: number; lastVoiceAt?: number; firstVoiceAt?: number };

/** Voiced time = sum of intervals between consecutive samples above the threshold. */
export function analyse(samples: readonly LevelSample[]): SpeechAnalysis {
  const th = voiceThreshold(samples);
  let voiceMs = 0;
  let peakDb = -160;
  let firstVoiceAt: number | undefined;
  let lastVoiceAt: number | undefined;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    peakDb = Math.max(peakDb, s.db);
    if (s.db < th) continue;
    firstVoiceAt ??= s.t;
    lastVoiceAt = s.t;
    const dt = i > 0 ? Math.min(s.t - samples[i - 1].t, 200) : 0;
    voiceMs += dt;
  }
  return { spoke: voiceMs >= SPEECH.minVoiceMs, voiceMs, peakDb, firstVoiceAt, lastVoiceAt };
}

export type StopDecision = 'continue' | 'done' | 'silent';

/** Called on each new level sample: when to stop recording by itself. */
export function shouldStop(samples: readonly LevelSample[], now: number): StopDecision {
  if (samples.length === 0) return 'continue';
  const start = samples[0].t;
  const a = analyse(samples);
  if (a.spoke && a.lastVoiceAt !== undefined && now - a.lastVoiceAt >= SPEECH.trailingSilenceMs) return 'done';
  if (now - start >= SPEECH.maxMs) return a.spoke ? 'done' : 'silent';
  if (!a.spoke && a.firstVoiceAt === undefined && now - start >= SPEECH.noVoiceMs) return 'silent';
  return 'continue';
}

/** A62: what the recording sounds like, before any comparison: nothing, too long, or a short sound. */
export function verdict(samples: readonly LevelSample[]): 'silent' | 'tooLong' | 'ok' {
  const a = analyse(samples);
  if (!a.spoke) return 'silent';
  return a.voiceMs > SPEECH.maxVoiceMs ? 'tooLong' : 'ok';
}

/** A 0–1 level for the microphone animation. */
export function meterLevel(db: number | undefined): number {
  if (db === undefined || !Number.isFinite(db)) return 0;
  return Math.max(0, Math.min(1, (db + 55) / 45));
}
