// Builds index.html from the slot table below and writes each scene's data-duration.
// Run from the film folder:  node tools/assemble.mjs
// Change a tail or a clip length here, re-run, and every later scene, voice and the music move with it.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LEAD = 0.5; // voice starts 0.5 s into its slot

// id, file, voice wav (or null), voice length, tail after the voice, call clip {file, len} played after the voice
const SLOTS = [
  ["f01", "01-hook", "01_01-hook", 6.30, 1.40],
  ["f03a", "03a-brief", "02_03a-brief", 11.81, 0.90],
  ["f03b", "03b-goal", "03_03b-goal", 7.14, 0.90],
  ["f03c", "03c-tools", "04_03c-tools", 6.12, 1.00],
  ["f03d", "03d-status", "05_03d-status", 10.62, 1.00],
  ["f02", "02-claim", "06_02-claim", 6.92, 1.00],
  ["f04", "04-map", "07_04-map", 16.12, 1.20],
  ["f05", "05-rules", "08_05-rules", 5.28, 1.00],
  ["f06", "06-stack", "09_06-stack", 8.41, 1.00],
  ["f07", "07-identity", "10_07-identity", 10.00, 1.00],
  ["f08", "08-logging", "11_08-logging", 8.60, 1.00],
  ["f09", "09-call-balance", "12_09-call-balance", 7.09, 0.80, { file: "assets/calls/c1-balance.mp4", len: 14 }],
  ["f10", "10-call-gas", "13_10-call-gas", 5.32, 0.80, { file: "assets/calls/c2-gas.mp4", len: 12 }],
  ["f11", "11-call-fv", "14_11-call-fv", 4.00, 0.80, { file: "assets/calls/c3-fv.mp4", len: 9 }],
  ["f12", "12-call-pushback", "15_12-call-pushback", 5.79, 0.80, { file: "assets/calls/c4-pushback.mp4", len: 16 }],
  ["f13", "13-tests-caught", "16_13-tests-caught", 10.10, 0.60],
  ["f13b", "13b-log", null, 0, 5.50],
  ["f14", "14-not-built", "17_14-not-built", 10.67, 1.00],
  ["f14a", "14a-data", "17b_14a-data", 13.35, 1.00],
  ["f14b", "14b-outbound", "18_14b-outbound", 14.78, 1.00],
  ["f15", "15-close", "19_15-close", 7.22, 1.50],
  ["f16", "16-stack", null, 0, 9.00],
];
const CLIP_GAP = 0.4; // breath between the narrator and the call clip

const r = (x) => Math.round(x * 100) / 100;
let t = 0;
const scenes = [], voices = [], clips = [];
SLOTS.forEach(([id, file, wav, vlen, tail, clip], i) => {
  let dur = wav ? LEAD + vlen : 0;
  let clipAt = null;
  if (clip) {
    const fp = path.join(ROOT, clip.file);
    if (fs.existsSync(fp)) clip.len = r(+execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", fp]).toString());
    clipAt = dur + CLIP_GAP; dur = clipAt + clip.len;
  }
  dur = r(dur + tail);
  scenes.push({ id, file, start: r(t), dur, track: 1 + (i % 2), z: 2 });
  if (wav) voices.push({ id: "vo-" + id.slice(1), src: `assets/voice/${wav}.wav`, start: r(t + LEAD), end: r(t + LEAD + vlen) });
  if (clip) clips.push({ id: "call-" + id.slice(1), src: clip.file, start: r(t + clipAt), end: r(t + clipAt + clip.len), clipAt: r(clipAt) });
  // write the scene's own length (and the clip start for call scenes) into its file
  const fp = path.join(ROOT, "compositions/frames", file + ".html");
  if (fs.existsSync(fp)) {
    let html = fs.readFileSync(fp, "utf8");
    html = html.replace(/(data-composition-id="[^"]+"[^>]*?data-duration=")[\d.]+(")/, `$1${dur}$2`);
    if (clip) html = html.replace(/(data-clip-at=")[\d.]+(")/, `$1${r(clipAt)}$2`)
      .replace(/const D = [\d.]+, C = [\d.]+;/, `const D = ${dur}, C = ${r(clipAt)};`)
      .replace(/(id="f\w+-call"[^>]*?data-start=")[\d.]+(" data-duration=")[\d.]+(")/, `$1${r(clipAt)}$2${clip.len}$3`);
    fs.writeFileSync(fp, html);
  }
  t += dur;
});
const L = r(t);

// Music: Suno "The Path Forward" (299.57 s). Body from 0:00, then a 2 s crossfade into the outro (last 34.57 s).
const SONG = 299.57, OUTRO = 34.57, XF = 2;
const bStart = r(L - OUTRO), aLen = r(bStart + XF);
// Duck: full between lines, low under the narrator, lower under the call clips.
const UP = 0.30, VO = 0.13, CALL = 0.05, RAMP = 0.3;
const busy = [...voices.map((v) => ({ ...v, lvl: VO })), ...clips.filter((c) => fs.existsSync(path.join(ROOT, c.src))).map((c) => ({ ...c, lvl: CALL }))].sort((a, b) => a.start - b.start);
function lane(from, to) {
  const pts = [{ t: 0, v: UP }];
  for (const b of busy) {
    if (b.end < from || b.start > to) continue;
    const s = Math.max(0, b.start - from), e = Math.min(to - from, b.end - from);
    pts.push({ t: r(Math.max(0, s - RAMP)), v: UP }, { t: r(s), v: b.lvl }, { t: r(e), v: b.lvl }, { t: r(e + RAMP), v: UP });
  }
  // merge overlaps: keep times increasing
  const out = [];
  for (const p of pts) { if (out.length && p.t <= out[out.length - 1].t) { out[out.length - 1].v = Math.min(out[out.length - 1].v, p.v); continue; } out.push(p); }
  return JSON.stringify({ version: 1, lanes: [{ target: "volume", points: out }] }).replace(/"/g, "&quot;");
}

const host = (s) => `      <div id="${s.id}" class="clip" data-composition-id="${s.id}" data-composition-src="compositions/frames/${s.file}.html"
           data-start="${s.start}" data-duration="${s.dur}" data-track-index="${s.track}" data-track-kind="graphics"
           data-width="1920" data-height="1080" style="z-index:${s.z}"></div>`;
const aud = (a, track) => `      <audio id="${a.id}" class="clip" src="${a.src}" data-start="${a.start}" data-duration="${r(a.end - a.start)}" data-track-index="${track}" data-volume="1"></audio>`;
const haveClip = (c) => fs.existsSync(path.join(ROOT, c.src));

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Corella Energy voice AI: how it was built</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #16161A; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; }
      [data-composition-id="main"] > div[data-composition-src] { position: absolute; inset: 0; }
    </style>
  </head>
  <body>
    <!-- GENERATED by tools/assemble.mjs: edit the slot table there, not this file -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${L}" data-width="1920" data-height="1080">
      <!-- Desk: ground, boiling grain, vignette, honesty tag (whole film) -->
      <div id="desk" class="clip" data-composition-id="desk" data-composition-src="compositions/desk.html"
           data-start="0" data-duration="${L}" data-track-index="0" data-track-kind="graphics"
           data-width="1920" data-height="1080" style="z-index:1"></div>

      <!-- Scenes: straight cuts, alternating tracks 1/2 -->
${scenes.filter((s) => fs.existsSync(path.join(ROOT, "compositions/frames", s.file + ".html"))).map(host).join("\n")}

      <!-- Narration: one clip per scene, at slot start + ${LEAD} -->
${voices.map((v) => aud(v, 10)).join("\n")}

      <!-- Recorded test calls: each is a <video> with its own sound inside its scene (09-12); the music ducks under it -->

      <!-- Music: body, then crossfade into the outro; volume lane ducks under voice and calls -->
      <audio id="bed" class="clip" src="assets/music/path-forward.mp3" data-start="0" data-duration="${aLen}" data-media-start="0"
             data-track-index="11" data-volume="1" data-fade-in="0.8" data-fade-out="${XF}"
             data-automation="${lane(0, aLen)}"></audio>
      <audio id="bed-out" class="clip" src="assets/music/path-forward.mp3" data-start="${bStart}" data-duration="${OUTRO}" data-media-start="${r(SONG - OUTRO)}"
             data-track-index="13" data-volume="1" data-fade-in="${XF}" data-fade-out="1.5"
             data-automation="${lane(bStart, L)}"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
fs.writeFileSync(path.join(ROOT, "index.html"), html);

console.log(`film length ${L} s (${Math.floor(L / 60)}:${String(Math.round(L % 60)).padStart(2, "0")})`);
for (const s of scenes) console.log(`  ${s.id.padEnd(5)} ${String(s.start).padStart(7)}  ${String(s.dur).padStart(5)}  ${s.file}`);
const missing = clips.filter((c) => !haveClip(c));
if (missing.length) console.log("call clips not in yet:", missing.map((c) => c.src).join(", "));
