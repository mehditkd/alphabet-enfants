// Recordings made by Mehdi (human voice, replaces the robotic synthesis). Generated list:
// add a line when a new recording arrives (ids from docs/RECORDING-LIST.md).
// Source and processing: docs/DATA-SOURCES.md.

export const RECORDINGS: Record<string, number> = {
  'ar.syl.alif.fatha': require('../../assets/voice/ar/alif.mp3'),
  'ar.syl.ba.fatha': require('../../assets/voice/ar/ba.mp3'),
  'ar.syl.ta.fatha': require('../../assets/voice/ar/ta.mp3'),
  'ar.syl.tha.fatha': require('../../assets/voice/ar/tha.mp3'),
  'ar.syl.jim.fatha': require('../../assets/voice/ar/jim.mp3'),
  'ar.syl.ha.fatha': require('../../assets/voice/ar/ha.mp3'),
  'ar.syl.kha.fatha': require('../../assets/voice/ar/kha.mp3'),
  'ar.syl.dal.fatha': require('../../assets/voice/ar/dal.mp3'),
  'ar.syl.dhal.fatha': require('../../assets/voice/ar/dhal.mp3'),
  'ar.syl.ra.fatha': require('../../assets/voice/ar/ra.mp3'),
  'ar.syl.zay.fatha': require('../../assets/voice/ar/zay.mp3'),
  'ar.syl.sin.fatha': require('../../assets/voice/ar/sin.mp3'),
  'ar.syl.shin.fatha': require('../../assets/voice/ar/shin.mp3'),
  'ar.syl.sad.fatha': require('../../assets/voice/ar/sad.mp3'),
  'ar.syl.dad.fatha': require('../../assets/voice/ar/dad.mp3'),
  'ar.syl.taa.fatha': require('../../assets/voice/ar/taa.mp3'),
  'ar.syl.zaa.fatha': require('../../assets/voice/ar/zaa.mp3'),
  'ar.syl.ayn.fatha': require('../../assets/voice/ar/ayn.mp3'),
  'ar.syl.ghayn.fatha': require('../../assets/voice/ar/ghayn.mp3'),
  'ar.syl.fa.fatha': require('../../assets/voice/ar/fa.mp3'),
  'ar.syl.qaf.fatha': require('../../assets/voice/ar/qaf.mp3'),
  'ar.syl.kaf.fatha': require('../../assets/voice/ar/kaf.mp3'),
  'ar.syl.lam.fatha': require('../../assets/voice/ar/lam.mp3'),
  'ar.syl.mim.fatha': require('../../assets/voice/ar/mim.mp3'),
  'ar.syl.nun.fatha': require('../../assets/voice/ar/nun.mp3'),
  'ar.syl.haa.fatha': require('../../assets/voice/ar/haa.mp3'),
  'ar.syl.waw.fatha': require('../../assets/voice/ar/waw.mp3'),
  'ar.syl.ya.fatha': require('../../assets/voice/ar/ya.mp3'),
};

/**
 * Recording to play for an utterance id. Until the letter names are recorded, a letter's
 * name (ar.name.<id>) uses the recording of its sound (ar.syl.<id>.fatha): a natural voice
 * saying « ba » is better for a child than a robotic « bā' ».
 */
export function recordingFor(id: string): number | undefined {
  if (RECORDINGS[id] !== undefined) return RECORDINGS[id];
  const name = /^ar\.name\.(\w+)$/.exec(id);
  return name ? RECORDINGS[`ar.syl.${name[1]}.fatha`] : undefined;
}
