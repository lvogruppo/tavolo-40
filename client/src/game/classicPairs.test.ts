import { describe, expect, it } from "vitest";
import type { Card, Meld } from "@shared/game/contracts";
import { attachToMeld, canClose, cardPoints, closeHand, createDeck, createDemoState, discardCard, drawCard, isBurraco, makeMeld, openMeld, replaceWildCard, scoreTeam, sortHand, takeDiscardPile, takePozzetto, validateMeld } from "./classicPairs";

const card = (rank: Card["rank"], suit: Card["suit"] = "clubs"): Card => ({ id: `${rank}-${suit}-test`, rank, suit: rank === "joker" ? null : suit, deck: 1 });

describe("Classic Pairs game engine", () => {
  it("builds the 108-card deck with four jokers", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(108);
    expect(deck.filter(item => item.rank === "joker")).toHaveLength(4);
    expect(deck.filter(item => item.rank === "2")).toHaveLength(8);
  });

  it("recognises clean and dirty valid runs", () => {
    expect(validateMeld([card("3"), card("4"), card("5")])).toMatchObject({ valid: true, kind: "run", purity: "clean" });
    expect(validateMeld([card("7"), card("joker"), card("9")])).toMatchObject({ valid: true, kind: "run", purity: "dirty" });
    expect(validateMeld([card("3", "clubs"), card("4", "hearts"), card("5", "clubs")])).toMatchObject({ valid: false });
  });

  it("recognises sets and rejects an all-wild meld", () => {
    expect(validateMeld([card("K", "clubs"), card("K", "hearts"), card("K", "spades")])).toMatchObject({ valid: true, kind: "set", purity: "clean" });
    expect(validateMeld([card("joker"), card("2", "clubs"), card("2", "hearts")])).toMatchObject({ valid: false });
  });

  it("classifies a seven-card meld as a burraco and calculates its clean bonus", () => {
    const meld = makeMeld("clean-seven", "a", [card("3"), card("4"), card("5"), card("6"), card("7"), card("8"), card("9")]);
    expect(isBurraco(meld)).toBe(true);
    const score = scoreTeam({ melds: [meld], remainingCards: [card("A")], hasTakenPozzetto: true, closed: true });
    expect(score.burracoBonuses).toBe(200);
    expect(score.closingBonus).toBe(100);
    expect(score.remainingCardsPenalty).toBe(-cardPoints(card("A")));
    expect(score.total).toBe(330);
  });

  it("only allows closure after pozzetto, a burraco, and a non-wild final discard", () => {
    const meld: Meld = makeMeld("burraco", "a", [card("3"), card("4"), card("5"), card("6"), card("7"), card("8"), card("9")]);
    expect(canClose({ hasPozzetto: true, melds: [meld], finalDiscard: card("K") })).toBe(true);
    expect(canClose({ hasPozzetto: false, melds: [meld], finalDiscard: card("K") })).toBe(false);
    expect(canClose({ hasPozzetto: true, melds: [meld], finalDiscard: card("joker") })).toBe(false);
  });

  it("extends a partnership meld only with a legal card and supports taking a pozzetto after an empty hand", () => {
    const source = createDemoState();
    const selected = source.hands.north.slice(0, 3).map(item => item.id);
    const opened = openMeld({ ...source, phase: "play" }, selected);
    const existingMeld = opened.melds.a[0];
    const attached = attachToMeld({ ...opened, hands: { ...opened.hands, north: [...opened.hands.north, card("6", "clubs")] } }, existingMeld.id, ["6-clubs-test"]);
    expect(attached.melds.a[0].cards).toHaveLength(4);
    const reserveState = { ...attached, hands: { ...attached.hands, north: [] }, phase: "play" as const };
    const afterReserve = takePozzetto(reserveState);
    expect(afterReserve.takenPozzetto.a).toBe(true);
    expect(afterReserve.hands.north).toHaveLength(11);
  });

  it("only completes a hand with a valid final discard after reserve and burraco requirements", () => {
    const sevenCards = [card("3"), card("4"), card("5"), card("6"), card("7"), card("8"), card("9")];
    const meld = makeMeld("closing-burraco", "a", sevenCards);
    const state = createDemoState();
    const closingState = { ...state, phase: "play" as const, hands: { ...state.hands, north: [card("K", "diamonds")] }, melds: { ...state.melds, a: [meld] }, takenPozzetto: { a: true, b: false } };
    expect(closeHand(closingState, "K-diamonds-test").phase).toBe("complete");
    expect(() => closeHand({ ...closingState, hands: { ...closingState.hands, north: [card("joker")] } }, "joker-null-test")).toThrow();
  });

  it("replaces a wild card with a natural card while preserving a valid partnership meld", () => {
    const source = createDemoState();
    const dirtyMeld = makeMeld("dirty-run", "a", [card("7"), card("joker", null), card("9")]);
    const prepared = { ...source, phase: "play" as const, melds: { ...source.melds, a: [dirtyMeld] }, hands: { ...source.hands, north: [...source.hands.north, card("8")] } };
    const replaced = replaceWildCard(prepared, dirtyMeld.id, "joker-null-test", "8-clubs-test");
    expect(replaced.melds.a[0].cards.some(item => item.id === "8-clubs-test")).toBe(true);
    expect(replaced.melds.a[0].purity).toBe("clean");
    expect(replaced.hands.north.some(item => item.id === "joker-null-test")).toBe(true);
  });

  it("accepts an eighth club onto an existing 3-to-7 club run and keeps hand sorting deterministic", () => {
    const source = createDemoState();
    const run = ["3", "4", "5", "6", "7"].map(rank => card(rank as Card["rank"]));
    const eight = card("8");
    const prepared = { ...source, phase: "play" as const, hands: { ...source.hands, north: [eight] }, melds: { ...source.melds, a: [makeMeld("clubs-3-7", "a", run)] } };
    const attached = attachToMeld(prepared, "clubs-3-7", [eight.id]);
    expect(attached.melds.a[0].cards.map(item => item.rank)).toEqual(["3", "4", "5", "6", "7", "8"]);
    expect(attached.hands.north).toEqual([]);
    expect(sortHand([card("K", "spades"), card("3", "clubs"), card("A", "clubs")], "suit").map(item => item.rank)).toEqual(["3", "A", "K"]);
    expect(sortHand([card("K", "spades"), card("3", "clubs"), card("A", "clubs")], "rank").map(item => item.rank)).toEqual(["3", "K", "A"]);
  });

  it("adds a card to the explicitly chosen meld when a partnership has multiple runs", () => {
    const source = createDemoState();
    const clubs = makeMeld("clubs-run", "a", [card("3", "clubs"), card("4", "clubs"), card("5", "clubs")]);
    const hearts = makeMeld("hearts-run", "a", [card("3", "hearts"), card("4", "hearts"), card("5", "hearts")]);
    const sixHearts = card("6", "hearts");
    const prepared = { ...source, phase: "play" as const, hands: { ...source.hands, north: [sixHearts] }, melds: { ...source.melds, a: [clubs, hearts] } };
    const attached = attachToMeld(prepared, "hearts-run", [sixHearts.id]);
    expect(attached.melds.a.find(meld => meld.id === "clubs-run")?.cards).toHaveLength(3);
    expect(attached.melds.a.find(meld => meld.id === "hearts-run")?.cards.map(item => item.rank)).toEqual(["3", "4", "5", "6"]);
  });

  it("requires a choice between the tallone and a discard pile with at least two cards", () => {
    const source = createDemoState();
    expect(source.phase).toBe("choose");
    expect(drawCard(source).phase).toBe("play");
    expect(() => takeDiscardPile(source)).toThrow("at least two cards");
    const taken = takeDiscardPile({ ...source, discardPile: [...source.discardPile, card("K", "hearts")] });
    expect(taken.phase).toBe("play");
    expect(taken.discardPile).toEqual([]);
    expect(taken.hands.north).toHaveLength(source.hands.north.length + 2);
  });

  it("provides a reproducible seven-card run in the Practice hand for burraco verification", () => {
    const demo = createDemoState();
    expect(demo.hands.north.slice(0, 7).map(card => `${card.rank}-${card.suit}`)).toEqual(["3-clubs", "4-clubs", "5-clubs", "6-clubs", "7-clubs", "8-clubs", "9-clubs"]);
    expect(isBurraco(makeMeld("practice-burraco", "a", demo.hands.north.slice(0, 7)))).toBe(true);
  });

  it("returns to the next seat choice after taking the discard pile and discarding", () => {
    const source = createDemoState();
    const taken = takeDiscardPile({ ...source, discardPile: [...source.discardPile, card("K", "hearts")] });
    const discardedCard = taken.hands.north[0];
    const next = discardCard(taken, discardedCard.id);
    expect(next.hands.north).toHaveLength(source.hands.north.length + 1);
    expect(next.discardPile.map(card => card.id)).toEqual([discardedCard.id]);
    expect(next.activePosition).toBe("east");
    expect(next.phase).toBe("choose");
  });

  it("discards the selected card and hands the choice phase to the next seat", () => {
    const source = createDemoState();
    const discard = source.hands.north[0];
    const discarded = discardCard({ ...source, phase: "play" }, discard.id);
    expect(discarded.hands.north.some(card => card.id === discard.id)).toBe(false);
    expect(discarded.discardPile.at(-1)?.id).toBe(discard.id);
    expect(discarded.activePosition).toBe("east");
    expect(discarded.phase).toBe("choose");
  });
});
