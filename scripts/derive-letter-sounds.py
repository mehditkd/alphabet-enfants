#!/usr/bin/env python3
"""A62 — the SOUND of each letter (with fatha: أَ بَ تَ …) from Mehdi's recordings of the NAMES.

Mehdi recorded the 28 letter names (أَلِف بَاء تَاء … , assets/voice/ar/name/). The app used them
as the letter sounds: « Quel son fait Alif ? » answered « alif » instead of « a » (his test, 17/12).

Most names start with the sound itself (بَاء → « ba », دَال → « da », لَام → « la »): we keep the
start of the name up to the end of its first « a » vowel, shortened to a short vowel, with a soft
fade. Five names have no « a » (جِيم سِين شِين مِيم نُون): we keep their consonant and add the « a »
of a name said with a close consonant (« à valider » — Mehdi or his teacher can re-record these).

Usage: python3 scripts/derive-letter-sounds.py   (needs ffmpeg and numpy)
"""
import pathlib
import subprocess

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/voice/ar/name"
OUT = ROOT / "assets/voice/ar/sound"
SR = 22050
HOP = 0.01  # s

# Consonant part (start, end in seconds) of the names without an « a », and the donor of the vowel.
SPLICE = {
    "sin": (0.05, 0.185, "zay"),   # s + a of « zay » (same place in the mouth)
    "shin": (0.035, 0.235, "zay"),
    "jim": (0.21, 0.30, "ya"),     # j (without the hum before it) + a of « ya » (palatal, close to j)
    "mim": (0.0, 0.10, "ba"),      # m + a of « ba » (lips)
    "nun": (0.0, 0.10, "dal"),     # n + a of « dal » (tip of the tongue)
}
MAX_VOWEL = 0.24  # a short vowel (fatha), « à valider »
MIN_TOTAL = 0.24  # shorter cuts (« a » of alif, « ʿa » of ʿayn) are slowed down, pitch kept
FADE = 0.06


def load(name: str) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(SRC / f"{name}.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def lpc(s: np.ndarray, p: int = 14) -> np.ndarray:
    s = s * np.hamming(len(s))
    r = np.correlate(s, s, "full")[len(s) - 1 : len(s) + p]
    a = np.zeros(p + 1)
    a[0] = 1
    e = r[0] + 1e-12
    for i in range(1, p + 1):
        k = -(r[i] + np.dot(a[1:i], r[i - 1 : 0 : -1])) / e
        a[1:i] = a[1:i] + k * a[i - 1 : 0 : -1]
        a[i] = k
        e *= 1 - k * k
    return a


def a_frames(x: np.ndarray) -> list[bool]:
    """True for 10 ms frames that sound like « a » (open vowel: first formant 430–1100 Hz)."""
    fr, hop = int(0.03 * SR), int(HOP * SR)
    peak = np.max(np.abs(x)) + 1e-9
    out = []
    for i in range(0, len(x) - fr, hop):
        s = x[i : i + fr]
        if np.sqrt(np.mean(s**2)) < 0.04 * peak:
            out.append(False)
            continue
        s = np.append(s[0], s[1:] - 0.95 * s[:-1])
        roots = [r for r in np.roots(lpc(s)) if np.imag(r) > 0 and np.abs(r) > 0.85]
        fs = sorted(f for f in np.angle(roots) * SR / (2 * np.pi) if f > 250)
        out.append(bool(fs) and 430 < fs[0] < 1100)
    return out


def first_a_run(x: np.ndarray, min_len: int = 8) -> tuple[float, float]:
    f = a_frames(x)
    i = 0
    while i < len(f):
        if f[i]:
            j = i
            while j < len(f) and f[j]:
                j += 1
            if j - i >= min_len:
                return i * HOP, j * HOP
            i = j
        i += 1
    raise ValueError("no « a » vowel found")


def fade_out(x: np.ndarray) -> np.ndarray:
    n = min(len(x), int(FADE * SR))
    x = x.copy()
    x[-n:] *= np.linspace(1, 0, n) ** 1.5
    return x


def vowel_of(name: str) -> np.ndarray:
    x = load(name)
    a0, a1 = first_a_run(x)
    a0 += 0.03  # skip the consonant transition of the donor
    return x[int(a0 * SR) : int(min(a1, a0 + MAX_VOWEL) * SR)]


def derive(name: str) -> np.ndarray:
    x = load(name)
    if name in SPLICE:
        start, cut, donor = SPLICE[name]
        c = x[int(start * SR) : int(cut * SR)].copy()
        if name in ("sin", "shin"):
            # s and sh are voiceless: keep only the hiss (above 1.8 kHz).
            spec = np.fft.rfft(c)
            spec[np.fft.rfftfreq(len(c), 1 / SR) < 1800] = 0
            c = np.fft.irfft(spec, len(c)).astype(np.float32)
        fin = int(0.008 * SR)
        c[:fin] *= np.linspace(0, 1, fin)
        v = vowel_of(donor)
        v = v * (np.sqrt(np.mean(c[-int(0.03 * SR):] ** 2)) / (np.sqrt(np.mean(v[: int(0.03 * SR)] ** 2)) + 1e-9)) ** 0.5
        xf = int(0.012 * SR)
        ramp = np.linspace(0, 1, xf)
        joined = np.concatenate([c[:-xf], c[-xf:] * (1 - ramp) + v[:xf] * ramp, v[xf:]])
        return fade_out(joined)
    a0, a1 = first_a_run(x)
    end = min(a1, a0 + MAX_VOWEL, 0.45)  # never longer than a short syllable
    return fade_out(x[: int(end * SR)])


def save(name: str, y: np.ndarray) -> None:
    y = y / (np.max(np.abs(y)) + 1e-9) * 0.89
    tempo = len(y) / SR / MIN_TOTAL
    stretch = f"atempo={max(0.5, tempo):.3f}," if tempo < 1 else ""
    pad = np.zeros(int(0.02 * SR), dtype=np.float32)
    data = np.concatenate([pad, y.astype(np.float32), pad]).tobytes()
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
         "-af", f"{stretch}loudnorm=I=-16:TP=-1.5:LRA=7", "-ar", "44100", "-b:a", "96k", str(OUT / f"{name}.mp3")],
        input=data, check=True,
    )


if __name__ == "__main__":
    for p in sorted(SRC.glob("*.mp3")):
        y = derive(p.stem)
        save(p.stem, y)
        print(f"{p.stem:6s} {len(y) / SR * 1000:4.0f} ms")
