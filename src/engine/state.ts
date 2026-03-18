import { type CardId, DECK_SIZE, suit } from './card';
import { shuffleDeck } from './deal';

export interface TableauColumn {
  readonly cards: readonly CardId[];
  readonly faceUpCount: number;
}

export interface GameState {
  readonly tableau: readonly TableauColumn[];
  /** Cards built per suit. foundations[suitIndex] = count (0-13). */
  readonly foundations: readonly [number, number, number, number];
  /** Remaining draw pile, top = last element. */
  readonly stock: readonly CardId[];
  /** Drawn cards, top = last element. */
  readonly waste: readonly CardId[];
}

/**
 * Create initial Klondike deal from a seed.
 *
 * Layout:
 *   Column 0: 1 card (1 face-up)
 *   Column 1: 2 cards (1 face-up)
 *   ...
 *   Column 6: 7 cards (1 face-up)
 *   Remaining 24 cards go to stock.
 */
export function createInitialState(seed: number): GameState {
  const deck = shuffleDeck(seed);
  let cursor = 0;

  const tableau: TableauColumn[] = [];
  for (let col = 0; col < 7; col++) {
    const count = col + 1;
    const cards = deck.slice(cursor, cursor + count);
    cursor += count;
    tableau.push({ cards, faceUpCount: 1 });
  }

  // Remaining cards go to stock (reversed so first drawn = deck[cursor])
  const stock = deck.slice(cursor).reverse();

  return {
    tableau,
    foundations: [0, 0, 0, 0],
    stock,
    waste: [],
  };
}

/** Check if the game is won (all foundations at 13). */
export function isWin(state: GameState): boolean {
  return state.foundations.every((count) => count === 13);
}

/** Count total cards across all zones (should always be 52). */
export function totalCards(state: GameState): number {
  let count = 0;
  for (const col of state.tableau) count += col.cards.length;
  for (const f of state.foundations) count += f;
  count += state.stock.length;
  count += state.waste.length;
  return count;
}

/** Get the top face-up card of a tableau column, or undefined if empty. */
export function tableauTop(col: TableauColumn): CardId | undefined {
  return col.cards.length > 0 ? col.cards[col.cards.length - 1] : undefined;
}

/** Get the face-up portion of a tableau column. */
export function faceUpCards(col: TableauColumn): readonly CardId[] {
  if (col.faceUpCount === 0) return [];
  return col.cards.slice(col.cards.length - col.faceUpCount);
}

/** Get the top card of waste, or undefined. */
export function wasteTop(state: GameState): CardId | undefined {
  return state.waste.length > 0
    ? state.waste[state.waste.length - 1]
    : undefined;
}

/**
 * Get the card that should be placed next on a foundation pile.
 * Returns the rank needed (0=Ace, 1=Two, ..., 12=King) or undefined if full.
 */
export function foundationNextRank(
  state: GameState,
  suitIndex: number,
): number | undefined {
  const count = state.foundations[suitIndex];
  return count < 13 ? count : undefined;
}
