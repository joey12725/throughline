# Explainer video

Source for the three-minute product film: one continuous camera move along a gold thread, rendered frame by frame in Chromium (three.js + HTML panels).

| File | What it is |
|---|---|
| `audio/narration.json` | The script, one entry per line |
| `timeline.json` | Bar grid (96 BPM) and the start time of every narration line |
| `world.js` | The loom, the thread, the camera path, 3D HTML panels |
| `film.js` | The scenes, cued to the narration |
| `audio/` | `tts.py` (ElevenLabs), `score.py` (original score), `mix.py`, `captions.py` |

Needs Node, Playwright with Chromium, ffmpeg, and Python with `numpy scipy soundfile`.

```sh
npm install
ELEVENLABS_API_KEY=... python audio/tts.py out/vo
python audio/score.py out/score.wav
python audio/mix.py out/vo out/score.wav out/mix.wav     # add --music song.mp3 to use another track
python audio/captions.py out/vo out/captions.srt
node render.mjs out/silent.mp4 60 4
ffmpeg -i out/silent.mp4 -i out/mix.wav -i out/captions.srt -map 0:v -map 1:a -map 2 \
  -c:v copy -c:a aac -b:a 256k -c:s mov_text -movflags +faststart out/throughline-explainer.mp4
```

Preview in a browser: serve this folder and open `index.html?play` (`?play=60` starts at 60 s).
Check single frames: `node render.mjs --stills out/check 12 47.5 110`.

All people, messages and numbers on screen are invented. Fonts: Newsreader, Geist, JetBrains Mono (SIL OFL 1.1).
