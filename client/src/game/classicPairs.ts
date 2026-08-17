import type { Card, ClassicPairsState, Meld, MeldKind, MeldPurity, ScoreBreakdown, SeatPosition, TeamSide } from "@shared/game/contracts";
import { ranks, suits } from "@shared/game/contracts";

const orderedRanks = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;
const rankValue: Record<Exclude<Card["rank"], "joker">, number> = { "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "10": 10, J: 11, Q: 12, K: 13, A: 14 };

export const seatOrder: SeatPosition[] = ["north", "east", "south", "west"];
export const teamForSeat: Record<SeatPosition, TeamSide> = { north: "a", east: "b", south: "a", west: "b" };

export type MeldValidation = { valid: boolean; kind?: MeldKind; purity?: MeldPurity; reason?: string };

export const isWild = (card: Card) => card.rank === "joker" || card.rank === "2";

export type HandSortMode = "suit" | "rank";

const suitOrder: Record<NonNullable<Card["suit"]>, number> = { clubs: 0, diamonds: 1, hearts: 2, spades: 3 };

export function sortHand(cards: Card[], mode: HandSortMode): Card[] {
  const rank = (card: Card) => card.rank === "joker" ? 15 : rankValue[card.rank];
  const suit = (card: Card) => card.suit ? suitOrder[card.suit] : 4;
  return [...cards].sort((left, right) => {
    const primary = mode === "suit" ? suit(left) - suit(right) : rank(left) - rank(right);
    const secondary = mode === "suit" ? rank(left) - rank(right) : suit(left) - suit(right);
    return primary || secondary || left.deck - right.deck || left.id.localeCompare(right.id);
  });
}

export function cardPoints(card: Card) {
  if (card.rank === "joker") return 30;
  if (card.rank === "2") return 20;
  if (card.rank === "A") return 15;
  if (["K", "Q", "J", "10", "9", "8"].includes(card.rank)) return 10;
  return 5;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  ([1, 2] as const).forEach(deckNumber => {
    suits.forEach(suit => {
      orderedRanks.forEach(rank => deck.push({ id: `${deckNumber}-${rank}-${suit}`, rank, suit, deck: deckNumber }));
      deck.push({ id: `${deckNumber}-2-${suit}`, rank: "2", suit, deck: deckNumber });
    });
    deck.push({ id: `${deckNumber}-joker-a`, rank: "joker", suit: null, deck: deckNumber });
    deck.push({ id: `${deckNumber}-joker-b`, rank: "joker", suit: null, deck: deckNumber });
  });
  return deck;
}

export function shuffle(cards: Card[], random: () => number = Math.random): Card[] {
  const copy = [...cards];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function isValidRunWithAceMode(naturalCards: Card[], wildCount: number, aceLow: boolean) {
  const values = naturalCards.map(card => card.rank === "A" && aceLow ? 1 : rankValue[card.rank as Exclude<Card["rank"], "joker">]);
  if (new Set(values).size !== values.length) return false;
  const span = Math.max(...values) - Math.min(...values) + 1;
  if (span > naturalCards.length + wildCount) return false;
  const upperLimit = aceLow ? 13 : 14;
  return Math.min(...values) >= 1 && Math.max(...values) <= upperLimit;
}

export function validateMeld(cards: Card[]): MeldValidation {
  if (cards.length < 3) return { valid: false, reason: "A meld needs at least three cards." };
  const nonJokers = cards.filter(card => card.rank !== "joker");
  if (nonJokers.length === 0) return { valid: false, reason: "A meld cannot contain only wild cards." };

  const nonTwo = cards.filter(card => card.rank !== "2" && card.rank !== "joker");
  const allSameRank = nonTwo.length > 0 && new Set(nonTwo.map(card => card.rank)).size === 1;
  const potentialSetWilds = cards.filter(isWild);
  if (allSameRank && cards.length <= 9 && potentialSetWilds.length <= 1) {
    return { valid: true, kind: "set", purity: potentialSetWilds.length ? "dirty" : "clean" };
  }

  const naturalSuit = nonTwo[0]?.suit;
  if (!naturalSuit || nonTwo.some(card => card.suit !== naturalSuit)) return { valid: false, reason: "Runs need cards of a single suit." };
  const hasNaturalTwo = cards.some(card => card.rank === "2" && card.suit === naturalSuit) && cards.some(card => card.rank === "3" && card.suit === naturalSuit);
  const naturalRunCards = cards.filter(card => card.rank !== "joker" && (card.rank !== "2" || (card.suit === naturalSuit && hasNaturalTwo)));
  const wildCount = cards.length - naturalRunCards.length;
  if (wildCount > 1) return { valid: false, reason: "A meld may use at most one wild card." };
  if (cards.length > 14) return { valid: false, reason: "A run cannot exceed fourteen cards." };
  const containsAce = naturalRunCards.some(card => card.rank === "A");
  const runWorks = isValidRunWithAceMode(naturalRunCards, wildCount, false) || (containsAce && isValidRunWithAceMode(naturalRunCards, wildCount, true));
  if (!runWorks) return { valid: false, reason: "Cards do not form a contiguous run." };
  return { valid: true, kind: "run", purity: wildCount > 0 ? "dirty" : "clean" };
}

export function makeMeld(id: string, team: TeamSide, cards: Card[]): Meld {
  const validation = validateMeld(cards);
  if (!validation.valid || !validation.kind || !validation.purity) throw new Error(validation.reason ?? "Invalid meld.");
  return { id, team, cards, kind: validation.kind, purity: validation.purity };
}

export function isBurraco(meld: Meld) { return meld.cards.length >= 7; }

export function canClose({ hasPozzetto, melds, finalDiscard }: { hasPozzetto: boolean; melds: Meld[]; finalDiscard: Card | undefined }) {
  return Boolean(hasPozzetto && melds.some(isBurraco) && finalDiscard && !isWild(finalDiscard));
}

export function scoreTeam({ melds, remainingCards, hasTakenPozzetto, closed }: { melds: Meld[]; remainingCards: Card[]; hasTakenPozzetto: boolean; closed: boolean }): ScoreBreakdown {
  const meldCards = melds.flatMap(meld => meld.cards).reduce((sum, card) => sum + cardPoints(card), 0);
  const burracoBonuses = melds.filter(isBurraco).reduce((sum, meld) => sum + (meld.purity === "clean" ? 200 : 100), 0);
  const closingBonus = closed ? 100 : 0;
  const unclaimedPozzettoPenalty = hasTakenPozzetto ? 0 : -100;
  const remainingCardsPenalty = -remainingCards.reduce((sum, card) => sum + cardPoints(card), 0);
  return { meldCards, burracoBonuses, closingBonus, unclaimedPozzettoPenalty, remainingCardsPenalty, total: meldCards + burracoBonuses + closingBonus + unclaimedPozzettoPenalty + remainingCardsPenalty };
}

export function nextSeat(position: SeatPosition): SeatPosition { return seatOrder[(seatOrder.indexOf(position) + 1) % seatOrder.length]; }

export function createClassicPairsState(random?: () => number): ClassicPairsState {
  const deck = shuffle(createDeck(), random);
  const hands = { north: deck.splice(0, 11), east: deck.splice(0, 11), south: deck.splice(0, 11), west: deck.splice(0, 11) };
  const pozzetti: [Card[], Card[]] = [deck.splice(0, 11), deck.splice(0, 11)];
  const discardPile = [deck.shift()!];
  return { phase: "choose", activePosition: "north", hands, drawPile: deck, discardPile, pozzetti, takenPozzetto: { a: false, b: false }, melds: { a: [], b: [] }, turnNumber: 1 };
}

export function drawCard(state: ClassicPairsState): ClassicPairsState {
  if (state.phase !== "choose" || state.drawPile.length <= 2) throw new Error("The draw pile is not available.");
  const card = state.drawPile[state.drawPile.length - 1];
  return { ...state, phase: "play", drawPile: state.drawPile.slice(0, -1), hands: { ...state.hands, [state.activePosition]: [...state.hands[state.activePosition], card] } };
}

export function takeDiscardPile(state: ClassicPairsState): ClassicPairsState {
  if (state.phase !== "choose" || state.discardPile.length < 2) throw new Error("The discard pile needs at least two cards.");
  return { ...state, phase: "play", discardPile: [], hands: { ...state.hands, [state.activePosition]: [...state.hands[state.activePosition], ...state.discardPile] } };
}

export function openMeld(state: ClassicPairsState, cardIds: string[]): ClassicPairsState {
  if (state.phase !== "play") throw new Error("Draw before opening a meld.");
  const hand = state.hands[state.activePosition];
  const selected = hand.filter(card => cardIds.includes(card.id));
  const meld = makeMeld(`m-${state.turnNumber}-${state.melds[teamForSeat[state.activePosition]].length + 1}`, teamForSeat[state.activePosition], selected);
  return { ...state, hands: { ...state.hands, [state.activePosition]: hand.filter(card => !cardIds.includes(card.id)) }, melds: { ...state.melds, [meld.team]: [...state.melds[meld.team], meld] } };
}

export function attachToMeld(state: ClassicPairsState, meldId: string, cardIds: string[]): ClassicPairsState {
  if (state.phase !== "play") throw new Error("Draw before adding cards to a meld.");
  const team = teamForSeat[state.activePosition];
  const meld = state.melds[team].find(candidate => candidate.id === meldId);
  if (!meld) throw new Error("Choose a meld from your partnership.");
  const hand = state.hands[state.activePosition];
  const selected = hand.filter(card => cardIds.includes(card.id));
  if (selected.length !== cardIds.length) throw new Error("Selected cards must come from your hand.");
  const updated = makeMeld(meld.id, team, [...meld.cards, ...selected]);
  return { ...state, hands: { ...state.hands, [state.activePosition]: hand.filter(card => !cardIds.includes(card.id)) }, melds: { ...state.melds, [team]: state.melds[team].map(candidate => candidate.id === meldId ? updated : candidate) } };
}

export function replaceWildCard(state: ClassicPairsState, meldId: string, wildCardId: string, naturalCardId: string): ClassicPairsState {
  if (state.phase !== "play") throw new Error("Draw before replacing a wild card.");
  const team = teamForSeat[state.activePosition];
  const meld = state.melds[team].find(candidate => candidate.id === meldId);
  if (!meld) throw new Error("Choose a meld from your partnership.");
  const wildCard = meld.cards.find(card => card.id === wildCardId);
  const naturalCard = state.hands[state.activePosition].find(card => card.id === naturalCardId);
  if (!wildCard || !isWild(wildCard) || !naturalCard || isWild(naturalCard)) throw new Error("Choose one wild card in the meld and a natural card from your hand.");
  const cards = meld.cards.map(card => card.id === wildCardId ? naturalCard : card);
  const updated = makeMeld(meld.id, team, cards);
  return { ...state, hands: { ...state.hands, [state.activePosition]: state.hands[state.activePosition].filter(card => card.id !== naturalCardId) }, melds: { ...state.melds, [team]: state.melds[team].map(candidate => candidate.id === meldId ? updated : candidate) } };
}

export function takePozzetto(state: ClassicPairsState): ClassicPairsState {
  const team = teamForSeat[state.activePosition];
  if (state.phase !== "play" || state.hands[state.activePosition].length > 0) throw new Error("Play every card in hand before taking the reserve.");
  if (state.takenPozzetto[team]) throw new Error("Your partnership has already taken its reserve.");
  const index = state.pozzetti.findIndex(pozzetto => pozzetto.length > 0);
  if (index === -1) throw new Error("No reserve pile remains.");
  const updatedPozzetti: [Card[], Card[]] = [...state.pozzetti] as [Card[], Card[]];
  const reserve = updatedPozzetti[index];
  updatedPozzetti[index] = [];
  return { ...state, hands: { ...state.hands, [state.activePosition]: reserve }, pozzetti: updatedPozzetti, takenPozzetto: { ...state.takenPozzetto, [team]: true } };
}

export function discardCard(state: ClassicPairsState, cardId: string): ClassicPairsState {
  if (state.phase !== "play") throw new Error("Complete your play before discarding.");
  const hand = state.hands[state.activePosition];
  const card = hand.find(candidate => candidate.id === cardId);
  if (!card) throw new Error("Select a card from your hand.");
  const followingSeat = nextSeat(state.activePosition);
  return { ...state, phase: "choose", activePosition: followingSeat, turnNumber: state.turnNumber + 1, hands: { ...state.hands, [state.activePosition]: hand.filter(candidate => candidate.id !== cardId) }, discardPile: [...state.discardPile, card] };
}

export function closeHand(state: ClassicPairsState, finalDiscardId: string): ClassicPairsState {
  if (state.phase !== "play") throw new Error("Complete your play before closing.");
  const team = teamForSeat[state.activePosition];
  const hand = state.hands[state.activePosition];
  const finalDiscard = hand.find(card => card.id === finalDiscardId);
  if (!finalDiscard) throw new Error("Choose a card from your hand to close.");
  const remaining = hand.filter(card => card.id !== finalDiscardId);
  if (remaining.length !== 0) throw new Error("All other cards must be played before closing.");
  if (!canClose({ hasPozzetto: state.takenPozzetto[team], melds: state.melds[team], finalDiscard })) throw new Error("Closing requires a reserve, a burraco, and a non-wild final discard.");
  return { ...state, phase: "complete", hands: { ...state.hands, [state.activePosition]: [] }, discardPile: [...state.discardPile, finalDiscard] };
}

export function createDemoState(): ClassicPairsState {
  const state = createClassicPairsState(() => .42);
  const hand = state.hands.north;
  const deck = createDeck();
  const demoCards = [deck.find(card => card.id === "1-3-clubs")!, deck.find(card => card.id === "1-4-clubs")!, deck.find(card => card.id === "1-5-clubs")!];
  return { ...state, hands: { ...state.hands, north: [...demoCards, ...hand.filter(card => !demoCards.some(demo => demo.id === card.id)).slice(0, 8)] } };
}

export const cardDisplay = (card: Card) => ({ label: card.rank === "joker" ? "★" : card.rank, suit: card.suit ? ({ clubs: "♣", diamonds: "♦", hearts: "♥", spades: "♠" }[card.suit]) : "", red: card.suit === "diamonds" || card.suit === "hearts" });

export const allRanks = ranks;
