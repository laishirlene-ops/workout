import { useEffect, useRef, useState } from "react";
import type { Game, Hud, GameResult } from "../engine/BaseGame";
import { getGame } from "../games/registry";
import { tracker } from "../core/tracker";
import type { Detector } from "../App";
import { Button } from "../ui/Button";

export function Play({ gameId, mode, detector, onEnd, onQuit }: {
  gameId: string; mode: "camera" | "keyboard"; detector: Detector; onEnd: (r: GameResult) => void; onQuit: () => void;
}) {
  const def = getGame(gameId);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [hud, setHud] = useState<Hud>({ score: 0, lives: 3, timeLeft: 60, running: true });
  const [paused, setPaused] = useState(false);
  const [note, setNote] = useState("");
  const [count, setCount] = useState(3);

  useEffect(() => {
    if (count <= 0) return;
    const id = setTimeout(() => setCount((c) => c - 1), 800);
    return () => clearTimeout(id);
  }, [count]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const game = def.create(canvas, {
      onHud: setHud,
      onHit: (left) => setNote(`Ouch! ${left} ${left === 1 ? "life" : "lives"} left.`),
      onEnd,
    });
    gameRef.current = game;
    game.setInput({ run: mode === "keyboard" });
    game.start();

    const offPose = mode === "camera"
      ? tracker.subscribe((lm) => {
          const c = detector.update(lm, performance.now());
          game.setInput({ lane: c.lane, duck: c.duck, jump: c.jump, flap: c.flap, run: c.present && c.stepRate >= 1 });
        })
      : () => {};

    const held = new Set<string>(); // lane keys currently pressed
    const laneFromKeys = () => (held.has("ArrowLeft") === held.has("ArrowRight") ? 0 : held.has("ArrowLeft") ? -1 : 1);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { held.add(e.key); game.setInput({ lane: laneFromKeys() }); }
      else if (e.key === "ArrowUp" || e.key === " ") { game.setInput({ jump: true, flap: true }); e.preventDefault(); } // one key: hop or flap
      else if (e.key === "ArrowDown") game.setInput({ duck: true });
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") game.setInput({ duck: false });
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { held.delete(e.key); game.setInput({ lane: laneFromKeys() }); }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { offPose(); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); game.dispose(); };
  }, [def, mode, detector, onEnd]);

  useEffect(() => { gameRef.current?.pause(paused || count > 0); }, [paused, count]);

  return (
    <main className="relative h-full overflow-hidden bg-hud-bg text-hud-text">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label="Game view" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 pt-[max(16px,env(safe-area-inset-top))] shadow-hud">
        <div>
          <div className="text-hud-score" aria-label={`Score ${hud.score}`}>{hud.score}</div>
          <div className="text-lg" aria-label={`${hud.lives} lives`}>{"♥".repeat(hud.lives)}</div>
        </div>
        <div className="text-xl" aria-label={`${hud.timeLeft} seconds left`}>{hud.timeLeft}s</div>
      </div>
      <Button variant="secondary" className="absolute right-4 top-24" onClick={() => setPaused(true)} aria-label="Pause">Pause</Button>

      {mode === "camera" && def.needsRun && !hud.running && count <= 0 && (
        <p role="status" className="absolute inset-x-0 bottom-24 text-center text-lg shadow-hud">Run on the spot to move!</p>
      )}
      <p role="status" aria-live="polite" className="sr-only">{note}</p>

      {count > 0 && (
        <div className="absolute inset-0 grid place-items-center text-center shadow-hud">
          <div>
            <div aria-live="assertive" className="text-[96px] font-black">{count}</div>
            <p className="px-6 text-base">{def.moves}</p>
          </div>
        </div>
      )}

      {paused && (
        <div role="dialog" aria-modal="true" aria-label="Paused" className="absolute inset-0 grid place-items-center bg-[color-mix(in_srgb,var(--color-hud-bg)_70%,transparent)] p-6">
          <div className="flex w-full max-w-[320px] flex-col gap-3 rounded-xl bg-surface-raised p-5 text-text shadow-pop">
            <h2 className="text-xl">Paused</h2>
            <Button size="lg" autoFocus onClick={() => setPaused(false)}>Resume</Button>
            <Button size="lg" variant="secondary" onClick={onQuit}>Quit</Button>
          </div>
        </div>
      )}
    </main>
  );
}
