# Cash Kali Render

 render repo for the Cash Kali Cartoon Studio engine — renders the films on
GitHub Actions (fast, full Linux + whisper) instead of a phone.

## How to render

1. Push your story: put `story.json` (and optionally `voice.mp3`) in
   `My Cartoons/<story-name>/`.
2. Actions → **render** → **Run workflow**, choose the story.
3. Download the artifact: the final film (`<story>.mp4`) plus the muted
   master from `engine/.cache/`.

If a `voice.mp3` (or .wav/.m4a) is present, the workflow times every word
with whisper.cpp and the captions sync to the voice. Without voice, timing
is estimated.

## Notes

- `engine/.npmrc` (cpu=wasm32) is for Android phones only; the workflow
  removes it before `npm ci`.
- Shard renders: run the workflow once per range is not needed yet — a
  40 s film renders in ~15-30 min on the standard runner.