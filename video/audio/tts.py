"""Narration via ElevenLabs, with per-character timing.  ELEVENLABS_API_KEY=... python tts.py OUTDIR [ids...]
Writes OUTDIR/<id>.mp3 and OUTDIR/words.json ({id: [[word, start, end], ...]}). Existing clips are kept unless named."""

import base64
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

here = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
VOICE = os.environ.get("VOICE", "JBFqnCBsd6RMkjVDRZzb")  # George
SET = dict(stability=0.45, similarity_boost=0.8, style=0.12, use_speaker_boost=True, speed=float(os.environ.get("SPEED", "1.12")))
L = json.load(open(here + "/narration.json"))


def one(i):
    k, t = L[i]
    if os.path.exists(f"{out}/{k}.json") and k not in sys.argv[2:]:
        return
    b = dict(text=t, model_id="eleven_multilingual_v2", voice_settings=SET, seed=47)
    if i:
        b["previous_text"] = L[i - 1][1]
    if i + 1 < len(L):
        b["next_text"] = L[i + 1][1]
    r = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
        json.dumps(b).encode(),
        {"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "content-type": "application/json"},
    )
    try:
        d = json.load(urllib.request.urlopen(r, timeout=90))
    except urllib.error.HTTPError as e:
        print(k, e.code, e.read()[:300])
        return
    open(f"{out}/{k}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
    json.dump(d["alignment"], open(f"{out}/{k}.json", "w"))


with ThreadPoolExecutor(3) as x:
    list(x.map(one, range(len(L))))
W = {}
for k, _ in L:
    a = json.load(open(f"{out}/{k}.json"))
    w = []
    cur = None
    for c, s, e in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        if c.isspace():
            cur = None
            continue
        if cur is None:
            cur = [c, s, e]
            w.append(cur)
        else:
            cur[0] += c
            cur[2] = e
    W[k] = w
json.dump(W, open(out + "/words.json", "w"))
print({k: round(w[-1][2], 2) for k, w in W.items()}, "total", round(sum(w[-1][2] for w in W.values()), 1))
