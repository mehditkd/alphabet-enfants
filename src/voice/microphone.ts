// A61 — the microphone for speaking exercises (expo-audio, works in Expo Go and on the web).
// The recording stays on the phone, in a temporary file that is replaced by the next one:
// nothing is ever sent anywhere (SPEC: children's data).

import {
  RecordingPresets,
  createAudioPlayer,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  type AudioPlayer,
} from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { meterLevel, shouldStop, verdict, type LevelSample } from '../core/speech';

export type MicState = 'idle' | 'asking' | 'denied' | 'listening' | 'heard' | 'silent' | 'tooLong';

const POLL_MS = 50;

export function useMicrophone() {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const [state, setState] = useState<MicState>('idle');
  const [level, setLevel] = useState(0);
  const [uri, setUri] = useState<string | null>(null);
  const samples = useRef<LevelSample[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const player = useRef<AudioPlayer | null>(null);
  const alive = useRef(true);

  const clearTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const finish = useCallback(async (decision: 'done' | 'silent') => {
    clearTimer();
    try {
      await recorder.stop();
    } catch {
      // already stopped
    }
    try {
      // Back to playback mode (iOS would otherwise play through the earpiece).
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    } catch {
      // ignore
    }
    if (!alive.current) return;
    setLevel(0);
    const v = decision === 'done' ? verdict(samples.current) : 'silent';
    setUri(v === 'ok' ? recorder.uri : null);
    setState(v === 'ok' ? 'heard' : v);
  }, [recorder]);

  const start = useCallback(async () => {
    if (state === 'listening' || state === 'asking') return;
    setState('asking');
    const perm = await requestRecordingPermissionsAsync().catch(() => ({ granted: false }));
    if (!alive.current) return;
    if (!perm.granted) {
      setState('denied');
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e) {
      console.warn('microphone: cannot record', e);
      setState('denied');
      return;
    }
    samples.current = [];
    setUri(null);
    setState('listening');
    const t0 = Date.now();
    clearTimer();
    timer.current = setInterval(() => {
      const st = recorder.getStatus();
      const now = Date.now();
      const db = typeof st.metering === 'number' ? st.metering : -160;
      samples.current.push({ t: now - t0, db });
      setLevel(meterLevel(db));
      const d = shouldStop(samples.current, now - t0);
      if (d !== 'continue') void finish(d);
    }, POLL_MS);
  }, [recorder, state, finish]);

  /** The child presses again: stop now. */
  const stop = useCallback(() => {
    if (state === 'listening') void finish('done');
  }, [state, finish]);

  /** Plays the child's own voice; resolves when it ends (or after 4 s). */
  const playBack = useCallback(async (): Promise<void> => {
    if (!uri) return;
    player.current?.remove();
    const p = createAudioPlayer(uri);
    player.current = p;
    p.play();
    await new Promise<void>((resolve) => {
      const started = Date.now();
      const iv = setInterval(() => {
        const done = !p.playing && Date.now() - started > 300;
        if (done || Date.now() - started > 4500) {
          clearInterval(iv);
          resolve();
        }
      }, 80);
    });
  }, [uri]);

  const reset = useCallback(() => {
    setState('idle');
    setUri(null);
    setLevel(0);
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimer();
      player.current?.remove();
      if (recorder.isRecording) void recorder.stop().catch(() => undefined);
    };
  }, [recorder]);

  return { state, level, start, stop, playBack, reset, hasVoice: uri !== null };
}
