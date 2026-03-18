/**
 * Card representation: a single uint8 (0-51).
 * card = suit * 13 + rank
 *
 * Suits: 0=Clubs, 1=Diamonds, 2=Hearts, 3=Spades
 * Ranks: 0=Ace, 1=Two, ..., 12=King
 */

export type CardId = number;

export const SUITS = [0, 1, 2, 3] as const;
export const RANKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export type Suit = (typeof SUITS)[number];
export type Rank = (typeof RANKS)[number];

export const SUIT_SYMBOLS = ['\u2663', '\u2666', '\u2665', '\u2660'] as const; // ♣ ♦ ♥ ♠
export const SUIT_NAMES = ['Clubs', 'Diamonds', 'Hearts', 'Spades'] as const;
export const RANK_NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

export const DECK_SIZE = 52;

export function suit(card: CardId): Suit {
  return ((card / 13) | 0) as Suit;
}

export function rank(card: CardId): Rank {
  return (card % 13) as Rank;
}

export function makeCard(s: Suit, r: Rank): CardId {
  return s * 13 + r;
}

export function isRed(card: CardId): boolean {
  const s = suit(card);
  return s === 1 || s === 2; // Diamonds or Hearts
}

export function isBlack(card: CardId): boolean {
  return !isRed(card);
}

export function oppositeColor(a: CardId, b: CardId): boolean {
  return isRed(a) !== isRed(b);
}

export function cardName(card: CardId): string {
  return `${RANK_NAMES[rank(card)]}${SUIT_SYMBOLS[suit(card)]}`;
}

/** Generate full sorted deck [0, 1, 2, ..., 51] */
export function fullDeck(): CardId[] {
  return Array.from({ length: DECK_SIZE }, (_, i) => i);
}
