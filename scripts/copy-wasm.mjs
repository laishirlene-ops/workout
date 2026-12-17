// Copies MediaPipe's WASM runtime into public/ so the app serves it itself (no third-party CDN).
import { cpSync, existsSync, mkdirSync } from "node:fs";
const from = "node_modules/@mediapipe/tasks-vision/wasm";
const to = "public/mediapipe/wasm";
if (existsSync(from)) {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  console.log("copied MediaPipe wasm ->", to);
}
