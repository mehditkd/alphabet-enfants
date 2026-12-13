// Plays the human recordings (expo-audio, works in silent mode) and falls back to the speech
// synthesis for anything not recorded yet. Implements the same VoiceBackend as speech.

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { PlayCallbacks, Utterance, VoiceBackend } from '../core/voice';
import { RECORDINGS, recordingFor } from './recordings';

export class RecordedBackend implements VoiceBackend {
  /** One player per recording: replacing the source of a single player is unreliable (web kept the first sound). */
  private players = new Map<number, AudioPlayer>();
  private playing: AudioPlayer | null = null;
  private current: 'audio' | 'fallback' | null = null;

  constructor(private fallback: VoiceBackend) {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
    // Load every recording at start so a tap plays instantly (Mehdi: no delay).
    for (const source of new Set(Object.values(RECORDINGS))) {
      try {
        this.players.set(source, createAudioPlayer(source));
      } catch {}
    }
  }

  play(u: Utterance, cb: PlayCallbacks): void {
    const source = recordingFor(u.id);
    if (source === undefined) {
      this.current = 'fallback';
      this.fallback.play(u, cb);
      return;
    }
    this.current = 'audio';
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      sub?.remove();
      cb.onEnd();
    };
    let sub: { remove(): void } | undefined;
    try {
      let p = this.players.get(source);
      if (!p) {
        p = createAudioPlayer(source);
        this.players.set(source, p);
      }
      this.playing = p;
      sub = p.addListener('playbackStatusUpdate', (s) => {
        if (s.didJustFinish) end();
      });
      p.seekTo(0).catch(() => undefined);
      p.play();
    } catch {
      end();
    }
  }

  async stop(): Promise<void> {
    if (this.current === 'fallback') await this.fallback.stop();
    else if (this.playing) {
      try {
        this.playing.pause();
      } catch {}
    }
    this.current = null;
  }
}
