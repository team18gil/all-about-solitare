import { type CardId, rank, suit, oppositeColor } from './card';
import {
  type GameState,
  type TableauColumn,
  tableauTop,
  faceUpCards,
  wasteTop,
  foundationNextRank,
} from './state';

// ── Move types ──────────────────────────────────────────────────────

export type Move =
  | { readonly type: 'DRAW' }
  | { readonly type: 'RECYCLE' }
  | { readonly type: 'WASTE_TO_TABLEAU'; readonly toColumn: number }
  | { readonly type: 'WASTE_TO_FOUNDATION' }
  | { readonly type: 'TABLEAU_TO_FOUNDATION'; readonly fromColumn: number }
  | {
      readonly type: 'TABLEAU_TO_TABLEAU';
      readonly fromColumn: number;
      readonly toColumn: number;
      readonly count: number;
    };

// ── Helpers ─────────────────────────────────────────────────────────

/** Can `card` be placed on top of a tableau column? */
function canPlaceOnTableau(card: CardId, col: TableauColumn): boolean {
  if (col.cards.length === 0) {
    // Only Kings can go on empty columns
    return rank(card) === 12;
  }
  const top = col.cards[col.cards.length - 1];
  return oppositeColor(card, top) && rank(card) === rank(top) - 1;
}

/** Can `card` be placed on its foundation? */
function canPlaceOnFoundation(card: CardId, state: GameState): boolean {
  const s = suit(card);
  const needed = foundationNextRank(state, s);
  return needed !== undefined && rank(card) === needed;
}

// ── Legal move enumeration ──────────────────────────────────────────

export function legalMoves(state: GameState): Move[] {
  const moves: Move[] = [];

  // 1. DRAW: draw from stock to waste
  if (state.stock.length > 0) {
    moves.push({ type: 'DRAW' });
  }

  // 2. RECYCLE: flip waste back to stock (only when stock is empty)
  if (state.stock.length === 0 && state.waste.length > 0) {
    moves.push({ type: 'RECYCLE' });
  }

  // 3. WASTE_TO_TABLEAU: waste top to any valid tableau column
  const wTop = wasteTop(state);
  if (wTop !== undefined) {
    for (let col = 0; col < 7; col++) {
      if (canPlaceOnTableau(wTop, state.tableau[col])) {
        moves.push({ type: 'WASTE_TO_TABLEAU', toColumn: col });
      }
    }

    // 4. WASTE_TO_FOUNDATION
    if (canPlaceOnFoundation(wTop, state)) {
      moves.push({ type: 'WASTE_TO_FOUNDATION' });
    }
  }

  // 5. TABLEAU_TO_FOUNDATION: top of each tableau column to its foundation
  for (let col = 0; col < 7; col++) {
    const top = tableauTop(state.tableau[col]);
    if (top !== undefined && canPlaceOnFoundation(top, state)) {
      moves.push({ type: 'TABLEAU_TO_FOUNDATION', fromColumn: col });
    }
  }

  // 6. TABLEAU_TO_TABLEAU: move a run of face-up cards between columns
  for (let from = 0; from < 7; from++) {
    const faceUp = faceUpCards(state.tableau[from]);
    if (faceUp.length === 0) continue;

    for (let count = 1; count <= faceUp.length; count++) {
      // The bottom card of the run we're moving
      const bottomCard = faceUp[faceUp.length - count];

      for (let to = 0; to < 7; to++) {
        if (to === from) continue;
        if (canPlaceOnTableau(bottomCard, state.tableau[to])) {
          // Skip no-op: moving entire face-up stack from one column to empty column
          // (King on empty → another empty column is pointless unless it reveals a face-down card)
          if (
            count === faceUp.length &&
            count === state.tableau[from].cards.length &&
            state.tableau[to].cards.length === 0
          ) {
            continue;
          }
          moves.push({
            type: 'TABLEAU_TO_TABLEAU',
            fromColumn: from,
            toColumn: to,
            count,
          });
        }
      }
    }
  }

  return moves;
}
