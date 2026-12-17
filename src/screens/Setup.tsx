import { useEffect, useRef, useState } from "react";
import { Button } from "../ui/Button";
import { tracker, type StartError } from "../core/tracker";
import { framingIssues, type FramingIssue, type Landmark } from "../core/events";
import type { Detector } from "../App";

const MESSAGES: Record<FramingIssue | "ok", string> = {
  "no-person": "Step into view so we can see your shoulders and hips.",
  "feet-missing": "Step back until your feet are in the picture.",
  "too-close": "A bit too close. Take a step back.",
  "too-far": "Come a little closer.",
  ok: "Looking good. Hold still for a second.",
};
const ERRORS: Record<StartError, string> = {
  denied: "Camera access is blocked. Allow it in your browser's site settings, then reload.",
  "no-camera": "We couldn't find a front camera on this device.",
  model: "The body tracker couldn't load. Check your connection and reload.",
  error: "Something went wrong starting the camera.",
};
const BONES = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];

export function Setup({ detector, onStart, onKeyboard, onBack }: {
  detector: Detector; onStart: () => void; onKeyboard: () => void; onBack: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "live" | StartError>("loading");
  const [issue, setIssue] = useState<FramingIssue | "ok">("no-person");
  const [ready, setReady] = useState(false);
  const goodSince = useRef(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const v = tracker.video;
    v.className = "absolute inset-0 h-full w-full object-cover [transform:scaleX(-1)]"; // mirrored preview
    host.prepend(v);
    let off = () => {};
    let alive = true;

    tracker.start().then(() => {
      if (!alive) return;
      setStatus("live");
      off = tracker.subscribe((lm: Landmark[] | null) => {
        draw(lm);
        const found = framingIssues(lm);
        const first = found.length === 0 ? ("ok" as const) : found[0];
        setIssue((prev) => (prev === first ? prev : first));
        const now = performance.now();
        if (first !== "ok") { goodSince.current = 0; setReady(false); return; }
        if (!goodSince.current) goodSince.current = now;
        if (now - goodSince.current > 1000 && detector.calibrate(lm)) setReady(true);
      });
    }).catch((e: StartError) => alive && setStatus(e));

    return () => { alive = false; off(); v.remove(); };
  }, [detector]);

  function draw(lm: Landmark[] | null) {
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.width = c.clientWidth; c.height = c.clientHeight;
    if (!lm) return;
    const P = (i: number) => [(1 - lm[i].x) * c.width, lm[i].y * c.height] as const;
    ctx.lineWidth = 4; ctx.strokeStyle = "#ffffff"; ctx.fillStyle = "#ffc933";
    for (const [a, b] of BONES) { const [x1, y1] = P(a), [x2, y2] = P(b); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    for (const i of [11,12,13,14,15,16,23,24,25,26,27,28]) { const [x, y] = P(i); ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
  }

  const failed = status !== "loading" && status !== "live";
  return (
    <main className="mx-auto flex h-full max-w-[480px] flex-col gap-4 bg-hud-bg p-4 text-hud-text">
      <button className="self-start rounded-pill px-3 py-2 text-sm text-hud-text-muted outline-none focus-visible:ring-4 focus-visible:ring-focus-ring-hud" onClick={onBack}>← Back</button>
      <div ref={hostRef} className="relative min-h-[300px] flex-1 overflow-hidden rounded-lg bg-black">
        <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
        {status === "loading" && <p role="status" className="absolute inset-0 grid place-items-center p-6 text-center">Starting your camera…</p>}
      </div>

      {failed ? (
        <p role="alert" className="rounded-md bg-warning-bg p-3 text-warning-text">{ERRORS[status as StartError]}</p>
      ) : (
        <p role="status" aria-live="polite" className={`rounded-md p-3 ${issue === "ok" ? "bg-success text-white" : "bg-warning-bg text-warning-text"}`}>
          {MESSAGES[issue]}
        </p>
      )}

      <Button size="lg" variant="reward" onDark disabled={!ready} onClick={onStart}>Start</Button>
      <Button variant="ghost" onDark className="text-hud-text" onClick={onKeyboard}>Play with the keyboard instead</Button>
    </main>
  );
}
