// V1 backend: the phone's speech synthesis (expo-speech, included in Expo Go).
// Later a recordings backend will play the teacher's files (expo-audio) and fall back to
// this one for ids not recorded yet.

import * as Speech from 'expo-speech';
import { LOCALES, pickVoice, type Lang, type PlayCallbacks, type Utterance, type VoiceBackend } from '../core/voice';

/** Default speed per language, slow enough for a 4-year-old. */
const BASE_RATE: Record<Lang, number> = { fr: 0.9, ar: 0.85 };

export class SpeechBackend implements VoiceBackend {
  private voices: Partial<Record<Lang, string>> = {};
  /** Global speed multiplier (parent setting, slower for « Petits »). */
  rate = 1;

  constructor() {
    // Pick the best installed voice once; until then the engine default is used.
    Speech.getAvailableVoicesAsync()
      .then((list) => {
        for (const lang of ['fr', 'ar'] as const) {
          this.voices[lang] = pickVoice(list, lang)?.identifier;
        }
      })
      .catch(() => undefined);
  }

  /** False when the device has no voice for this language (parent space can explain how to add one). */
  hasVoice(lang: Lang): boolean {
    return this.voices[lang] !== undefined;
  }

  play(u: Utterance, cb: PlayCallbacks): void {
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      cb.onEnd();
    };
    Speech.speak(u.text, {
      language: LOCALES[u.lang],
      voice: this.voices[u.lang],
      rate: BASE_RATE[u.lang] * this.rate * (u.rate ?? 1),
      onDone: end,
      onStopped: end,
      onError: end,
    });
  }

  stop(): Promise<void> {
    return Speech.stop();
  }
}
