// Parent area (A30): small pure rules shared by the screens. No I/O.

import { DEFAULT_SETTINGS, LEVELS, type Level } from './db/repo';
import { addDays, type DayKey } from './streak';

/** Voice speeds a parent can choose (the `voiceRate` setting). */
export const VOICE_SPEEDS = [
  { id: 'slow', rate: 0.7 },
  { id: 'normal', rate: DEFAULT_SETTINGS.voiceRate },
  { id: 'fast', rate: 1.0 },
] as const;
export type VoiceSpeedId = (typeof VOICE_SPEEDS)[number]['id'];

/** The speed button closest to a stored rate. */
export function voiceSpeedOf(rate: number): VoiceSpeedId {
  let best: (typeof VOICE_SPEEDS)[number] = VOICE_SPEEDS[1];
  for (const s of VOICE_SPEEDS) if (Math.abs(s.rate - rate) < Math.abs(best.rate - rate)) best = s;
  return best.id;
}

/**
 * Multiplier applied to the synthetic voice (SpeechBackend.rate): 1 at the default setting, so
 * the per-language base speeds tuned for 4-year-olds stay as they are. Recordings are not affected.
 */
export function speechMultiplier(voiceRate: number): number {
  const r = Math.min(1.2, Math.max(0.5, voiceRate));
  return Math.round((r / DEFAULT_SETTINGS.voiceRate) * 100) / 100;
}

/** Levels in display order (Petits first). */
export const LEVEL_CHOICES: readonly Level[] = LEVELS;
export const GOAL_CHOICES = [1, 2, 3] as const;

/** Days a parent can pause from the parent area: today and tomorrow (SPEC §3, « pause »). */
export function pauseDays(today: DayKey): { today: DayKey; tomorrow: DayKey } {
  return { today, tomorrow: addDays(today, 1) };
}

/** A child can be deleted only if another one remains (the app always needs a child). */
export function canDeleteChild(profileCount: number): boolean {
  return profileCount > 1;
}
