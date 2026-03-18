import { describe, it, expect } from 'vitest';
import { createInitialState, isWin, totalCards } from '../state';

describe('createInitialState', () => {
  it('deals 28 cards to tableau, 24 to stock', () => {
    const state = createInitialState(42);

    // Tableau: 1+2+3+4+5+6+7 = 28 cards
    let tableauCards = 0;
    for (const col of state.tableau) {
      tableauCards += col.cards.length;
    }
    expect(tableauCards).toBe(28);

    // Stock: 52 - 28 = 24 cards
    expect(state.stock.length).toBe(24);

    // Waste: empty
    expect(state.waste.length).toBe(0);

    // Foundations: all empty
    expect(state.foundations).toEqual([0, 0, 0, 0]);
  });

  it('tableau columns have correct sizes', () => {
    const state = createInitialState(42);
    for (let i = 0; i < 7; i++) {
      expect(state.tableau[i].cards.length).toBe(i + 1);
      expect(state.tableau[i].faceUpCount).toBe(1);
    }
  });

  it('all 52 cards are present exactly once', () => {
    const state = createInitialState(42);
    const allCards: number[] = [];
    for (const col of state.tableau) {
      allCards.push(...col.cards);
    }
    allCards.push(...state.stock);
    allCards.push(...state.waste);
    // Foundation cards
    for (let s = 0; s < 4; s++) {
      for (let r = 0; r < state.foundations[s]; r++) {
        allCards.push(s * 13 + r);
      }
    }
    expect(allCards.length).toBe(52);
    expect(new Set(allCards).size).toBe(52);
  });

  it('totalCards returns 52', () => {
    const state = createInitialState(42);
    expect(totalCards(state)).toBe(52);
  });

  it('isWin returns false for initial state', () => {
    const state = createInitialState(42);
    expect(isWin(state)).toBe(false);
  });

  it('isWin returns true when all foundations are 13', () => {
    const state = createInitialState(42);
    const winState = {
      ...state,
      foundations: [13, 13, 13, 13] as [number, number, number, number],
      tableau: Array.from({ length: 7 }, () => ({ cards: [], faceUpCount: 0 })),
      stock: [],
      waste: [],
    };
    expect(isWin(winState)).toBe(true);
  });

  it('is deterministic for the same seed', () => {
    const a = createInitialState(42);
    const b = createInitialState(42);
    expect(a).toEqual(b);
  });
});
