// Web version: ONE <audio> element reused for every recording. iOS Safari only lets an audio
// element play without a fresh tap once it has been "unlocked" by a first tap; creating a new
// element per sound (expo-audio's replace() does) leaves later sounds silent or stuck.

import { Asset } from 'expo-asset';
import type { PlayCallbacks, Utterance, VoiceBackend } from '../core/voice';
import { recordingFor } from './recordings';

export class RecordedBackend implements VoiceBackend {
  private el: HTMLAudioElement | null = null;
  private current: 'audio' | 'fallback' | null = null;
  private endCurrent: (() => void) | null = null;

  constructor(private fallback: VoiceBackend) {
    if (typeof document === 'undefined') return;
    // Unlock the element on the first tap anywhere, so later sounds may play automatically.
    const unlock = () => {
      const el = this.audio();
      if (el.src) return;
      el.muted = true;
      el.play().catch(() => undefined).finally(() => {
        el.pause();
        el.muted = false;
      });
    };
    document.addEventListener('pointerdown', unlock, { once: true, capture: true });
  }

  private audio(): HTMLAudioElement {
    if (!this.el) {
      this.el = new Audio();
      this.el.preload = 'auto';
    }
    return this.el;
  }

  play(u: Utterance, cb: PlayCallbacks): void {
    const source = recordingFor(u.id);
    if (source === undefined) {
      this.current = 'fallback';
      this.fallback.play(u, cb);
      return;
    }
    this.current = 'audio';
    const el = this.audio();
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      el.removeEventListener('ended', end);
      el.removeEventListener('error', end);
      this.endCurrent = null;
      cb.onEnd();
    };
    this.endCurrent = end;
    el.addEventListener('ended', end);
    el.addEventListener('error', end);
    try {
      el.src = Asset.fromModule(source).uri;
      el.currentTime = 0;
      el.play().catch(end);
    } catch {
      end();
    }
  }

  async stop(): Promise<void> {
    if (this.current === 'fallback') await this.fallback.stop();
    else if (this.el) {
      this.el.pause();
      this.endCurrent?.();
    }
    this.current = null;
  }
}
