// Recordings made by Mehdi (human voice, replaces the robotic synthesis). Generated list:
// add a line when a new recording arrives (ids from docs/RECORDING-LIST.md).
// Source and processing: docs/DATA-SOURCES.md.
//
// A62 (Mehdi, 17/12: « il dit alif et non le vrai son, a »): his 28 recordings are the letter
// NAMES (أَلِف بَاء …). The SOUNDS (أَ بَ تَ …) are cut from them by scripts/derive-letter-sounds.py.

export const RECORDINGS: Record<string, number> = {
  // Names of the letters
  'ar.name.alif': require('../../assets/voice/ar/name/alif.mp3'),
  'ar.name.ba': require('../../assets/voice/ar/name/ba.mp3'),
  'ar.name.ta': require('../../assets/voice/ar/name/ta.mp3'),
  'ar.name.tha': require('../../assets/voice/ar/name/tha.mp3'),
  'ar.name.jim': require('../../assets/voice/ar/name/jim.mp3'),
  'ar.name.ha': require('../../assets/voice/ar/name/ha.mp3'),
  'ar.name.kha': require('../../assets/voice/ar/name/kha.mp3'),
  'ar.name.dal': require('../../assets/voice/ar/name/dal.mp3'),
  'ar.name.dhal': require('../../assets/voice/ar/name/dhal.mp3'),
  'ar.name.ra': require('../../assets/voice/ar/name/ra.mp3'),
  'ar.name.zay': require('../../assets/voice/ar/name/zay.mp3'),
  'ar.name.sin': require('../../assets/voice/ar/name/sin.mp3'),
  'ar.name.shin': require('../../assets/voice/ar/name/shin.mp3'),
  'ar.name.sad': require('../../assets/voice/ar/name/sad.mp3'),
  'ar.name.dad': require('../../assets/voice/ar/name/dad.mp3'),
  'ar.name.taa': require('../../assets/voice/ar/name/taa.mp3'),
  'ar.name.zaa': require('../../assets/voice/ar/name/zaa.mp3'),
  'ar.name.ayn': require('../../assets/voice/ar/name/ayn.mp3'),
  'ar.name.ghayn': require('../../assets/voice/ar/name/ghayn.mp3'),
  'ar.name.fa': require('../../assets/voice/ar/name/fa.mp3'),
  'ar.name.qaf': require('../../assets/voice/ar/name/qaf.mp3'),
  'ar.name.kaf': require('../../assets/voice/ar/name/kaf.mp3'),
  'ar.name.lam': require('../../assets/voice/ar/name/lam.mp3'),
  'ar.name.mim': require('../../assets/voice/ar/name/mim.mp3'),
  'ar.name.nun': require('../../assets/voice/ar/name/nun.mp3'),
  'ar.name.haa': require('../../assets/voice/ar/name/haa.mp3'),
  'ar.name.waw': require('../../assets/voice/ar/name/waw.mp3'),
  'ar.name.ya': require('../../assets/voice/ar/name/ya.mp3'),
  // Sounds of the letters (with fatha)
  'ar.syl.alif.fatha': require('../../assets/voice/ar/sound/alif.mp3'),
  'ar.syl.ba.fatha': require('../../assets/voice/ar/sound/ba.mp3'),
  'ar.syl.ta.fatha': require('../../assets/voice/ar/sound/ta.mp3'),
  'ar.syl.tha.fatha': require('../../assets/voice/ar/sound/tha.mp3'),
  'ar.syl.jim.fatha': require('../../assets/voice/ar/sound/jim.mp3'),
  'ar.syl.ha.fatha': require('../../assets/voice/ar/sound/ha.mp3'),
  'ar.syl.kha.fatha': require('../../assets/voice/ar/sound/kha.mp3'),
  'ar.syl.dal.fatha': require('../../assets/voice/ar/sound/dal.mp3'),
  'ar.syl.dhal.fatha': require('../../assets/voice/ar/sound/dhal.mp3'),
  'ar.syl.ra.fatha': require('../../assets/voice/ar/sound/ra.mp3'),
  'ar.syl.zay.fatha': require('../../assets/voice/ar/sound/zay.mp3'),
  'ar.syl.sin.fatha': require('../../assets/voice/ar/sound/sin.mp3'),
  'ar.syl.shin.fatha': require('../../assets/voice/ar/sound/shin.mp3'),
  'ar.syl.sad.fatha': require('../../assets/voice/ar/sound/sad.mp3'),
  'ar.syl.dad.fatha': require('../../assets/voice/ar/sound/dad.mp3'),
  'ar.syl.taa.fatha': require('../../assets/voice/ar/sound/taa.mp3'),
  'ar.syl.zaa.fatha': require('../../assets/voice/ar/sound/zaa.mp3'),
  'ar.syl.ayn.fatha': require('../../assets/voice/ar/sound/ayn.mp3'),
  'ar.syl.ghayn.fatha': require('../../assets/voice/ar/sound/ghayn.mp3'),
  'ar.syl.fa.fatha': require('../../assets/voice/ar/sound/fa.mp3'),
  'ar.syl.qaf.fatha': require('../../assets/voice/ar/sound/qaf.mp3'),
  'ar.syl.kaf.fatha': require('../../assets/voice/ar/sound/kaf.mp3'),
  'ar.syl.lam.fatha': require('../../assets/voice/ar/sound/lam.mp3'),
  'ar.syl.mim.fatha': require('../../assets/voice/ar/sound/mim.mp3'),
  'ar.syl.nun.fatha': require('../../assets/voice/ar/sound/nun.mp3'),
  'ar.syl.haa.fatha': require('../../assets/voice/ar/sound/haa.mp3'),
  'ar.syl.waw.fatha': require('../../assets/voice/ar/sound/waw.mp3'),
  'ar.syl.ya.fatha': require('../../assets/voice/ar/sound/ya.mp3'),
};

/** Recording to play for an utterance id (undefined: the speech synthesis says it). */
export function recordingFor(id: string): number | undefined {
  return RECORDINGS[id];
}
