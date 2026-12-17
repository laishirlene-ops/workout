// localStorage can throw (private mode, blocked storage). Always guard it.
const key = (gameId: string) => `best.${gameId}`;

export function getBest(gameId: string): number {
  try {
    // "hilldash.best" was the key before there was more than one game
    const v = localStorage.getItem(key(gameId)) ?? (gameId === "hill-dash" ? localStorage.getItem("hilldash.best") : null);
    return Number(v) || 0;
  } catch { return 0; }
}

export function saveBest(gameId: string, score: number): boolean {
  const isNew = score > getBest(gameId);
  if (isNew) { try { localStorage.setItem(key(gameId), String(score)); } catch { /* ignore */ } }
  return isNew;
}

const SEEN = "onboarding.seen";
let seenThisSession = false; // so blocked storage (private mode) does not mean the intro on every single Play
export function hasSeenOnboarding(): boolean {
  if (seenThisSession) return true;
  try { return localStorage.getItem(SEEN) === "1"; } catch { return false; }
}
export function markOnboardingSeen() {
  seenThisSession = true;
  try { localStorage.setItem(SEEN, "1"); } catch { /* ignore */ }
}

/** For tests only: forget what this session has already seen. */
export function resetSessionForTests() { seenThisSession = false; }
