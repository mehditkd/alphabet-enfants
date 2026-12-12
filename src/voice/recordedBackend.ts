// Plays the human recordings (expo-audio, works in silent mode) and falls back to the speech
// synthesis for anything not recorded yet. Implements the same VoiceBackend as speech.

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { PlayCallbacks, Utterance, VoiceBackend } from '../core/voice';
import { recordingFor } from './recordings';

export class RecordedBackend implements VoiceBackend {
  private player: AudioPlayer | null = null;
  private current: 'audio' | 'fallback' | null = null;

  constructor(private fallback: VoiceBackend) {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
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
      if (!this.player) this.player = createAudioPlayer(source);
      else this.player.replace(source);
      const p = this.player;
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
    else if (this.player) {
      try {
        this.player.pause();
      } catch {}
    }
    this.current = null;
  }
}
