import { describe, it, expect } from 'vitest';
import { applyMove } from '../apply';
import { legalMoves } from '../moves';
import { createInitialState, totalCards, isWin, type GameState } from '../state';
import { makeCard } from '../card';

describe('applyMove', () => {
  it('DRAW moves top of stock to waste', () => {
    const state = createInitialState(42);
    const stockTop = state.stock[state.stock.length - 1];
    const next = applyMove(state, { type: 'DRAW' });

    expect(next.stock.length).toBe(state.stock.length - 1);
    expect(next.waste.length).toBe(1);
    expect(next.waste[0]).toBe(stockTop);
    expect(totalCards(next)).toBe(52);
  });

  it('RECYCLE flips waste back to stock', () => {
    const state: GameState = {
      tableau: Array.from({ length: 7 }, () => ({ cards: [], faceUpCount: 0 })),
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [10, 20, 30],
    };
    const next = applyMove(state, { type: 'RECYCLE' });

    expect(next.waste.length).toBe(0);
    expect(next.stock.length).toBe(3);
    // Stock should be reversed waste: top of stock = first of waste
    expect(next.stock[next.stock.length - 1]).toBe(10);
    expect(next.stock[0]).toBe(30);
  });

  it('WASTE_TO_TABLEAU moves card to tableau', () => {
    // Waste: 4♦ (makeCard(1,3) = 16), Col 0: 5♣ (makeCard(0,4) = 4)
    const state: GameState = {
      tableau: [
        { cards: [makeCard(0, 4)], faceUpCount: 1 },
        ...Array.from({ length: 6 }, () => ({ cards: [] as number[], faceUpCount: 0 })),
      ],
      foundations: [0, 0, 0, 0],
      stock: [10],
      waste: [makeCard(1, 3)],
    };
    const next = applyMove(state, { type: 'WASTE_TO_TABLEAU', toColumn: 0 });

    expect(next.waste.length).toBe(0);
    expect(next.tableau[0].cards.length).toBe(2);
    expect(next.tableau[0].cards[1]).toBe(makeCard(1, 3));
    expect(next.tableau[0].faceUpCount).toBe(2);
  });

  it('WASTE_TO_FOUNDATION moves card to foundation', () => {
    // Waste: A♣ (card 0)
    const state: GameState = {
      tableau: Array.from({ length: 7 }, () => ({ cards: [], faceUpCount: 0 })),
      foundations: [0, 0, 0, 0],
      stock: [10],
      waste: [0], // A♣
    };
    const next = applyMove(state, { type: 'WASTE_TO_FOUNDATION' });

    expect(next.waste.length).toBe(0);
    expect(next.foundations[0]).toBe(1); // Clubs now has Ace
  });

  it('TABLEAU_TO_FOUNDATION moves card and flips', () => {
    // Col 0: facedown card + A♠ (card 39) face-up
    const state: GameState = {
      tableau: [
        { cards: [10, makeCard(3, 0)], faceUpCount: 1 }, // ?, A♠
        ...Array.from({ length: 6 }, () => ({ cards: [] as number[], faceUpCount: 0 })),
      ],
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [],
    };
    const next = applyMove(state, {
      type: 'TABLEAU_TO_FOUNDATION',
      fromColumn: 0,
    });

    expect(next.foundations[3]).toBe(1); // Spades has Ace
    expect(next.tableau[0].cards.length).toBe(1);
    expect(next.tableau[0].faceUpCount).toBe(1); // Flipped the face-down card
  });

  it('TABLEAU_TO_TABLEAU moves cards between columns', () => {
    // Col 0: facedown + 5♣ + 4♦ (2 face-up)
    // Col 1: 6♦ face-up
    // Move 2 cards (5♣, 4♦) from col 0 to col 1
    const state: GameState = {
      tableau: [
        { cards: [makeCard(2, 10), makeCard(0, 4), makeCard(1, 3)], faceUpCount: 2 },
        { cards: [makeCard(1, 5)], faceUpCount: 1 },
        ...Array.from({ length: 5 }, () => ({ cards: [] as number[], faceUpCount: 0 })),
      ],
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [],
    };
    const next = applyMove(state, {
      type: 'TABLEAU_TO_TABLEAU',
      fromColumn: 0,
      toColumn: 1,
      count: 2,
    });

    expect(next.tableau[0].cards.length).toBe(1); // Only the face-down card
    expect(next.tableau[0].faceUpCount).toBe(1); // Flipped
    expect(next.tableau[1].cards.length).toBe(3);
    expect(next.tableau[1].faceUpCount).toBe(3);
    expect(next.tableau[1].cards[1]).toBe(makeCard(0, 4)); // 5♣
    expect(next.tableau[1].cards[2]).toBe(makeCard(1, 3)); // 4♦
  });

  it('preserves 52 cards after any legal move', () => {
    let state = createInitialState(42);
    // Play 20 random legal moves
    for (let i = 0; i < 20; i++) {
      const moves = legalMoves(state);
      if (moves.length === 0) break;
      const move = moves[i % moves.length];
      state = applyMove(state, move);
      expect(totalCards(state)).toBe(52);
    }
  });

  it('does not mutate the original state', () => {
    const state = createInitialState(42);
    const originalStock = [...state.stock];
    const originalWaste = [...state.waste];

    applyMove(state, { type: 'DRAW' });

    expect(state.stock).toEqual(originalStock);
    expect(state.waste).toEqual(originalWaste);
  });
});
