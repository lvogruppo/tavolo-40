export const suits = ["clubs", "diamonds", "hearts", "spades"] as const;
export const ranks = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2", "joker"] as const;

export type Suit = (typeof suits)[number];
export type Rank = (typeof ranks)[number];
export type TeamSide = "a" | "b";
export type SeatPosition = "north" | "east" | "south" | "west";

export type Card = {
  id: string;
  rank: Rank;
  suit: Suit | null;
  deck: 1 | 2;
};

export type MeldKind = "run" | "set";
export type MeldPurity = "clean" | "dirty";

export type Meld = {
  id: string;
  kind: MeldKind;
  team: TeamSide;
  cards: Card[];
  purity: MeldPurity;
};

export type PlayerHand = {
  playerId: string;
  cards: Card[];
};

export type ClassicPairsState = {
  phase: "choose" | "play" | "discard" | "complete";
  activePosition: SeatPosition;
  hands: Record<SeatPosition, Card[]>;
  drawPile: Card[];
  discardPile: Card[];
  pozzetti: [Card[], Card[]];
  takenPozzetto: Record<TeamSide, boolean>;
  melds: Record<TeamSide, Meld[]>;
  turnNumber: number;
};

export type ScoreBreakdown = {
  meldCards: number;
  burracoBonuses: number;
  closingBonus: number;
  unclaimedPozzettoPenalty: number;
  remainingCardsPenalty: number;
  total: number;
};
