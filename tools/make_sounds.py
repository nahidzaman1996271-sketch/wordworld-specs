"""Makes WordWorld's three soft sounds: right.wav, neutral.wav and next.wav.

Run from the project folder:  python tools/make_sounds.py
Needs only numpy. Every sound is plain sine tones with a gentle fade in and out.
"""
import wave
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parent.parent / "Assets" / "Sounds"
RATE = 44100


def tone(frequency, seconds, level, fade_in=0.03):
    """One sine tone that swells in and dies away to silence."""
    t = np.arange(int(RATE * seconds)) / RATE
    rise = 0.5 - 0.5 * np.cos(np.pi * np.minimum(t / fade_in, 1))
    fall = np.cos(np.pi / 2 * t / seconds) ** 2
    return level * rise * fall * np.sin(2 * np.pi * frequency * t)


def mix(*parts):
    """Adds tones together, each given as (start in seconds, samples)."""
    length = max(int(RATE * start) + len(samples) for start, samples in parts)
    out = np.zeros(length)
    for start, samples in parts:
        first = int(RATE * start)
        out[first:first + len(samples)] += samples
    return out


def save(name, samples):
    OUT.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT / name), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((samples * 32767).astype("<i2").tobytes())
    print(f"{name}: {len(samples) / RATE:.2f} s, peak {np.abs(samples).max():.2f}")


# Right: two rising notes, C5 and G5.
save("right.wav", mix((0, tone(523.25, 0.45, 0.13)), (0.13, tone(783.99, 0.6, 0.12))))
# Neutral: one low, round note, E4.
save("neutral.wav", tone(329.63, 0.5, 0.13, fade_in=0.05))
# Next word: the same note twice, the second softer, like a small bell far away. A5.
save("next.wav", mix((0, tone(880, 0.6, 0.14, fade_in=0.06)), (0.38, tone(880, 0.8, 0.07, fade_in=0.06))))
