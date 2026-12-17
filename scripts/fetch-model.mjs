// Downloads the pose model once into public/ (Google's published MediaPipe model file).
// Runs automatically before `npm run dev` and `npm run build` (including on Netlify). Skips if the file is there.
// Set SKIP_MODEL_FETCH=1 to skip it (used by the automated checks, which never open the camera).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const dest = "public/mediapipe/pose_landmarker_lite.task";
const url = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";

if (process.env.SKIP_MODEL_FETCH || existsSync(dest)) {
  console.log("pose model: nothing to download");
  process.exit(0);
}

mkdirSync("public/mediapipe", { recursive: true });
let lastError;
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    console.log("pose model: saved", dest);
    process.exit(0);
  } catch (e) {
    lastError = e;
    console.warn(`pose model: attempt ${attempt} failed (${e.message})`);
  }
}
console.error("pose model: could not download. Download pose_landmarker_lite.task from the MediaPipe pose landmarker docs and put it in public/mediapipe/");
console.error(String(lastError));
process.exit(1);
