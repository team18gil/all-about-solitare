import { suit } from './card';
import type { GameState, TableauColumn } from './state';
import type { Move } from './moves';

/**
 * Pure state transition: apply a move to a state, return a new state.
 * Does NOT validate the move — caller must ensure it's legal.
 */
export function applyMove(state: GameState, move: Move): GameState {
  switch (move.type) {
    case 'DRAW':
      return applyDraw(state);
    case 'RECYCLE':
      return applyRecycle(state);
    case 'WASTE_TO_TABLEAU':
      return applyWasteToTableau(state, move.toColumn);
    case 'WASTE_TO_FOUNDATION':
      return applyWasteToFoundation(state);
    case 'TABLEAU_TO_FOUNDATION':
      return applyTableauToFoundation(state, move.fromColumn);
    case 'TABLEAU_TO_TABLEAU':
      return applyTableauToTableau(
        state,
        move.fromColumn,
        move.toColumn,
        move.count,
      );
  }
}

// ── Helpers ─────────────────────────────────────────────────────────

function replaceTableauColumn(
  state: GameState,
  index: number,
  col: TableauColumn,
): readonly TableauColumn[] {
  const tableau = [...state.tableau];
  tableau[index] = col;
  return tableau;
}

function replaceFoundation(
  state: GameState,
  suitIndex: number,
  count: number,
): readonly [number, number, number, number] {
  const foundations = [...state.foundations] as [number, number, number, number];
  foundations[suitIndex] = count;
  return foundations;
}

/**
 * After removing the top card from a tableau column,
 * flip the new top card face-up if needed.
 */
function removeTopAndFlip(col: TableauColumn): TableauColumn {
  const newCards = col.cards.slice(0, -1);
  if (newCards.length === 0) {
    return { cards: [], faceUpCount: 0 };
  }
  // If we removed the only face-up card, flip the new top
  const newFaceUp = col.faceUpCount > 1 ? col.faceUpCount - 1 : 1;
  return { cards: newCards, faceUpCount: newFaceUp };
}

// ── Move implementations ────────────────────────────────────────────

function applyDraw(state: GameState): GameState {
  const card = state.stock[state.stock.length - 1];
  return {
    ...state,
    stock: state.stock.slice(0, -1),
    waste: [...state.waste, card],
  };
}

function applyRecycle(state: GameState): GameState {
  // Flip waste back to stock: waste bottom becomes stock top
  return {
    ...state,
    stock: [...state.waste].reverse(),
    waste: [],
  };
}

function applyWasteToTableau(state: GameState, toColumn: number): GameState {
  const card = state.waste[state.waste.length - 1];
  const targetCol = state.tableau[toColumn];
  const newCol: TableauColumn = {
    cards: [...targetCol.cards, card],
    faceUpCount: targetCol.faceUpCount + 1,
  };
  return {
    ...state,
    waste: state.waste.slice(0, -1),
    tableau: replaceTableauColumn(state, toColumn, newCol),
  };
}

function applyWasteToFoundation(state: GameState): GameState {
  const card = state.waste[state.waste.length - 1];
  const s = suit(card);
  return {
    ...state,
    waste: state.waste.slice(0, -1),
    foundations: replaceFoundation(state, s, state.foundations[s] + 1),
  };
}

function applyTableauToFoundation(
  state: GameState,
  fromColumn: number,
): GameState {
  const col = state.tableau[fromColumn];
  const card = col.cards[col.cards.length - 1];
  const s = suit(card);
  return {
    ...state,
    tableau: replaceTableauColumn(state, fromColumn, removeTopAndFlip(col)),
    foundations: replaceFoundation(state, s, state.foundations[s] + 1),
  };
}

function applyTableauToTableau(
  state: GameState,
  fromColumn: number,
  toColumn: number,
  count: number,
): GameState {
  const fromCol = state.tableau[fromColumn];
  const toCol = state.tableau[toColumn];

  const moveStart = fromCol.cards.length - count;
  const movedCards = fromCol.cards.slice(moveStart);
  const remainCards = fromCol.cards.slice(0, moveStart);

  // New source column
  let newFromFaceUp = fromCol.faceUpCount - count;
  if (remainCards.length > 0 && newFromFaceUp <= 0) {
    newFromFaceUp = 1; // flip the new top card
  } else if (remainCards.length === 0) {
    newFromFaceUp = 0;
  }
  const newFromCol: TableauColumn = {
    cards: remainCards,
    faceUpCount: newFromFaceUp,
  };

  // New target column
  const newToCol: TableauColumn = {
    cards: [...toCol.cards, ...movedCards],
    faceUpCount: toCol.faceUpCount + count,
  };

  let tableau = replaceTableauColumn(state, fromColumn, newFromCol);
  // replaceTableauColumn returns a new array, need to replace again on that
  const tableau2 = [...tableau];
  tableau2[toColumn] = newToCol;

  return {
    ...state,
    tableau: tableau2,
  };
}
