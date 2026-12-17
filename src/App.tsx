import { useCallback, useMemo, useState } from "react";
import { createDetector } from "./core/events";
import { tracker } from "./core/tracker";
import { getBest, saveBest, hasSeenOnboarding, markOnboardingSeen } from "./lib/storage";
import type { GameResult } from "./engine/BaseGame";
import { Home } from "./screens/Home";
import { Onboarding } from "./screens/Onboarding";
import { Setup } from "./screens/Setup";
import { Play } from "./screens/Play";
import { Result } from "./screens/Result";
import { Legal, type LegalPage } from "./screens/Legal";

export type Detector = ReturnType<typeof createDetector>;
type Screen = "home" | "onboarding" | "setup" | "play" | "result" | "legal";

// /terms and /privacy open the legal pages directly, so they have real web addresses you can link to.
function legalFromUrl(): LegalPage | null {
  const p = window.location.pathname.replace(/\/+$/, "");
  return p === "/terms" ? "terms" : p === "/privacy" ? "privacy" : null;
}

export default function App() {
  const detector = useMemo(createDetector, []);
  const [legal, setLegal] = useState<LegalPage | null>(legalFromUrl);
  const [screen, setScreen] = useState<Screen>(() => (legalFromUrl() ? "legal" : "home"));
  const [gameId, setGameId] = useState("hill-dash");
  const [mode, setMode] = useState<"camera" | "keyboard">("camera");
  const [result, setResult] = useState<GameResult | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [round, setRound] = useState(0); // bumps to restart the game

  const finish = useCallback((r: GameResult) => {
    setIsNewBest(saveBest(gameId, r.score));
    setResult(r);
    setScreen("result");
  }, [gameId]);

  const goHome = () => {
    tracker.stop(); detector.reset();
    if (legal) { window.history.replaceState({}, "", "/"); setLegal(null); }
    setScreen("home");
  };

  if (screen === "legal" && legal) return <Legal page={legal} onBack={goHome} />;
  if (screen === "home")
    return <Home onPlay={(id) => { setGameId(id); setScreen(hasSeenOnboarding() ? "setup" : "onboarding"); }} />;
  if (screen === "onboarding")
    return <Onboarding onDone={() => { markOnboardingSeen(); setScreen("setup"); }} onBack={() => setScreen("home")} />;
  if (screen === "setup")
    return <Setup detector={detector}
      onStart={() => { setMode("camera"); setRound((n) => n + 1); setScreen("play"); }}
      onKeyboard={() => { tracker.stop(); setMode("keyboard"); setRound((n) => n + 1); setScreen("play"); }}
      onBack={goHome} />;
  if (screen === "play") return <Play key={round} gameId={gameId} mode={mode} detector={detector} onEnd={finish} onQuit={goHome} />;
  return <Result result={result!} best={getBest(gameId)} isNewBest={isNewBest} onAgain={() => { setRound((n) => n + 1); setScreen("play"); }} onHome={goHome} />;
}
