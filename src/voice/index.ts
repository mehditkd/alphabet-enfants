// The single voice of the app. Screens only use this module:
//   voice.say(phrase('lesson.start'))
//   voice.say(withLetter('instr.touch_letter', 'ba'))
//   const speaking = useSpeaking();
// Nothing ever overlaps: a new `say` cuts the previous one unless { interrupt: false }.

import { useSyncExternalStore } from 'react';
import { VoiceQueue } from '../core/voice';
import { SpeechBackend } from './speechBackend';

export const speechBackend = new SpeechBackend();
export const voice = new VoiceQueue(speechBackend);

/** True while something is being said (to animate the speaker button or Nour). */
export function useSpeaking(): boolean {
  return useSyncExternalStore(
    (cb) => voice.subscribe(cb),
    () => voice.isSpeaking(),
    () => false,
  );
}

export { letterName, letterSound, madd, phrase, randomGentle, randomPraise, syllable, tanwin, withLetter } from '../core/phrases';
