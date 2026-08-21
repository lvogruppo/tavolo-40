import { describe, expect, it } from "vitest";
import { applyClassicPairsMultiplayerAction, createPersistedClassicPairsState, createPrivateClassicPairsSnapshot, createPublicClassicPairsSnapshot, expireClassicPairsMultiplayerTurn } from "./multiplayerContracts";
import { createDeck, makeMeld } from "./classicPairsEngine";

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

  it("allo scadere pesca, scarta la carta con valore minore e ruota il turno con una nuova deadline", () => {
    const state = createPersistedClassicPairsState("game-123", "table-123", 10, () => .42, 30);
    const expired = expireClassicPairsMultiplayerTurn(state, 30_011);
    expect(expired.phase).toBe("choose");
    expect(expired.activePosition).toBe("east");
    expect(expired.turnNumber).toBe(2);
    expect(expired.hands.north).toHaveLength(11);
    expect(expired.turnDeadlineAt).toBe(60_011);
  });

  it("apre e poi estende un meld della propria squadra soltanto attraverso transizioni autorevoli", () => {
    const cards = createDeck();
    const card = (id: string) => cards.find(candidate => candidate.id === id)!;
    const initial = createPersistedClassicPairsState("game-123", "table-123", 10, () => .42);
    const playing = { ...initial, phase: "play" as const, hands: { ...initial.hands, north: [card("1-3-clubs"), card("1-4-clubs"), card("1-5-clubs"), card("1-6-clubs")] } };
    const opened = applyClassicPairsMultiplayerAction(playing, { type: "open_meld", cardIds: ["1-3-clubs", "1-4-clubs", "1-5-clubs"] }, 20);
    expect(opened.melds.a).toHaveLength(1);
    expect(opened.hands.north).toHaveLength(1);
    const extended = applyClassicPairsMultiplayerAction(opened, { type: "attach_meld", meldId: opened.melds.a[0].id, cardIds: ["1-6-clubs"] }, 30);
    expect(extended.melds.a[0].cards).toHaveLength(4);
    expect(extended.hands.north).toHaveLength(0);
  });

  it("prende il pozzetto al termine della mano, restituisce la matta sostituita e chiude solo con Burraco", () => {
    const cards = createDeck();
    const card = (id: string) => cards.find(candidate => candidate.id === id)!;
    const base = createPersistedClassicPairsState("game-123", "table-123", 10, () => .42);
    const reserve = applyClassicPairsMultiplayerAction({ ...base, phase: "play", hands: { ...base.hands, north: [] } }, { type: "take_pozzetto" }, 20);
    expect(reserve.takenPozzetto.a).toBe(true);
    expect(reserve.hands.north).toHaveLength(11);
    const dirty = makeMeld("dirty-run", "a", [card("1-7-clubs"), card("1-joker-a"), card("1-9-clubs")]);
    const replaced = applyClassicPairsMultiplayerAction({ ...base, phase: "play", melds: { ...base.melds, a: [dirty] }, hands: { ...base.hands, north: [card("1-8-clubs")] } }, { type: "replace_wildcard", meldId: dirty.id, wildCardId: "1-joker-a", naturalCardId: "1-8-clubs" }, 30);
    expect(replaced.melds.a[0].purity).toBe("clean");
    expect(replaced.hands.north.map(item => item.id)).toContain("1-joker-a");
    const burraco = makeMeld("clean-burraco", "a", ["3", "4", "5", "6", "7", "8", "9"].map(rank => card(`1-${rank}-clubs`)));
    const closing = applyClassicPairsMultiplayerAction({ ...base, phase: "play", hands: { ...base.hands, north: [card("1-K-clubs")] }, melds: { ...base.melds, a: [burraco] }, takenPozzetto: { a: true, b: false } }, { type: "close_hand", finalDiscardId: "1-K-clubs" }, 40);
    expect(closing.phase).toBe("complete");
  });
});
