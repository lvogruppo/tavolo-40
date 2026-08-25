export type MotionKind = "turn" | "draw" | "discard" | "meld" | "sync";

export type MotionSnapshot = { stateVersion: number; handCount: number; phase: string; activePosition: string };

export function deriveMultiplayerMotion(previous: MotionSnapshot | null, current: MotionSnapshot, intent: MotionKind | null): MotionKind | null {
  if (!previous || current.stateVersion <= previous.stateVersion) return null;
  if (current.stateVersion > previous.stateVersion + 1) return "sync";
  if (intent) return intent;
  if (current.activePosition !== previous.activePosition) return "turn";
  if (current.handCount > previous.handCount) return "draw";
  if (current.handCount < previous.handCount && current.phase === "choose") return "discard";
  return "meld";
}
