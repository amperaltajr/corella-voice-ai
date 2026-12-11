# SPEC — Corella Energy voice AI, process film

GOAL:    A recruiter or ops lead ends the film believing Martin built the hard calls first
         (danger, caller at risk, pushback) and is honest about what is built, tested and only designed.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps.
TIME:    voice 175.8 s + leads/tails + 2 silent frames (13b call clips, 16 end card) ≈ 235–250 s.
         Each scene slot = 0.5 s lead + measured voice (narration/frames/segments.json) + 0.7–1.3 s tail.
         Music: Suno "The Path Forward", 4:59, cut 0:00–3:35 + crossfade to outro 4:25–4:59.

LOOK (medium: a dark desk with cut paper, tape, a highlighter and a red pen — from mockups 11 and 16)
  ground   #16161A flat, fractal-noise grain 18% overlay (boils at 12 fps), vignette to #000 at 63% alpha
  paper    #F2EFE6 strips and cards, 26–34 px padding, rotated −2.5°…+1.5°, shadow 0 20px 40px #0009
  ink      #16161A on paper, #F2EFE6 on the desk
  accent   highlighter #FFD400 — ONE phrase per frame, swept left→right; kicker text on the desk may use it
  pen      #FF5A4E — strikes, dashed arrows (10/9 dash), handwritten notes (Instrument Serif italic 40 px)
  type     display Newsreader 400, 78–92 px, −0.02em; body Space Grotesk 400 30 px;
           labels JetBrains Mono 18–20 px, +0.14–0.18em (kicker, sources, status stamps only)
  honesty  tag "NAME CHANGED · MOCK DATA" bottom-right on every frame; dashed = designed, not built

OBJECTS  paper strip (a cut line of text), taped screenshot (cream border 14 px, tape 150×38 at 67%),
         status stamp (mono caps in a 2 px box), call card (caller label + red URGENT tag), tool box (16-the-stack).

MOTION (the medium moves: paper is laid down, ink is drawn, the highlighter sweeps)
  lay down  y −40→0, rotation +3° → final, opacity 0→1, 0.45 s, power3.out
  pen       stroke-dashoffset / scaleX 0→1 from the left, 0.30–0.40 s, power2.inOut
  highlight background-size 0%→100% from the left, 0.45 s, power2.out, starts on the first word of the phrase
  camera    one slow push per scene on a stage wrapper, scale 1.000→1.035 over the slot, none
  cuts      straight cut or 0.35 s paper slide between scenes; nothing drifts after it lands except the camera
  sync      every reveal lands on the word that names it (Parakeet word timings, narration/words/)

SHOTS (all 22 built; timings and order live in tools/assemble.mjs, word times in comments at the top of each scene script)
  01 hook   0.0–8.2  kicker → strip A laid down 0.35 → red strike on "the easy call." at 3.0 (after "call")
            → strip B laid down 5.1 → highlighter on "the hard ones." 5.95 → 3 red-pen tags 6.6/6.75/6.9
            (gas smell · caller at risk · pushback) → cut to 03a.
  03a–03d case brief (problem stack + urgent cards · goal lanes · three tool cards on a staircase · status stamps)
  02 claim · 04 map drawn node by node · 05 two index cards · 06 Vapi + n8n shots, "text only" link struck for audio
  07 A2 canvas glide identity → lockout · 08 A3 "save once" + two requests, same reference stamped twice
  09–12 call scenes: narrated beat, then the recorded clip under a progress bar (11 is quiet: no highlighter, no red)
  13 bugs struck + FIXED / RE-TESTED · 13b git log · 14 map dimmed + 4 dashed NEXT boxes · 14a redaction bars + link-only
  14b outbound plan (A8 scheduler, reused A2 + safety rules) · 15 close + martinperalta.dev · 16 the stack end card

BANNED   everything fading in at once; text sliding up as the default entrance; glow/neon; centred stacks;
         icons in circles; three cards in a row; logo in a corner; captions repeating on-screen strips.
         Never an outcome claim without a log (no "handled N calls"); illustrations labelled.

QA       01 @ 3.6 s: strike visible, A dimmed; @ 7.5 s: highlighter full, tags readable, nothing over the tag.
