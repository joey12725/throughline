"""retime.py VO_DIR   fit the film to a new narration recording.

cues.json is the clock the picture was choreographed on: scene bars, line starts and word times of
the reference reading. This lays the new reading on a 96 BPM grid and writes timeline.json with a
smooth map from new time to that clock, so every visual still lands on its word."""

import json
import math
import os
import re
import sys
import numpy as np
from scipy.interpolate import PchipInterpolator

root = os.path.dirname(os.path.abspath(__file__)) + "/.."
C = json.load(open(root + "/cues.json"))
W = json.load(open(sys.argv[1] + "/words.json"))
BAR = C["duration"] / C["bars"]
HARD = {"c1": "C", "i1": "I", "l1": "L", "m1": "M"}  # scenes whose downbeat is a visible hit


def norm(w):
    return re.sub(r"[^a-z]", "", w.lower())


# Lay the lines out section by section; each section's pauses stretch evenly to reach its downbeat.
vo, group = {}, []
end = 0.0
keys = list(W)
for n, k in enumerate(keys):
    prev = C["vo"][keys[n - 1]] + C["words"][keys[n - 1]][-1][2] if n else 0
    group.append((k, C["vo"][k] - prev))
    if k in HARD:
        lead = C["vo"][k] - C["scenes"][HARD[k]] * BAR
        talk = sum(W[q][-1][2] for q, _ in group[:-1])
        gaps = sum(g for _, g in group)
        target = max(1, round((end + talk + gaps - lead) / BAR)) * BAR + lead
        if (target - end - talk) / gaps < 0.8:
            target += BAR
        stretch = (target - end - talk) / gaps
        print(f"up to {k}: pauses x{stretch:.2f}")
        for q, g in group:
            vo[q] = round(end + g * stretch, 3)
            end = vo[q] + W[q][-1][2]
        group = []
bars = round(vo["m1"] / BAR) + C["bars"] - C["scenes"]["M"]

pts = [(0.0, 0.0)]
every = []
for k, ws in W.items():
    old = C["words"][k]
    assert [norm(x[0]) for x in ws] == [norm(x[0]) for x in old], k
    if k in HARD:
        s = C["scenes"][HARD[k]] * BAR
        if C["vo"][k] - s > 0.3 and s - pts[-1][1] > 0.3:  # otherwise the words around it pin it
            pts.append((vo[k] - C["vo"][k] + s, s))
    pair = [(vo[k] + a[1], C["vo"][k] + b[1]) for a, b in zip(ws, old)]
    every += pair
    for i, q in enumerate(pair):
        if i == len(pair) - 1 and q[0] - pts[-1][0] <= 0.9:  # a line's last word outranks the one before it
            pts.pop()
        if q[0] - pts[-1][0] > (0.25 if i == 0 else 0.9) and q[1] - pts[-1][1] > 0.2:
            pts.append(q)
pts.append((bars * BAR, C["duration"]))
P = np.array(pts)
f = PchipInterpolator(P[:, 0], P[:, 1])
grid = np.arange(0, bars * BAR + 0.05, 0.1)
warp = f(np.minimum(grid, bars * BAR))
SMOOTH = float(os.environ.get("SMOOTH", "0.35"))  # seconds; evens out the camera without losing the cues
drift = warp - grid
kernel = np.exp(-0.5 * (np.arange(-20, 21) * 0.1 / SMOOTH) ** 2)
drift = np.convolve(np.pad(drift, 20, mode="edge"), kernel / kernel.sum(), "valid")
warp = np.round(np.maximum.accumulate(np.clip(grid + drift, 0, C["duration"])), 4)
warp[0], warp[-1] = 0, C["duration"]
err = np.array([np.interp(a, grid, warp) - b for a, b in every])
inv = {s: float(np.interp(b * BAR, warp, grid)) / BAR for s, b in C["scenes"].items()}
out = dict(duration=bars * BAR, bars=bars, scenes={s: round(b) for s, b in inv.items()}, vo=vo, step=0.1, warp=warp.tolist())
json.dump(out, open(root + "/timeline.json", "w"), separators=(",", ":"))
speed = np.diff(warp) / 0.1
print(f"{bars} bars, {bars * BAR}s; picture speed {speed.min():.2f}-{speed.max():.2f}, median {np.median(speed):.2f}")
print(f"word-to-visual error: median {np.median(abs(err)):.3f}s, 95% under {np.percentile(abs(err), 95):.3f}s, worst {abs(err).max():.3f}s")
print("scene bars", {s: round(b, 2) for s, b in inv.items()})
