import { Button } from "../ui/Button";
import type { GameResult } from "../engine/BaseGame";

export function Result({ result, best, isNewBest, onAgain, onHome }: {
  result: GameResult; best: number; isNewBest: boolean; onAgain: () => void; onHome: () => void;
}) {
  return (
    <main className="mx-auto flex h-full max-w-[480px] flex-col justify-center gap-5 p-6">
      <h1 className="text-xl">{isNewBest ? "New best!" : "Nice run"}</h1>
      <p className="text-display" aria-label={`Score ${result.score}`}>{result.score}</p>
      <dl className="grid grid-cols-3 gap-3 text-center">
        {[["Gems", result.gems], ["Distance", `${result.distance} m`], ["Best", best]].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-surface p-3"><dt className="text-xs text-text-muted">{k}</dt><dd className="text-lg">{v}</dd></div>
        ))}
      </dl>
      <Button size="lg" variant="reward" onClick={onAgain}>Play again</Button>
      <Button size="lg" variant="secondary" onClick={onHome}>Home</Button>
    </main>
  );
}
