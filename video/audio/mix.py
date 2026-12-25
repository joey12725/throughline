"""mix.py VO_DIR SCORE.wav OUT.wav [--music SONG]   voice + effects + music, ducked under the voice.
With --music the given track replaces the score (looped with a crossfade if it is shorter than the film)."""

import json
import os
import sys
import subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

here = os.path.dirname(os.path.abspath(__file__))
SR = 44100
TL = json.load(open(here + "/../timeline.json"))
N = int(TL["duration"] * SR)
R = np.random.default_rng(5)


def load(p):
    return (
        np.frombuffer(
            subprocess.run(
                ["ffmpeg", "-loglevel", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True
            ).stdout,
            np.float32,
        )
        .reshape(-1, 2)
        .astype(float)
    )


def filt(x, c, k="low"):
    return sosfilt(butter(2, np.array(c) / (SR / 2), k, output="sos"), x, axis=0)


def rms(x):
    return np.sqrt((x[np.abs(x).max(1) > 0.01] ** 2).mean())
vo = np.zeros((N, 2))
for k, t in TL["vo"].items():
    x = load(f"{sys.argv[1]}/{k}.wav")
    i = int(t * SR)
    e = min(len(x), N - i)
    vo[i : i + e] += x[:e]
vo = filt(vo, 75, "high")
vo *= 0.115 / rms(vo)
if "--music" in sys.argv:
    s = load(sys.argv[sys.argv.index("--music") + 1])
    x = 4 * SR
    while len(s) < N:
        r = np.linspace(0, np.pi / 2, x)[:, None]
        s = np.concatenate([s[:-x], s[-x:] * np.cos(r) + s[:x] * np.sin(r), s[x:]])
    mu = s[:N].copy()
    mu[-3 * SR :] *= np.linspace(1, 0, 3 * SR)[:, None]
else:
    mu = load(sys.argv[2])[:N]
mu *= 0.125 / rms(mu)
a = np.abs(vo).max(1)
B = 441
g = (a[: len(a) // B * B].reshape(-1, B).max(1) > 0.02).astype(float)
e = np.zeros(len(g))
y = 0
g = np.maximum.reduce([np.roll(g, -i) for i in range(0, 12)])  # look ahead 120 ms
for i, v in enumerate(g):
    y += (v - y) * (0.18 if v > y else 0.018)
    e[i] = y
duck = np.interp(np.arange(N), np.arange(len(e)) * B, e)
gain = 10 ** ((-14 * duck) / 20)
lowmid = filt(mu, [350, 3800], "band")
mu = (mu - lowmid * 0.35 * duck[:, None]) * gain[:, None]  # also carve room in the speech band
fx = np.zeros((N, 2))


CUES = json.load(open(here + "/../cues.json"))  # effects are placed on the picture's clock
GRID = np.arange(len(TL["warp"])) * TL["step"]


def put(t, x, g, p=0, peak=0.0):
    i = max(0, int((np.interp(t + peak, TL["warp"], GRID) - peak) * SR))
    n = min(len(x), N - i)
    fx[i : i + n] += np.stack([x * (1 - p * 0.6), x * (1 + p * 0.6)], 1)[:n] * g


def tick():
    n = int(0.03 * SR)
    x = np.arange(n) / SR
    return filt(R.uniform(-1, 1, n), [1800, 6500], "band") * np.exp(-x * 220)


def whoosh(d, hi=2600):
    n = int(d * SR)
    x = np.linspace(0, 1, n)
    return filt(filt(R.uniform(-1, 1, n), hi), 160, "high") * np.sin(np.pi * x**0.8) ** 2.5


def ping(m, d=0.5):
    n = int(d * SR)
    x = np.arange(n) / SR
    f = 440 * 2 ** ((m - 69) / 12)
    return (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(4 * np.pi * f * x)) * np.exp(-x * 9) * np.minimum(1, x * 300)


v = CUES["vo"]


def typ(t, d, n):
    for i in range(n):
        put(t + d * i / n + R.uniform(0, 0.02), tick(), 0.35 * R.uniform(0.6, 1), R.uniform(-0.3, 0.3))


for t, d, n in [
    (0.55, 1.2, 20),
    (4.5, 1.3, 16),
    (v["e1"] + 1.3, 1.1, 12),
    (v["g2"] + 0.8, 1.8, 34),
    (v["h2"] + 1.33, 0.95, 16),
    (v["i2"] + 2.1, 1.6, 22),
    (v["l2"] + 1.6, 0.9, 12),
]:
    typ(t, d, n)
for t, d, g in [
    (9, 1.6, 0.16),
    (29.7, 3.0, 0.34),
    (36, 1.4, 0.12),
    (41, 1.3, 0.12),
    (43.8, 1.6, 0.14),
    (56, 1.5, 0.13),
    (62.9, 1.7, 0.14),
    (69.6, 1.6, 0.14),
    (82.3, 1.6, 0.14),
    (95, 1.7, 0.18),
    (109.8, 2, 0.2),
    (120, 1.1, 0.12),
    (128.3, 1.1, 0.12),
    (132.3, 1.7, 0.15),
    (143.1, 1.7, 0.15),
    (158.2, 1.6, 0.15),
    (174, 2.0, 0.2),
]:
    put(t, whoosh(d), g, peak=0.42 * d)
for t, m in [
    (1.9 + 0.84, 74),
    (1.9 + 1.26, 78),
    (v["d1"] + 1.9, 69),
    (v["d1"] + 4.5, 73),
    (v["e2"] + 1.75, 69),
    (v["e3"] + 3.55, 73),
    (v["e3"] + 4.95, 78),
    (v["f1"] + 6.5, 74),
    (v["f2"] + 2.45, 78),
    (v["h1"] + 2.16, 66),
    (v["h1"] + 2.87, 69),
    (v["h1"] + 4.02, 73),
    (v["h1"] + 5.6, 78),
    (v["h1"] + 5.65, 85),
    (v["h2"] + 5.1, 78),
    (v["i2"] + 4.75, 78),
    (v["i3"] + 5.3, 69),
    (v["i3"] + 5.46, 73),
    (v["i3"] + 5.62, 76),
    (v["i3"] + 5.78, 78),
    (v["g2"] + 4.9, 74),
    (v["l2"] + 4.0, 69),
    (v["l2"] + 4.85, 73),
    (v["l2"] + 5.35, 76),
    (v["l2"] + 6.4, 81),
]:
    put(t, ping(m), 0.055)
for t in (6.35, v["i3"] + 6.5, v["j1"] + 6.85):
    put(t, ping(45, 0.4) + 0.6 * ping(46, 0.4), 0.12)
if "--music" in sys.argv:
    fx *= 0.8
out = vo + mu + fx
out = np.tanh(out * 1.05)
sf.write(sys.argv[3] + ".raw.wav", out, SR)
subprocess.run(
    [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-i",
        sys.argv[3] + ".raw.wav",
        "-af",
        "loudnorm=I=-14:TP=-1.2:LRA=9,aresample=48000",
        sys.argv[3],
    ],
    check=True,
)
os.remove(sys.argv[3] + ".raw.wav")
p = np.abs(vo).max(1) > 0.02
print("voice-over-music while speaking: %.1f dB" % (20 * np.log10(rms(vo[p]) / np.sqrt((mu[p] ** 2).mean()))))
