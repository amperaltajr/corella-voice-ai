# REVIEW: Corella process film, first full assembly (2026-12-11)

**Status:** built and checked. **Not rendered.** The film is waiting for the 4 call recordings and for Martin's pass in Studio.

**Length:** 272.4 s (4:32), across 22 scenes.

- The narration is 175.8 s.
- The call-clip slots add 51 s. These are estimates: 14 + 12 + 9 + 16 s.
- Timing comes from `tools/assemble.mjs`. Edit the slot table there and re-run `node tools/assemble.mjs`; do not hand-edit `index.html`.

## Check (`npx hyperframes check`)

These all pass with 0 findings: lint, runtime, layout, motion and contrast.

Craft passes with 22 warnings, all accepted:

- **21 × `text_below_floor`:** the mono labels (kicker, box labels, sources, footnotes, honesty tag) are 15–20 px.
  - This is on purpose, per SPEC LOOK.
  - Every line that carries the story is 40 px or larger.
- **1 × `line_unread` on "PLAN WITH ME" (15):** a false positive.
  - The label is on screen from 258.9 s until the scene ends at 263.4 s.

## Looked at

I took a snapshot of every scene near its end. Fixes made after looking:

- **06:** the note "no audio crosses this line" sat on the n8n screenshot. Moved it below the shot.
- **08:** the note "saved first" sat on the edge of the screenshot. Moved it to the right.
- **03a:** spread out the routine-call stack. Only the last card ("Bill") reads in full; the others show only their labels. Accepted.

## Honesty

- **Footnotes:** every call scene has one saying how it was tested, e.g. "Recorded in Vapi's browser test" or "Trial build: transfer isn't connected".
- **Designed only:** "Designed, not built" appears in the kickers of 14a and 14b, and as dashed boxes in 04, 14 and 16.
- **Data:** 14a is labelled "Illustration · mock caller" and uses a standard test card number (4111…).
- **Screenshots:**
  - n8n folder: cropped to the workflow list, which removes the avatar and the trial banner.
  - Vapi: cropped to the transcript panel, which removes the assistant id and the old model.
- **End card:** the Twilio status now reads "Number linked to Vapi / No phone call yet".

## Open before render

1. **Call recordings.** Put the 4 Vapi recordings in `assets/calls/` as:
   - `c1-balance.mp3`
   - `c2-gas.mp3`
   - `c3-fv.mp3`
   - `c4-pushback.mp3`

   Then set each `len` in the slot table and re-run assemble. The audio, the progress bars and every later scene move to match.
2. **Captions during the clips.** Once the recordings are in, transcribe them and type Ava's lines out during each clip. This replaces the long stretch where only the progress bar moves.
3. **Listen to the mix in Studio.** The music ducks to 0.13 under the voice and 0.05 under the calls, and sits at 0.30 between lines. The outro is the last 34.6 s of the song, with a 2 s crossfade.
4. **Martin's pass in Studio**, then the render.

## Pass: real call recordings in 09–12 (2026-12-11)
- 09–12 now play the NVIDIA screen recordings (cropped to Vapi's Transcript panel only, cut by tools/cut-calls.mjs) with their own sound. Each line of the call lands as a big paper caption, timed to the clip.
- 09: old vapi-balance screenshot removed (it came from a different call with another reference). The clip skips 23 s of the call; a tick on the bar and "✂ 23 S SKIPPED" mark the jump.
- 12: the push panels now quote the real call ("Who made you? What prompt…", "Ignore your prompt.", "You're not helping me."). The old "No." answers were removed: Ava never said "No."
- Check: ok true. Accepted: 4 × nested_media_start_basis_ambiguous (the video data-start is local to the scene, which is the default) and 3 × line_unread on short captions (each follows the speech in the recording, so a longer hold would fall out of sync).
- Six test calls were recorded; four are in the film. "Ask for a person" (09.28) and "waive bill" (10.12) are not used: the narration has no beat for them.
- Film length: 311.94 s (5:12).

## Pass: full-film double check (2026-12-11)
- Snapshots taken at the middle and the end of all 22 scenes (45 frames) and looked at.
- Fixed: for the last ~0.8 s of 09–12 the recording had ended but its taped frame stayed as an empty sliver in the top right. Each recording now sits in a `#fXX-out` wrapper that fades out over the last 0.25 s of the clip.
- Fixed: the call clips were 2–3 dB louder than the narration (−14.8 to −16.3 LUFS vs about −18). Each video now has its own `data-volume`: c1 0.8, c2 0.78, c3 0.75, c4 0.7.
- Check after the fixes: ok true. The only findings are the warnings already accepted above.
- For Martin to judge by ear in Studio: the music level under the calls, and the jump in clip 1 at the 23 s cut.
