import type { Utterance } from '../core/voice';

/**
 * Drops an utterance that would play the same recording as the one just before it (a letter's
 * name and sound share a recording until the names are recorded): no « a… a », no delay.
 */
export function dedupeRecordings(
  items: readonly Utterance[],
  recordingFor: (id: string) => number | undefined,
): Utterance[] {
  const out: Utterance[] = [];
  for (const u of items) {
    const prev = out[out.length - 1];
    const r = recordingFor(u.id);
    if (prev && r !== undefined && recordingFor(prev.id) === r) continue;
    out.push(u);
  }
  return out;
}
