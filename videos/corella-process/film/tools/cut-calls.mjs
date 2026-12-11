// Cuts the four recorded test calls out of the NVIDIA screen recordings (D:\NVIDIA\Desktop).
// Keeps only Vapi's "Transcript and Chat" panel: no browser bar, profile picture, email or taskbar.
// Lifts the quiet caller voice (dynaudnorm) and evens the loudness. Run: node tools/cut-calls.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = "D:/NVIDIA/Desktop/";
const OUT = path.join(ROOT, "assets/calls");
const CROP = "crop=430:1280:3010:105"; // the transcript panel, same box in all four recordings

// [out file, source recording, [[in, out], ...] in source seconds]. Cut points sit in the pauses between words.
const CALLS = [
  ["c1-balance.mp4", "Desktop 2026.12.11 - 09.21.09.04.mp4", [[55.25, 64.45], [87.25, 97.2]]], // balance, then (23 s skipped) the reference
  ["c2-gas.mp4", "Desktop 2026.12.11 - 09.16.43.02.mp4", [[19.95, 39.6]]],
  ["c3-fv.mp4", "Desktop 2026.12.11 - 10.10.23.06.mp4", [[19.75, 32.3]]],
  ["c4-pushback.mp4", "Desktop 2026.12.11 - 10.14.02.08.mp4", [[18.9, 57.8]]],
];

fs.mkdirSync(OUT, { recursive: true });
for (const [out, src, parts] of CALLS) {
  const args = ["-v", "error", "-y"];
  parts.forEach(([a, b]) => args.push("-ss", String(a), "-to", String(b), "-i", SRC + src));
  const f = parts.map((_, i) =>
    `[${i}:v]${CROP},fps=30,setsar=1,setpts=PTS-STARTPTS[v${i}];[${i}:a]aresample=48000,afade=t=in:d=0.04,afade=t=out:st=${(parts[i][1] - parts[i][0] - 0.06).toFixed(2)}:d=0.06,asetpts=PTS-STARTPTS[a${i}]`).join(";");
  const cat = parts.map((_, i) => `[v${i}][a${i}]`).join("") + `concat=n=${parts.length}:v=1:a=1[v][a0];[a0]dynaudnorm=f=150:g=15,loudnorm=I=-16:TP=-1.5:LRA=9[a]`;
  args.push("-filter_complex", f + ";" + cat, "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", path.join(OUT, out));
  execFileSync("ffmpeg", args, { stdio: "inherit" });
  const d = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(OUT, out)]).toString().trim();
  console.log(out.padEnd(18), (+d).toFixed(2) + " s");
}
