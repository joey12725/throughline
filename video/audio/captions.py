"""captions.py VO_DIR OUT.srt   captions from the narration's word timings"""

import json
import os
import sys

here = os.path.dirname(os.path.abspath(__file__))
V = json.load(open(here + "/../timeline.json"))["vo"]
W = json.load(open(sys.argv[1] + "/words.json"))
o = []
n = 0
def f(t):
    return "%02d:%02d:%02d,%03d" % (t // 3600, t // 60 % 60, t % 60, round(t % 1 * 1000) % 1000)
KEEP = {"AI", "MCP", "TV", "A", "I"}
for k, ws in W.items():
    ws = [[x[0] if x[0].strip(".,?!") in KEEP else x[0].lower() if x[0].isupper() else x[0], *x[1:]] for x in ws]
    cur = []
    for i, w in enumerate(ws):
        cur.append(w)
        L = len(" ".join(x[0] for x in cur))
        if i == len(ws) - 1 or (w[0][-1] in ".?!:" and L > 18) or (w[0][-1] == "," and L > 44) or L > 62:
            n += 1
            o.append(
                f"{n}\n{f(V[k] + cur[0][1])} --> {f(V[k] + min(cur[-1][2] + 0.15, ws[i + 1][1] if i + 1 < len(ws) else 1e9))}\n{' '.join(x[0] for x in cur).replace('G-Brain', 'GBrain').replace('...', '…')}\n"
            )
            cur = []
open(sys.argv[2], "w").write("\n".join(o))
