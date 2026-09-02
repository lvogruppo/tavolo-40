export type PracticeMotion = "idle" | "deal" | "draw" | "collect" | "discard" | "meld" | "reserve" | "bot";

export const PRACTICE_MOTION_DURATION_MS = 640;

type CardEntry = { x: number; y: number; rotate: number; delay: number };

export function getHandCardEntry(motion: PracticeMotion, index: number): CardEntry {
  const delay = Math.min(index * 0.026, 0.22);

  if (motion === "collect") return { x: -64, y: 18, rotate: -5, delay };
  if (motion === "reserve") return { x: 66, y: 30, rotate: 5, delay };
  if (motion === "deal") return { x: 0, y: -32, rotate: -3, delay };
  if (motion === "draw") return { x: 0, y: -26, rotate: -3, delay };

  return { x: 0, y: -16, rotate: -2, delay };
}

export function getMeldCardEntry(index: number): CardEntry {
  return { x: 0, y: 20, rotate: index % 2 === 0 ? -2 : 2, delay: Math.min(index * 0.035, 0.18) };
}
