// Voice: everything the app says out loud goes through one queue, so two sentences never
// overlap and a new instruction can cleanly cut the previous one. Pure TypeScript: the
// actual sound comes from a VoiceBackend (expo-speech in V1, teacher recordings later),
// so screens never know which one is used.

export type Lang = 'fr' | 'ar';

/** One thing to say. `id` is the stable recording id listed in docs/RECORDING-LIST.md. */
export type Utterance = {
  id: string;
  text: string;
  lang: Lang;
  /** Speed multiplier relative to the backend's default for this language (1 = normal). */
  rate?: number;
};

export type PlayCallbacks = {
  /** Must be called exactly once when the sound ended, failed or was stopped. */
  onEnd: () => void;
};

export interface VoiceBackend {
  /** Starts playing. Never called while a previous utterance is still playing. */
  play(u: Utterance, cb: PlayCallbacks): void;
  /** Stops whatever is playing. The queue waits for the promise before playing again. */
  stop(): Promise<void>;
}

/** Minimal timer API so tests can drive time. */
export type Timers = {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
};

const realTimers: Timers = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

/**
 * Upper bound for how long an utterance can take. Speech engines sometimes never fire their
 * "done" event (web, missing language pack); the queue then moves on after this delay so
 * the child is never stuck waiting.
 */
export function maxDurationMs(u: Utterance): number {
  const perChar = u.lang === 'ar' ? 260 : 110;
  return Math.round(2500 + (u.text.length * perChar) / Math.max(0.3, u.rate ?? 1));
}

export type SayOptions = {
  /** Cut what is playing and drop what is queued (default true: the newest instruction wins). */
  interrupt?: boolean;
};

type Job = { items: Utterance[]; resolve: (completed: boolean) => void };

export class VoiceQueue {
  private jobs: Job[] = [];
  private current: { job: Job; index: number; token: number; timer: unknown } | null = null;
  private token = 0;
  private stopping: Promise<void> | null = null;
  private listeners = new Set<() => void>();
  private speaking = false;

  constructor(private backend: VoiceBackend, private timers: Timers = realTimers) {}

  /**
   * Says one or several utterances in order. Resolves `true` when everything was said,
   * `false` if it was interrupted or stopped before the end.
   */
  say(what: Utterance | readonly Utterance[], opts: SayOptions = {}): Promise<boolean> {
    const items = (Array.isArray(what) ? [...what] : [what as Utterance]).filter((u) => u.text.trim() !== '');
    const interrupt = opts.interrupt ?? true;
    return new Promise<boolean>((resolve) => {
      if (interrupt) this.cancelAll();
      if (items.length === 0) {
        resolve(true);
        return;
      }
      this.jobs.push({ items, resolve });
      this.pump();
    });
  }

  /** Silence: stops the current sound and forgets everything queued. */
  stop(): Promise<void> {
    this.cancelAll();
    return this.stopping ?? Promise.resolve();
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  /** Called whenever isSpeaking() may have changed (for the speaker button animation). */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private setSpeaking(v: boolean) {
    if (this.speaking === v) return;
    this.speaking = v;
    for (const l of this.listeners) l();
  }

  private cancelAll() {
    const pending = this.jobs;
    this.jobs = [];
    const cur = this.current;
    if (cur) {
      this.timers.clearTimeout(cur.timer);
      this.current = null;
      this.token++; // late callbacks from the stopped sound are ignored
      cur.job.resolve(false);
      const done = this.backend.stop().catch(() => undefined);
      const stopping: Promise<void> = done.then(() => {
        if (this.stopping === stopping) this.stopping = null;
        this.pump();
      });
      this.stopping = stopping;
    }
    for (const j of pending) j.resolve(false);
    if (!this.current && this.jobs.length === 0) this.setSpeaking(false);
  }

  private pump() {
    if (this.current || this.stopping) return;
    const job = this.jobs[0];
    if (!job) {
      this.setSpeaking(false);
      return;
    }
    this.playAt(job, 0);
  }

  private playAt(job: Job, index: number) {
    const u = job.items[index];
    const token = ++this.token;
    const finish = () => this.onItemEnd(token);
    const timer = this.timers.setTimeout(finish, maxDurationMs(u));
    this.current = { job, index, token, timer };
    this.setSpeaking(true);
    try {
      this.backend.play(u, { onEnd: finish });
    } catch {
      finish();
    }
  }

  private onItemEnd(token: number) {
    const cur = this.current;
    if (!cur || cur.token !== token) return;
    this.timers.clearTimeout(cur.timer);
    this.current = null;
    if (cur.index + 1 < cur.job.items.length) {
      this.playAt(cur.job, cur.index + 1);
      return;
    }
    this.jobs.shift();
    cur.job.resolve(true);
    this.pump();
  }
}

// --- Voice choice -----------------------------------------------------------------------

export type VoiceInfo = { identifier: string; language: string; quality?: string };

export const LOCALES: Record<Lang, string> = { fr: 'fr-FR', ar: 'ar-SA' };

/**
 * Best installed voice for a language: exact locale first (fr-FR, ar-SA), then any voice of
 * that language; "Enhanced" quality preferred. Undefined if the device has none (the engine
 * then uses its default, and the parent space can warn that a language pack is missing).
 */
export function pickVoice(voices: readonly VoiceInfo[], lang: Lang): VoiceInfo | undefined {
  const norm = (s: string) => s.replace('_', '-').toLowerCase();
  const locale = norm(LOCALES[lang]);
  const score = (v: VoiceInfo) => {
    const l = norm(v.language);
    if (l !== locale && l.split('-')[0] !== lang) return -1;
    return (l === locale ? 2 : 0) + (v.quality === 'Enhanced' ? 1 : 0);
  };
  let best: VoiceInfo | undefined;
  let bestScore = -1;
  for (const v of voices) {
    const s = score(v);
    if (s > bestScore) {
      best = v;
      bestScore = s;
    }
  }
  return best;
}
