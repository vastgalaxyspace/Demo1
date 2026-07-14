/**
 * Re-encode the raw Higgsfield background video to an ALL-KEYFRAME H.264 file
 * so it scrubs smoothly when its currentTime is driven by scroll position.
 *
 * The project skill specifies this ffmpeg recipe:
 *   -g 1 -keyint_min 1 -sc_threshold 0   -> every frame is a keyframe (seekable)
 *   -crf 18 -preset slow                 -> high quality
 *   -movflags +faststart                 -> web-friendly moov atom
 *   -an                                  -> drop audio (background layer is silent)
 *
 * ffmpeg is not installed system-wide on this machine, so we use the binary
 * shipped by the `ffmpeg-static` npm package. Behaviour matches the skill's
 * scripts/swap-bg-video.sh exactly.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";

const __dirname = dirname(fileURLToPath(import.meta.url));
const websiteRoot = resolve(__dirname, "..");
const projectRoot = resolve(websiteRoot, "..");

const INPUT = resolve(projectRoot, "assets/videos/BRAND-scroll-background.mp4");
const OUTPUT = resolve(websiteRoot, "public/bg.mp4");
const POSTER = resolve(websiteRoot, "public/img/mobile-poster.jpg");

if (!ffmpegPath) {
  console.error("ffmpeg-static did not resolve a binary path.");
  process.exit(1);
}
if (!existsSync(INPUT)) {
  console.error(`Input video not found: ${INPUT}`);
  process.exit(1);
}

mkdirSync(dirname(OUTPUT), { recursive: true });
mkdirSync(dirname(POSTER), { recursive: true });

function run(args, label) {
  console.log(`\n> ffmpeg ${label}`);
  const res = spawnSync(ffmpegPath, args, { stdio: "inherit" });
  if (res.status !== 0) {
    console.error(`ffmpeg failed during: ${label}`);
    process.exit(res.status ?? 1);
  }
}

// 1. All-keyframe re-encode for smooth scroll scrubbing.
run(
  [
    "-y",
    "-i", INPUT,
    "-an",
    "-c:v", "libx264",
    "-preset", "slow",
    "-crf", "18",
    "-g", "1",
    "-keyint_min", "1",
    "-sc_threshold", "0",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    OUTPUT,
  ],
  "all-keyframe encode -> public/bg.mp4",
);

// 2. Extract a poster frame for the mobile fallback / <video poster>.
run(
  ["-y", "-i", OUTPUT, "-ss", "00:00:01", "-frames:v", "1", "-update", "1", "-q:v", "3", POSTER],
  "poster frame -> public/img/mobile-poster.jpg",
);

console.log("\nDone. Encoded all-keyframe background video and poster frame.");
