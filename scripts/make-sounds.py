#!/usr/bin/env python3
"""Generates the app's answer sounds (A08). Original work of the project, no third-party audio.

Rule (Mehdi, manhaj): NO music — no note, melody, chime or bell. Every sound here is filtered
noise with a short envelope (like a soft knock or a puff of air), never a pitched tone.

Usage: python3 scripts/make-sounds.py   (needs numpy + scipy; writes assets/sounds/*.wav)
Deterministic: fixed random seed, so the files are identical on every run.
"""
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

SR = 44_100
OUT = Path(__file__).resolve().parent.parent / "assets" / "sounds"
rng = np.random.default_rng(1405)


def env(n: int, attack: float, decay: float) -> np.ndarray:
    t = np.arange(n) / SR
    a = np.clip(t / attack, 0, 1)
    return a * np.exp(-np.maximum(t - attack, 0) / decay)


def band(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    return sosfilt(butter(2, [lo, hi], btype="bandpass", fs=SR, output="sos"), x)


def low(x: np.ndarray, hi: float) -> np.ndarray:
    return sosfilt(butter(2, hi, btype="lowpass", fs=SR, output="sos"), x)


def knock(dur: float, lo: float, hi: float, decay: float) -> np.ndarray:
    """A soft wooden knock: a burst of band-limited noise that dies quickly (no pitch)."""
    n = int(dur * SR)
    return band(rng.standard_normal(n), lo, hi) * env(n, 0.002, decay)


def place(total: float, parts: list[tuple[float, np.ndarray, float]]) -> np.ndarray:
    out = np.zeros(int(total * SR))
    for start, sig, gain in parts:
        i = int(start * SR)
        seg = sig[: len(out) - i]
        out[i : i + len(seg)] += gain * seg
    return out


def puff(dur: float, lo0: float, hi0: float, lo1: float, hi1: float) -> np.ndarray:
    """A puff of air whose brightness rises (a 'whoosh'), built from short filtered slices."""
    n = int(dur * SR)
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    step = 512
    for k in range(0, n, step):
        f = k / n
        seg = band(noise[max(0, k - 2048) : k + step], lo0 + (lo1 - lo0) * f, hi0 + (hi1 - hi0) * f)
        out[k : k + step] = seg[-min(step, n - k) :]
    t = np.arange(n) / SR
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return out * shape


def finish(x: np.ndarray, peak: float) -> np.ndarray:
    x = x / (np.max(np.abs(x)) or 1) * peak
    fade = int(0.01 * SR)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def write(name: str, x: np.ndarray) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(OUT / name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name}: {len(x) / SR * 1000:.0f} ms")


# Right answer: two light knocks, the second a little brighter ("tok-tik"), ~220 ms.
correct = place(0.24, [
    (0.0, knock(0.12, 700, 1600, 0.022), 1.0),
    (0.085, knock(0.14, 1500, 3400, 0.03), 0.9),
])
write("correct.wav", finish(correct, 0.55))

# Not yet: one soft, muffled low knock, quieter — calm, never a buzzer. ~180 ms.
n = int(0.18 * SR)
wrong = low(rng.standard_normal(n), 260) * env(n, 0.004, 0.045)
write("wrong.wav", finish(wrong, 0.35))

# End of lesson: a rising puff of air and three quick light knocks. ~900 ms.
complete = place(0.95, [
    (0.0, puff(0.55, 300, 900, 1800, 4200), 0.7),
    (0.45, knock(0.12, 900, 2000, 0.025), 0.9),
    (0.56, knock(0.12, 1200, 2600, 0.025), 0.9),
    (0.67, knock(0.16, 1600, 3600, 0.035), 1.0),
])
write("complete.wav", finish(complete, 0.5))

# Streak of right answers: a short bright puff, ~350 ms.
streak = puff(0.35, 800, 2000, 2500, 6000)
write("streak.wav", finish(streak, 0.4))
