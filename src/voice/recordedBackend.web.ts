// Web version, built for INSTANT playback (Mehdi: « quand j'appuie, le son doit partir tout de
// suite »). All recordings are downloaded and decoded once into memory (Web Audio API), so a
// tap plays the sound with no network or decoding delay. The AudioContext is unlocked by the
// first tap anywhere (iOS Safari rule). Until a sound is decoded, a reused <audio> element
// plays it instead, and the speech synthesis covers anything not recorded.

import { Asset } from 'expo-asset';
import type { PlayCallbacks, Utterance, VoiceBackend } from '../core/voice';
import { RECORDINGS, recordingFor } from './recordings';

type Ctx = AudioContext;

export class RecordedBackend implements VoiceBackend {
  private ctx: Ctx | null = null;
  private buffers = new Map<number, AudioBuffer>();
  private node: AudioBufferSourceNode | null = null;
  private el: HTMLAudioElement | null = null;
  private current: 'buffer' | 'element' | 'fallback' | null = null;
  private endCurrent: (() => void) | null = null;

  constructor(private fallback: VoiceBackend) {
    if (typeof window === 'undefined') return;
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) {
      try {
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    const unlock = () => {
      this.ctx?.resume().catch(() => undefined);
      // Also unlock the fallback <audio> element.
      const el = this.audio();
      if (!el.src) {
        el.muted = true;
        el.play().catch(() => undefined).finally(() => {
          el.pause();
          el.muted = false;
        });
      }
    };
    document.addEventListener('pointerdown', unlock, { capture: true });
    document.addEventListener('touchend', unlock, { capture: true });
    this.preload();
  }

  /** Downloads and decodes every recording once, in the background. */
  private preload(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const source of new Set(Object.values(RECORDINGS))) {
      const uri = Asset.fromModule(source).uri;
      fetch(uri)
        .then((r) => r.arrayBuffer())
        .then(
          (data) =>
            new Promise<AudioBuffer>((resolve, reject) => {
              // Callback form: older Safari has no promise version.
              ctx.decodeAudioData(data, resolve, reject);
            }),
        )
        .then((buf) => this.buffers.set(source, buf))
        .catch(() => undefined);
    }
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
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      this.endCurrent = null;
      cb.onEnd();
    };
    this.endCurrent = end;

    const buf = this.buffers.get(source);
    const ctx = this.ctx;
    if (buf && ctx) {
      this.current = 'buffer';
      try {
        if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
        const node = ctx.createBufferSource();
        node.buffer = buf;
        node.connect(ctx.destination);
        node.onended = end;
        node.start(0);
        this.node = node;
        return;
      } catch {
        // fall through to the <audio> element
      }
    }

    this.current = 'element';
    const el = this.audio();
    const onDone = () => {
      el.removeEventListener('ended', onDone);
      el.removeEventListener('error', onDone);
      end();
    };
    el.addEventListener('ended', onDone);
    el.addEventListener('error', onDone);
    try {
      el.src = Asset.fromModule(source).uri;
      el.currentTime = 0;
      el.play().catch(onDone);
    } catch {
      onDone();
    }
  }

  async stop(): Promise<void> {
    if (this.current === 'fallback') await this.fallback.stop();
    else if (this.current === 'buffer' && this.node) {
      try {
        this.node.onended = null;
        this.node.stop();
      } catch {}
      this.node = null;
      this.endCurrent?.();
    } else if (this.current === 'element' && this.el) {
      this.el.pause();
      this.endCurrent?.();
    }
    this.current = null;
  }
}
