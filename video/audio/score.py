"""Original score, synthesised from scratch on the film's bar grid (96 BPM). usage: score.py OUT.wav
Palette: tape-worn synths, syncopated beat, tremolo guitar, swelling strings."""

import json
import os
import sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, lfilter

SR = 44100
here = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(here + "/../timeline.json"))
BAR = TL["duration"] / TL["bars"]
ST = BAR / 16
N = int(TL["duration"] * SR)
R = np.random.default_rng(47)
sc = TL["scenes"]
def f(m):
    return 440 * 2 ** ((m - 69) / 12)


def filt(x, c, k="low", o=2):
    return sosfilt(butter(o, np.array(c) / (SR / 2), k, output="sos"), x, axis=0)


bus = {k: np.zeros((N + SR * 6, 2)) for k in ("pad", "str", "keys", "bass", "gtr", "arp", "drum", "fx")}


def put(b, t, x, g=1, pan=0):
    i = int(t * SR)
    x = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * 1.414 if x.ndim == 1 else x
    e = min(len(x), len(bus[b]) - i)
    bus[b][i : i + e] += x[:e] * g


def env(n, a, r):
    e = np.ones(n)
    a = int(a * SR)
    r = min(int(r * SR), n)
    e[:a] = np.linspace(0, 1, a) ** 1.5
    e[-r:] *= np.linspace(1, 0, r) ** 1.6
    return e


def saw(fr, n, ph=0):
    t = np.arange(n) / SR
    x = np.zeros(n)
    for h in range(1, min(26, int(7000 / fr)) + 1):
        x += np.sin(2 * np.pi * fr * h * t + ph * h) / h
    return x * 0.6


# harmony: D major, wistful. 4-bar loops.
CH = {
    "v": [[50, 57, 61, 66], [49, 56, 59, 64], [47, 54, 57, 62], [54, 57, 61, 64]],
    "ln": [[43, 57, 59, 66], [45, 57, 61, 64], [54, 57, 61, 69], [50, 57, 62, 66]],
}
ROOT = {"v": [38, 37, 35, 42 - 12], "ln": [31, 33, 30, 38]}
def lift(b):
    return sc["C"] <= b < sc["D"] + 1 or sc["I"] <= b < sc["J"] or b >= sc["L"]


def chord(b):
    k = "ln" if lift(b) else "v"
    return CH[k][b % 4], ROOT[k][b % 4]


drums = {}
for b in range(TL["bars"]):
    lvl = 0
    if sc["B"] <= b < sc["C"] - 1:
        lvl = 1
    if sc["C"] <= b < sc["F"]:
        lvl = 3
    if sc["F"] <= b < sc["G"]:
        lvl = 2
    if sc["G"] <= b < sc["H"]:
        lvl = 3
    if sc["H"] <= b < sc["I"] - 1:
        lvl = 0
    if sc["I"] <= b < sc["J"]:
        lvl = 3
    if sc["J"] <= b < sc["K"]:
        lvl = 1
    if sc["K"] <= b < sc["L"] - 2:
        lvl = 2
    if sc["L"] <= b < sc["M"]:
        lvl = 4
    drums[b] = lvl
# --- voices
for b in range(TL["bars"]):
    c, r = chord(b)
    t = b * BAR
    n = int((BAR + 0.5) * SR)
    last = b >= sc["M"]
    if last and b > sc["M"]:
        continue
    if last:
        n = int(7.4 * SR)
        c = [50, 57, 62, 66]
        r = 38
    g = 0.5 if b < 4 else 0.8
    for i, m in enumerate(c):  # warm detuned pad
        for d, p in ((-0.06, -0.7), (0.05, 0.7)):
            put("pad", t, saw(f(m + d), n, R.random() * 6) * env(n, 0.35, 0.6), 0.05 * g, p)
    if lift(b) or b in (sc["H"], sc["H"] + 1, sc["H"] + 2, sc["H"] + 3, sc["H"] + 4, sc["H"] + 5):  # strings swell
        for m in (c[2] + 12, c[3] + 12, c[1] + 12):
            for d, p in ((-0.09, -0.8), (0.0, 0), (0.08, 0.8)):
                x = np.arange(n) / SR
                vib = np.cumsum(2 * np.pi * f(m + d) * (1 + 0.004 * np.sin(2 * np.pi * 5.3 * x + m) * np.minimum(1, x)) / SR)
                s = sum(np.sin(vib * h) / h**1.15 for h in range(1, 12))
                put("str", t, s * env(n, 0.9 if not last else 0.2, 0.7 if not last else 4), 0.026, p)
    if b >= 2 and not last:  # electric-piano stabs, syncopated
        hits = [(0, 6), (7, 3), (10, 5)] if drums[b] >= 2 else [(0, 12)]
        for s, ln in hits:
            for m in c[1:] + [c[0] + 12]:
                k = int((ln * ST + 0.5) * SR)
                x = np.arange(k) / SR
                fr = f(m + 12 if m < 57 else m)
                y = (
                    np.sin(
                        2 * np.pi * fr * x
                        + 1.3 * np.exp(-x * 7) * np.sin(2 * np.pi * fr * x)
                        + 0.25 * np.exp(-x * 22) * np.sin(2 * np.pi * fr * 14 * x)
                    )
                    * np.exp(-x * 2.3)
                    * env(k, 0.004, 0.2)
                )
                put("keys", t + s * ST + R.random() * 0.008, y, 0.05, R.uniform(-0.4, 0.4))
    if drums[b] >= 1 or b in range(sc["B"], sc["C"] - 1):  # bass
        pat = [(0, 3, 0), (3, 2, 0), (6, 1.6, 12), (8, 2, 0), (11, 2.4, 7), (14, 1.6, 0)] if drums[b] >= 2 else [(0, 6, 0), (8, 5, 0)]
        for s, ln, o in pat:
            k = int((ln * ST + 0.05) * SR)
            x = np.arange(k) / SR
            fr = f(r + o if o != 7 else r + 7)
            y = np.sin(2 * np.pi * fr * x) + 0.35 * np.sin(4 * np.pi * fr * x) + 0.15 * np.sin(6 * np.pi * fr * x)
            put("bass", t + s * ST, np.tanh(y * 1.3) * env(k, 0.006, 0.07) * np.exp(-x * 0.9), 0.23)
    if drums[b] >= 3 or b in range(sc["F"], sc["G"]):  # soft arpeggio
        a = [c[1] + 12, c[2] + 12, c[3] + 12, c[2] + 12, c[1] + 24, c[3] + 12, c[2] + 12, c[3] + 12]
        for s in range(16):
            if s % 16 in (3, 9):
                continue
            k = int(0.32 * SR)
            x = np.arange(k) / SR
            m = a[s % 8]
            y = (np.sin(2 * np.pi * f(m) * x) + 0.3 * np.sin(4 * np.pi * f(m) * x + 0.5)) * np.exp(-x * 13) * env(k, 0.003, 0.05)
            put("arp", t + s * ST, y, 0.045 * (1 if s % 4 == 0 else 0.65), 0.6 * np.sin(s * 1.3))


# tremolo guitar (Karplus-Strong) - the melody
def pluck(m, d):
    fr = f(m)
    p = int(SR / fr)
    n = int(d * SR)
    e = np.zeros(n)
    e[:p] = filt(R.uniform(-1, 1, p * 3), 3200)[-p:]
    a = np.zeros(p + 2)
    a[0] = 1
    a[p] = -0.4985
    a[p + 1] = -0.4985
    y = lfilter([1], a, e)
    x = np.arange(n) / SR
    return y * (1 - 0.5 * (0.5 + 0.5 * np.sin(2 * np.pi * 6.4 * x))) * env(n, 0.002, 0.15)


riff = [(0, 69, 6), (6, 66, 4), (10, 64, 6), (16, 66, 10), (28, 64, 4), (32, 62, 6), (38, 64, 4), (42, 66, 6), (48, 61, 12)]
riff2 = [(0, 71, 4), (4, 69, 4), (8, 66, 8), (16, 69, 6), (22, 73, 10), (32, 73, 4), (36, 71, 4), (40, 69, 8), (48, 66, 6), (54, 69, 10)]


def play(b0, rf, g, o=0):
    for s, m, ln in rf:
        put("gtr", b0 * BAR + s * ST, pluck(m + o, ln * ST + 1.0), g, -0.28)


play(0, [(4, 69, 8), (20, 66, 8), (38, 64, 8)], 0.26)
for b in (sc["B"] + 1, sc["B"] + 5):
    play(b, [(0, 66, 10), (24, 64, 8), (40, 61, 10)], 0.2)
play(sc["C"], riff2, 0.34)
play(sc["D"], riff, 0.2)
play(sc["E"] + 1, riff, 0.2)
play(sc["F"] - 2, riff[:4], 0.18)
play(sc["G"], riff, 0.22)
play(sc["H"], riff2, 0.34)
play(sc["H"] + 4, riff2[:4], 0.3)
play(sc["I"], riff2, 0.26)
play(sc["I"] + 4, riff2, 0.26)
play(sc["K"], riff[:6], 0.18)
play(sc["L"], riff2, 0.36)
play(sc["L"] + 4, riff2[:6], 0.34)
play(sc["M"], [(0, 69, 8), (6, 73, 8), (12, 74, 30)], 0.34)


# drums
def kick():
    x = np.arange(int(0.34 * SR)) / SR
    return np.sin(2 * np.pi * (48 * x + 34 * (1 - np.exp(-x * 26)) / 26 * 3.4)) * np.exp(-x * 11) + 0.25 * np.exp(-x * 260) * R.uniform(
        -1, 1, len(x)
    )


def snare():
    x = np.arange(int(0.26 * SR)) / SR
    nz = filt(R.uniform(-1, 1, len(x)), [900, 7500], "band")
    return nz * np.exp(-x * 19) * 1.0 + 0.5 * np.sin(2 * np.pi * 186 * x) * np.exp(-x * 27)


def hat(o=0):
    x = np.arange(int((0.05, 0.2)[o] * SR)) / SR
    return filt(R.uniform(-1, 1, len(x)), 7000, "high") * np.exp(-x * (75, 17)[o])


def clap():
    x = np.arange(int(0.2 * SR)) / SR
    e = sum(np.where(x > d, np.exp(-(x - d) * 70), 0) for d in (0, 0.011, 0.022)) + np.where(x > 0.03, np.exp(-(x - 0.03) * 20), 0) * 0.6
    return filt(R.uniform(-1, 1, len(x)), [1100, 5200], "band") * e


kicks = []
sw = 0.18 * ST
for b, ln in drums.items():
    t = b * BAR
    if not ln:
        continue
    K = [0, 8] if ln == 1 else [0, 3, 7, 10]
    if ln >= 3 and b % 2:
        K = [0, 3, 6, 10, 13]
    fill = drums.get(b + 1, 0) != ln
    for s in K:
        put("drum", t + s * ST, kick(), 0.62 if ln > 1 else 0.42)
        kicks.append(t + s * ST)
    if ln >= 2:
        for s in (4, 12):
            put("drum", t + s * ST + 0.004, snare(), 0.36)
            (ln >= 3) and put("drum", t + s * ST, clap(), 0.22, 0.15)
        put("drum", t + 15 * ST + sw, snare(), 0.09)
    for s in range(0, 16, 1 if ln >= 3 else 2):
        put(
            "drum",
            t + s * ST + (sw if s % 2 else 0),
            hat(int(ln >= 3 and s == 6)),
            (0.13 if s % 4 == 2 else 0.07) * R.uniform(0.8, 1.1) * (1 if ln > 1 else 0.7),
            0.25,
        )
    if fill and ln >= 2:
        for i, s in enumerate((12, 13, 14, 15)):
            put("drum", t + s * ST, snare(), 0.12 + 0.06 * i, -0.2 + 0.15 * i)


# transitions
def riser(t, d, g):
    n = int(d * SR)
    x = np.linspace(0, 1, n)
    y = np.zeros(n)
    w = R.uniform(-1, 1, n)
    for i in range(8):
        a, b = n * i // 8, n * (i + 1) // 8
        y[a:b] = filt(w, [250 * 2 ** (i * 0.55), 700 * 2 ** (i * 0.55)], "band")[a:b]
    put("fx", t, y * x**2.2, g)


def boom(t, g):
    x = np.arange(int(2.6 * SR)) / SR
    put("fx", t, np.sin(2 * np.pi * (36 * x + 26 * (1 - np.exp(-x * 9)) / 9 * 2)) * np.exp(-x * 1.9), g)
    put("fx", t, filt(R.uniform(-1, 1, len(x)), 5200, "low") * np.exp(-x * 2.3), g * 0.22)


riser(sc["C"] * BAR - 3, 3, 0.75)
boom(sc["C"] * BAR, 0.75)
riser(sc["I"] * BAR - 1.6, 1.6, 0.4)
boom(sc["I"] * BAR, 0.35)
riser(sc["L"] * BAR - 2, 2, 0.55)
boom(sc["L"] * BAR, 0.5)
boom(sc["M"] * BAR, 0.7)
# --- bus processing
t = np.arange(N + SR * 6) / SR
duck = np.ones(len(t))
for k in kicks:
    i = int(k * SR)
    n = int(0.24 * SR)
    duck[i : i + n] = np.minimum(duck[i : i + n], 1 - 0.42 * (1 - np.linspace(0, 1, n) ** 0.7))
def sec(a, b, lo, hi):
    return np.interp(t, [a * BAR, b * BAR], [lo, hi])
cut = np.interp(t, [0, 10, sc["C"] * BAR - 2.5, sc["C"] * BAR, sc["J"] * BAR - 0.5, sc["J"] * BAR + 0.5, sc["L"] * BAR - 0.5, sc["L"] * BAR], [700, 1100, 2600, 4200, 4200, 1500, 2400, 4600])


def sweep(x):  # block-wise moving low-pass
    y = np.zeros_like(x)
    z = None
    B = 2048
    for i in range(0, len(x), B):
        s = butter(2, cut[i] / (SR / 2), output="sos")
        z = np.zeros((1, 2, 2)) if z is None else z
        y[i : i + B], z = sosfilt(s, x[i : i + B], axis=0, zi=z)
    return y


B = bus
B["pad"] = sweep(B["pad"]) * duck[:, None]
B["str"] = filt(filt(B["str"], 5200), 220, "high") * (1 - 0.5 * (1 - duck))[:, None]
B["bass"] = filt(B["bass"], 900) * (1 - 0.7 * (1 - duck))[:, None]
B["arp"] = filt(B["arp"], 4200)
B["gtr"] = filt(filt(np.tanh(B["gtr"] * 1.6), 3800), 170, "high")
B["keys"] = filt(B["keys"], 3600)
ir = R.normal(size=(int(2.6 * SR), 2)) * np.exp(-np.arange(int(2.6 * SR)) / SR * 2.4)[:, None]
ir = filt(filt(ir, 4200), 260, "high")
ir /= np.sqrt((ir**2).sum(0))
send = (
    B["pad"] * 0.25
    + B["str"] * 0.5
    + B["keys"] * 0.35
    + B["gtr"] * 0.6
    + B["arp"] * 0.6
    + B["fx"] * 0.35
    + filt(B["drum"], 1200, "high") * 0.10
)
d = int(3 * ST * SR)
dl = np.zeros_like(send)
src = B["gtr"] * 0.35 + B["arp"] * 0.4
for i in range(1, 5):
    dl[d * i :] += np.roll(src, i % 2, axis=1)[: -d * i] * 0.5**i
wet = np.stack([fftconvolve(send[:, c] + dl[:, c] * 0.5, ir[:, c])[: len(send)] for c in (0, 1)], 1)
W = dict(pad=1.05, str=1.3, keys=1.35, bass=0.6, gtr=1.5, arp=1.35, drum=0.68, fx=0.7)
m = sum(B[k] * W[k] for k in B) + dl + wet * 0.6
wow = np.arange(len(m)) + SR * 0.0011 * np.sin(2 * np.pi * 0.55 * t) + SR * 0.00006 * np.sin(2 * np.pi * 6.1 * t)
m = np.stack([np.interp(wow, np.arange(len(m)), m[:, c]) for c in (0, 1)], 1)
m += filt(m, 2500, "high") * 0.6
m = np.tanh(m * 1.25) / 1.1
m += filt(R.normal(size=m.shape), [400, 6000], "band") * 0.0009
m = filt(m, 28, "high")[:N]
m *= np.interp(t[:N], [0, 1.2, TL["duration"] - 2.2, TL["duration"] - 0.1], [0, 1, 1, 0])[:, None]
sf.write(sys.argv[1], m / np.abs(m).max() * 0.89, SR)
