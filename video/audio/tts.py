"""Narration via ElevenLabs Eleven v4, directed with audio tags, with per-character timing.

  ELEVENLABS_API_KEY=... python tts.py OUTDIR [scene letters...]      SEED=n picks another take

Each scene is recorded as one performance, then cut into lines at the pauses between them.
Writes OUTDIR/<id>.wav and OUTDIR/words.json ({id: [[word, start, end], ...]}, tags removed)."""

import base64
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
VOICE = os.environ.get("VOICE", "JBFqnCBsd6RMkjVDRZzb")  # George
LINES = json.load(open(here + "/narration.json"))
SCENES = sorted({k[0] for k, _ in LINES})


def record(s):
    text = "\n\n".join(t for k, t in LINES if k[0] == s)
    body = dict(text=text, model_id="eleven_v4", language_code="en", seed=int(os.environ.get("SEED", "47")))
    body["voice_settings"] = dict(stability=float(os.environ.get("STABILITY", "0.5")), similarity_boost=0.8)
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192"
    head = {"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "content-type": "application/json"}
    try:
        d = json.load(urllib.request.urlopen(urllib.request.Request(url, json.dumps(body).encode(), head), timeout=180))
    except urllib.error.HTTPError as e:
        sys.exit(f"{s}: {e.code} {e.read()[:400]}")
    open(f"{out}/scene_{s}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
    json.dump(d["alignment"], open(f"{out}/scene_{s}.json", "w"))


def loudness(path):
    """Level of every 10 ms, in dB."""
    cmd = ["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"]
    a = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)
    a = a[: len(a) // 160 * 160].reshape(-1, 160)
    return 20 * np.log10(np.sqrt((a**2).mean(1)) + 1e-6)


def cut(s, words):
    db = loudness(f"{out}/scene_{s}.mp3")
    a = json.load(open(f"{out}/scene_{s}.json"))
    toks, cur, depth = [], None, 0
    for c, t0, t1 in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        depth += c == "["
        if depth or c.isspace():
            cur = None
            depth -= c == "]"
            continue
        if cur is None:
            cur = [c, t0, t1]
            toks.append(cur)
        else:
            cur[0] += c
            cur[2] = t1
    lines = [(k, strip(t).split()) for k, t in LINES if k[0] == s]
    i, spans = 0, []
    for k, ws in lines:
        w = toks[i : i + len(ws)]
        assert [x[0] for x in w] == ws, (k, w)
        spans.append(w)
        i += len(ws)
    # Reported word starts can be up to 0.4 s late, so find each line's real edges in the audio.
    edges = [0]
    for p, q in zip(spans, spans[1:]):
        a, b = int(p[-1][2] * 100) - 15, int(q[0][1] * 100) + 5
        level = np.convolve(db, np.ones(5) / 5, "same")[a:b]
        quiet = np.flatnonzero(level <= level.min() + 3)
        edges.append(a + int(quiet[len(quiet) // 2]))
    edges.append(len(db))
    for (k, _), w, a, b in zip(lines, spans, edges, edges[1:]):
        loud = np.flatnonzero(db[a:b] > -50) + a
        on, off = loud[0] / 100, (loud[-1] + 1) / 100
        w[0][1] = min(w[0][1], on)
        w[-1][2] = min(max(w[-1][2], w[-1][1] + 0.1), off)
        lo, hi = max(a / 100, on - 0.06), min(b / 100, off + 0.12)
        fade = f"atrim={lo}:{hi},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,areverse,afade=t=in:d=0.06,areverse"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{out}/scene_{s}.mp3", "-af", fade, f"{out}/{k}.wav"], check=True)
        words[k] = [[x[0], round(max(x[1] - lo, 0), 3), round(x[2] - lo, 3)] for x in w]


def strip(t):
    while "[" in t:
        t = t[: t.index("[")] + t[t.index("]") + 1 :]
    return t


todo = [s for s in SCENES if s in sys.argv[2:] or not os.path.exists(f"{out}/scene_{s}.json")]
with ThreadPoolExecutor(4) as x:
    list(x.map(record, todo))
W = {}
for s in SCENES:
    cut(s, W)
json.dump(W, open(out + "/words.json", "w"))
print({k: round(w[-1][2], 2) for k, w in W.items()}, "total", round(sum(w[-1][2] for w in W.values()), 1))
