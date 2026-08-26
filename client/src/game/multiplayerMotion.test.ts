import { deriveMultiplayerMotion, type MotionSnapshot } from "./multiplayerMotion";
import { describe, expect, it } from "vitest";

const snapshot = (patch: Partial<MotionSnapshot> = {}): MotionSnapshot => ({ stateVersion: 4, handCount: 11, phase: "play", activePosition: "north", discardCount: 3, meldCardCount: 4, burracoCount: 0, takenPozzetto: false, ...patch });

describe("multiplayer motion cues", () => {
  it("does not animate the first snapshot or an unchanged version", () => {
    expect(deriveMultiplayerMotion(null, snapshot(), null)).toBeNull();
    expect(deriveMultiplayerMotion(snapshot(), snapshot(), null)).toBeNull();
  });

  it("confirms draw, discard, turn and meld transitions from consecutive snapshots", () => {
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 5, handCount: 12 }), null)).toBe("draw");
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 5, handCount: 10, phase: "choose" }), null)).toBe("discard");
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 5, activePosition: "east" }), null)).toBe("turn");
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 5 }), null)).toBe("meld");
  });

  it("uses the submitted intent only after a consecutive confirmed version", () => {
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 5, activePosition: "east" }), "discard")).toBe("discard");
  });

  it("uses a neutral synchronization cue when polling skips versions", () => {
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 7, handCount: 9, activePosition: "west" }), "draw")).toBe("sync");
  });

  it("recognizes collect, pozzetto and Burraco from confirmed state changes", () => {
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 5, discardCount: 1, handCount: 14 }), null)).toBe("collect");
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 5, takenPozzetto: true }), null)).toBe("pozzetto");
    expect(deriveMultiplayerMotion(snapshot(), snapshot({ stateVersion: 5, burracoCount: 1, meldCardCount: 7 }), null)).toBe("burraco");
  });
});
