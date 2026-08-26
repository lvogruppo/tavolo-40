export type MotionKind = "turn" | "draw" | "collect" | "discard" | "meld" | "pozzetto" | "wildcard" | "burraco" | "close" | "score" | "sync";

export type MotionSnapshot = { stateVersion: number; handCount: number; phase: string; activePosition: string; discardCount: number; meldCardCount: number; burracoCount: number; takenPozzetto: boolean };

export function deriveMultiplayerMotion(previous: MotionSnapshot | null, current: MotionSnapshot, intent: MotionKind | null): MotionKind | null {
  if (!previous || current.stateVersion <= previous.stateVersion) return null;
  if (current.stateVersion > previous.stateVersion + 1) return "sync";
  if (intent) return intent;
  if (!previous.takenPozzetto && current.takenPozzetto) return "pozzetto";
  if (current.burracoCount > previous.burracoCount) return "burraco";
  if (current.activePosition !== previous.activePosition) return "turn";
  if (current.discardCount < previous.discardCount && current.handCount > previous.handCount) return "collect";
  if (current.handCount > previous.handCount) return "draw";
  if (current.handCount < previous.handCount && current.phase === "choose") return "discard";
  if (current.meldCardCount > previous.meldCardCount) return "meld";
  return "meld";
}
