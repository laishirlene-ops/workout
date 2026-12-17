import type { Game, GameHooks } from "../engine/BaseGame";
import { RunnerGame } from "./runner/RunnerGame";
import { FlapGame } from "./flap/FlapGame";

export type GameDef = {
  id: string;
  title: string;
  blurb: string;
  moves: string;      // shown on the home screen and during the countdown
  needsRun: boolean;  // true: the player must run on the spot for the game to move
  art: string;        // CSS background for the card (original art)
  create(canvas: HTMLCanvasElement, hooks: GameHooks): Game;
};

// To add a game: write a class that extends BaseGame, then add one entry here.
export const GAMES: GameDef[] = [
  {
    id: "hill-dash",
    title: "Hill Dash",
    blurb: "Run on the spot, hop the fences, duck the gates, grab the gems.",
    moves: "Run on the spot · step sideways to change lane · hop · duck",
    needsRun: true,
    art: "linear-gradient(180deg, #8fd3ff 0%, #7ccf6a 100%)",
    create: (canvas, hooks) => new RunnerGame(canvas, hooks),
  },
  {
    id: "sky-glide",
    title: "Sky Glide",
    blurb: "Flap your arms to climb, let go to sink. Thread the gaps and grab the gems.",
    moves: "Flap your arms like wings to rise",
    needsRun: false,
    art: "linear-gradient(180deg, #5aa9ff 0%, #d4f1ff 100%)",
    create: (canvas, hooks) => new FlapGame(canvas, hooks),
  },
];

export const getGame = (id: string): GameDef => GAMES.find((g) => g.id === id) ?? GAMES[0];
