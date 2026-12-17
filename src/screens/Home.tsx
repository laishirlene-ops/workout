import { useRef, useState } from "react";
import { Button } from "../ui/Button";
import { getBest } from "../lib/storage";
import { APP_NAME } from "../brand";
import { GAMES } from "../games/registry";

export function Home({ onPlay }: { onPlay: (gameId: string) => void }) {
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const game = GAMES[index];
  const best = getBest(game.id);
  const go = (i: number) => setIndex(Math.min(GAMES.length - 1, Math.max(0, i)));

  return (
    <main className="mx-auto flex h-full max-w-[480px] flex-col gap-3 p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-xl">{APP_NAME}</h1>
        <div className="flex items-center gap-2">
          <span className="rounded-pill bg-surface px-3 py-1 text-sm">Best {best}</span>
        </div>
      </header>

      <section
        role="region" aria-roledescription="carousel" aria-label="Games" tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(index + 1); else if (e.key === "ArrowLeft") go(index - 1); }}
        onPointerDown={(e) => { startX.current = e.clientX; }}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const d = e.clientX - startX.current; startX.current = null;
          if (Math.abs(d) > 40) go(index + (d < 0 ? 1 : -1));
        }}
        className="relative flex-1 overflow-hidden rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-focus-ring"
        style={{ touchAction: "pan-y" }}
      >
        <div className="flex h-full transition-transform duration-base" style={{ transform: `translateX(-${index * 100}%)` }}>
          {GAMES.map((g, i) => (
            <div key={g.id} role="group" aria-roledescription="slide" aria-label={`${g.title}, ${i + 1} of ${GAMES.length}`} aria-hidden={i !== index}
              className="flex h-full min-h-[280px] w-full shrink-0 flex-col justify-end p-4" style={{ backgroundImage: g.art }}>
              <div className="rounded-lg bg-hud-bg p-3 text-hud-text">
                <h2 className="text-xl">{g.title}</h2>
                <p className="text-sm font-normal text-hud-text-muted">{g.blurb}</p>
              </div>
            </div>
          ))}
        </div>
        <button aria-label="Previous game" disabled={index === 0} onClick={() => go(index - 1)}
          className="absolute left-2 top-1/2 h-12 w-12 -translate-y-1/2 rounded-pill bg-hud-bg text-lg text-hud-text outline-none focus-visible:ring-4 focus-visible:ring-focus-ring-hud disabled:opacity-30">‹</button>
        <button aria-label="Next game" disabled={index === GAMES.length - 1} onClick={() => go(index + 1)}
          className="absolute right-2 top-1/2 h-12 w-12 -translate-y-1/2 rounded-pill bg-hud-bg text-lg text-hud-text outline-none focus-visible:ring-4 focus-visible:ring-focus-ring-hud disabled:opacity-30">›</button>
      </section>

      <div role="group" aria-label="Choose a game" className="flex justify-center">
        {GAMES.map((g, i) => (
          <button key={g.id} aria-label={`Show ${g.title}`} aria-current={i === index ? "true" : undefined} onClick={() => go(i)}
            className="rounded-pill p-3 outline-none focus-visible:ring-4 focus-visible:ring-focus-ring">
            <span className={`block h-2 rounded-pill ${i === index ? "w-6 bg-accent" : "w-2 bg-border-input"}`} />
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-center text-sm text-text-muted">{game.title}: {game.moves}</p>

      <Button size="lg" onClick={() => onPlay(game.id)}>Play</Button>
      <nav aria-label="Legal" className="flex justify-center gap-2 text-sm text-text-muted">
        <a className="rounded-md p-2 underline" href="/terms">Terms</a>
        <a className="rounded-md p-2 underline" href="/privacy">Privacy</a>
      </nav>
    </main>
  );
}
