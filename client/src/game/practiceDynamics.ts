import type { ClassicPairsState } from "@shared/game/contracts";
import { cardPoints, discardCard, drawCard } from "./classicPairs";

export const TURN_DURATION_SECONDS = 60;

export function formatTurnSeconds(seconds: number) {
  const safeSeconds = Math.max(0, Math.min(TURN_DURATION_SECONDS, Math.floor(seconds)));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

export function isUrgentTurn(seconds: number) {
  return seconds <= 10;
}

export function expirePracticeTurn(state: ClassicPairsState) {
  const afterDraw = state.phase === "draw" ? drawCard(state) : state;
  const hand = [...afterDraw.hands[afterDraw.activePosition]].sort((a, b) => cardPoints(a) - cardPoints(b));
  if (!hand.length) return afterDraw;
  return discardCard(afterDraw, hand[0].id);
}
