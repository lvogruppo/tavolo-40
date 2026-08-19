import type { Card, ClassicPairsState, Meld, SeatPosition, TeamSide } from "./contracts";
import { attachToMeld, closeHand, createClassicPairsState, discardCard, drawCard, openMeld, replaceWildCard, takeDiscardPile, takePozzetto } from "./classicPairsEngine";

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
};

export type PublicMeld = Omit<Meld, "cards"> & { cardCount: number; burraco: boolean };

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

export function createPersistedClassicPairsState(gameId: string, tableId: string, now = Date.now(), random?: () => number): PersistedClassicPairsState {
  return { ...createClassicPairsState(random), schemaVersion: 1, gameId, tableId, createdAt: now, updatedAt: now };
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
  return { ...next, schemaVersion: 1, gameId: state.gameId, tableId: state.tableId, createdAt: state.createdAt, updatedAt: now };
}

function publicMeld(meld: Meld): PublicMeld {
  return { id: meld.id, team: meld.team, kind: meld.kind, purity: meld.purity, cardCount: meld.cards.length, burraco: meld.cards.length >= 7 };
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
    updatedAt: state.updatedAt,
  };
}

export function createPrivateClassicPairsSnapshot(state: PersistedClassicPairsState, stateVersion: number, position: SeatPosition): PrivateClassicPairsSnapshot {
  return { ...createPublicClassicPairsSnapshot(state, stateVersion), yourPosition: position, hand: state.hands[position] };
}
