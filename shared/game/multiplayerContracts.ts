import type { Card, ClassicPairsState, Meld, SeatPosition, TeamSide } from "./contracts";
import { attachToMeld, cardPoints, closeHand, createClassicPairsState, discardCard, drawCard, openMeld, replaceWildCard, takeDiscardPile, takePozzetto } from "./classicPairsEngine";

export const multiplayerActionTypes = ["draw_deck", "take_discard", "open_meld", "attach_meld", "replace_wildcard", "discard", "take_pozzetto", "close_hand"] as const;

export type MultiplayerActionType = (typeof multiplayerActionTypes)[number];

export type MultiplayerActionPayload =
  | { type: "draw_deck" }
  | { type: "take_discard" }
  | { type: "open_meld"; cardIds: string[] }
  | { type: "attach_meld"; meldId: string; cardIds: string[] }
  | { type: "replace_wildcard"; meldId: string; wildCardId: string; naturalCardId: string }
  | { type: "discard"; cardId: string }
  | { type: "take_pozzetto" }
  | { type: "close_hand"; finalDiscardId: string };

export type MultiplayerActionInput = MultiplayerActionPayload & {
  actionId: string;
  expectedStateVersion: number;
};

export type PersistedClassicPairsState = ClassicPairsState & {
  schemaVersion: 1;
  gameId: string;
  tableId: string;
  createdAt: number;
  updatedAt: number;
  turnDurationSeconds: number;
  turnStartedAt: number;
  turnDeadlineAt: number;
};

export type PublicMeld = Meld & { cardCount: number; burraco: boolean };

export type PublicClassicPairsSnapshot = {
  schemaVersion: 1;
  gameId: string;
  tableId: string;
  stateVersion: number;
  phase: ClassicPairsState["phase"];
  activePosition: SeatPosition;
  turnNumber: number;
  drawPileCount: number;
  discardPile: Card[];
  pozzettiRemaining: number;
  takenPozzetto: Record<TeamSide, boolean>;
  melds: Record<TeamSide, PublicMeld[]>;
  handCounts: Record<SeatPosition, number>;
  turnDurationSeconds: number;
  turnStartedAt: number;
  turnDeadlineAt: number;
  updatedAt: number;
};

export type PrivateClassicPairsSnapshot = PublicClassicPairsSnapshot & {
  yourPosition: SeatPosition;
  hand: Card[];
};

export type MultiplayerActionReceipt = {
  actionId: string;
  actorUserId: number;
  type: MultiplayerActionType;
  expectedStateVersion: number;
  resultingStateVersion: number;
  createdAt: number;
};

export function createPersistedClassicPairsState(gameId: string, tableId: string, now = Date.now(), random?: () => number, turnDurationSeconds = 60): PersistedClassicPairsState {
  return { ...createClassicPairsState(random), schemaVersion: 1, gameId, tableId, createdAt: now, updatedAt: now, turnDurationSeconds, turnStartedAt: now, turnDeadlineAt: now + turnDurationSeconds * 1000 };
}

export function applyClassicPairsMultiplayerAction(state: PersistedClassicPairsState, action: MultiplayerActionPayload, now = Date.now()): PersistedClassicPairsState {
  const next = (() => {
    switch (action.type) {
      case "draw_deck": return drawCard(state);
      case "take_discard": return takeDiscardPile(state);
      case "open_meld": return openMeld(state, action.cardIds);
      case "attach_meld": return attachToMeld(state, action.meldId, action.cardIds);
      case "replace_wildcard": return replaceWildCard(state, action.meldId, action.wildCardId, action.naturalCardId);
      case "discard": return discardCard(state, action.cardId);
      case "take_pozzetto": return takePozzetto(state);
      case "close_hand": return closeHand(state, action.finalDiscardId);
    }
  })();
  const rotatedTurn = next.turnNumber !== state.turnNumber;
  return { ...next, schemaVersion: 1, gameId: state.gameId, tableId: state.tableId, createdAt: state.createdAt, updatedAt: now, turnDurationSeconds: state.turnDurationSeconds, turnStartedAt: rotatedTurn ? now : state.turnStartedAt, turnDeadlineAt: rotatedTurn ? now + state.turnDurationSeconds * 1000 : state.turnDeadlineAt };
}

export function expireClassicPairsMultiplayerTurn(state: PersistedClassicPairsState, now = Date.now()): PersistedClassicPairsState {
  if (state.phase === "complete" || now < state.turnDeadlineAt) return state;
  let working: ClassicPairsState = state.phase === "choose" ? drawCard(state) : state;
  const team = working.activePosition === "north" || working.activePosition === "south" ? "a" : "b";
  if (working.hands[working.activePosition].length === 0 && !working.takenPozzetto[team]) working = takePozzetto(working);
  const autoDiscard = [...working.hands[working.activePosition]].sort((left, right) => cardPoints(left) - cardPoints(right))[0];
  const next = autoDiscard ? discardCard(working, autoDiscard.id) : working;
  const rotatedTurn = next.turnNumber !== state.turnNumber;
  return { ...next, schemaVersion: 1, gameId: state.gameId, tableId: state.tableId, createdAt: state.createdAt, updatedAt: now, turnDurationSeconds: state.turnDurationSeconds, turnStartedAt: rotatedTurn ? now : state.turnStartedAt, turnDeadlineAt: rotatedTurn ? now + state.turnDurationSeconds * 1000 : state.turnDeadlineAt };
}

function publicMeld(meld: Meld): PublicMeld {
  return { ...meld, cardCount: meld.cards.length, burraco: meld.cards.length >= 7 };
}

export function createPublicClassicPairsSnapshot(state: PersistedClassicPairsState, stateVersion: number): PublicClassicPairsSnapshot {
  return {
    schemaVersion: 1,
    gameId: state.gameId,
    tableId: state.tableId,
    stateVersion,
    phase: state.phase,
    activePosition: state.activePosition,
    turnNumber: state.turnNumber,
    drawPileCount: state.drawPile.length,
    discardPile: state.discardPile,
    pozzettiRemaining: state.pozzetti.filter(pozzetto => pozzetto.length > 0).length,
    takenPozzetto: state.takenPozzetto,
    melds: { a: state.melds.a.map(publicMeld), b: state.melds.b.map(publicMeld) },
    handCounts: {
      north: state.hands.north.length,
      east: state.hands.east.length,
      south: state.hands.south.length,
      west: state.hands.west.length,
    },
    turnDurationSeconds: state.turnDurationSeconds,
    turnStartedAt: state.turnStartedAt,
    turnDeadlineAt: state.turnDeadlineAt,
    updatedAt: state.updatedAt,
  };
}

export function createPrivateClassicPairsSnapshot(state: PersistedClassicPairsState, stateVersion: number, position: SeatPosition): PrivateClassicPairsSnapshot {
  return { ...createPublicClassicPairsSnapshot(state, stateVersion), yourPosition: position, hand: state.hands[position] };
}
