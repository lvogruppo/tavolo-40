import { describe, expect, it } from "vitest";
import { applyClassicPairsMultiplayerAction, createPersistedClassicPairsState, createPrivateClassicPairsSnapshot, createPublicClassicPairsSnapshot } from "./multiplayerContracts";

describe("contratto multiplayer Classic Pairs", () => {
  it("espone una sola mano privata e non fa filtrare le mani degli altri posti nello snapshot pubblico", () => {
    const state = createPersistedClassicPairsState("game-123", "table-123", 10, () => .42);
    const publicSnapshot = createPublicClassicPairsSnapshot(state, 0);
    const privateSnapshot = createPrivateClassicPairsSnapshot(state, 0, "north");
    expect(publicSnapshot).not.toHaveProperty("hands");
    expect(JSON.stringify(publicSnapshot)).not.toContain(state.hands.east[0].id);
    expect(privateSnapshot.hand).toEqual(state.hands.north);
    expect(JSON.stringify(privateSnapshot)).not.toContain(state.hands.east[0].id);
  });

  it("applica una pescata soltanto attraverso la transizione condivisa e conserva i metadati persistiti", () => {
    const state = createPersistedClassicPairsState("game-123", "table-123", 10, () => .42);
    const next = applyClassicPairsMultiplayerAction(state, { type: "draw_deck" }, 20);
    expect(next.phase).toBe("play");
    expect(next.hands.north).toHaveLength(12);
    expect(next.gameId).toBe("game-123");
    expect(next.updatedAt).toBe(20);
  });

  it("riallinea una mano privata dalla versione persistita più recente dopo un refresh", () => {
    const initial = createPersistedClassicPairsState("game-123", "table-123", 10, () => .42);
    const persistedAfterDraw = applyClassicPairsMultiplayerAction(initial, { type: "draw_deck" }, 20);
    const reconnected = createPrivateClassicPairsSnapshot(persistedAfterDraw, 1, "north");
    expect(reconnected.stateVersion).toBe(1);
    expect(reconnected.phase).toBe("play");
    expect(reconnected.hand).toEqual(persistedAfterDraw.hands.north);
  });
});
