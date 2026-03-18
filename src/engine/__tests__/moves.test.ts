import { describe, it, expect } from 'vitest';
import { legalMoves, type Move } from '../moves';
import { createInitialState, type GameState, type TableauColumn } from '../state';
import { makeCard } from '../card';

describe('legalMoves', () => {
  it('initial state has DRAW available', () => {
    const state = createInitialState(42);
    const moves = legalMoves(state);
    const drawMoves = moves.filter((m) => m.type === 'DRAW');
    expect(drawMoves.length).toBe(1);
  });

  it('initial state has no RECYCLE', () => {
    const state = createInitialState(42);
    const moves = legalMoves(state);
    expect(moves.some((m) => m.type === 'RECYCLE')).toBe(false);
  });

  it('initial state has no waste moves', () => {
    const state = createInitialState(42);
    const moves = legalMoves(state);
    expect(moves.some((m) => m.type === 'WASTE_TO_TABLEAU')).toBe(false);
    expect(moves.some((m) => m.type === 'WASTE_TO_FOUNDATION')).toBe(false);
  });

  it('RECYCLE available when stock empty and waste non-empty', () => {
    const state: GameState = {
      tableau: Array.from({ length: 7 }, () => ({ cards: [], faceUpCount: 0 })),
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [0, 1, 2],
    };
    const moves = legalMoves(state);
    expect(moves.some((m) => m.type === 'RECYCLE')).toBe(true);
    expect(moves.some((m) => m.type === 'DRAW')).toBe(false);
  });

  it('WASTE_TO_FOUNDATION when waste top is an Ace', () => {
    // Waste top = Ace of Clubs (card 0), foundation clubs = 0
    const state: GameState = {
      tableau: Array.from({ length: 7 }, () => ({ cards: [], faceUpCount: 0 })),
      foundations: [0, 0, 0, 0],
      stock: [10, 11, 12],
      waste: [0], // A♣
    };
    const moves = legalMoves(state);
    expect(moves.some((m) => m.type === 'WASTE_TO_FOUNDATION')).toBe(true);
  });

  it('TABLEAU_TO_FOUNDATION when tableau top matches', () => {
    // Column 0 has A♣ face-up
    const state: GameState = {
      tableau: [
        { cards: [0], faceUpCount: 1 }, // A♣
        ...Array.from({ length: 6 }, () => ({ cards: [] as number[], faceUpCount: 0 })),
      ],
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [],
    };
    const moves = legalMoves(state);
    expect(
      moves.some(
        (m) => m.type === 'TABLEAU_TO_FOUNDATION' && m.fromColumn === 0,
      ),
    ).toBe(true);
  });

  it('TABLEAU_TO_TABLEAU: can move red card onto black card of rank+1', () => {
    // Col 0: 5♣ (card 4, black) face-up
    // Col 1: 4♦ (card 16, red) face-up — should be able to move onto 5♣
    const state: GameState = {
      tableau: [
        { cards: [makeCard(0, 4)], faceUpCount: 1 }, // 5♣
        { cards: [makeCard(1, 3)], faceUpCount: 1 }, // 4♦
        ...Array.from({ length: 5 }, () => ({ cards: [] as number[], faceUpCount: 0 })),
      ],
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [],
    };
    const moves = legalMoves(state);
    const t2tMoves = moves.filter(
      (m) =>
        m.type === 'TABLEAU_TO_TABLEAU' &&
        m.fromColumn === 1 &&
        m.toColumn === 0,
    );
    expect(t2tMoves.length).toBe(1);
  });

  it('only Kings can go to empty tableau columns', () => {
    // Col 0 empty, Col 1 has 3♦ face-up, Col 2 has face-down + K♠ face-up
    const state: GameState = {
      tableau: [
        { cards: [], faceUpCount: 0 },
        { cards: [makeCard(1, 2)], faceUpCount: 1 }, // 3♦
        { cards: [5, makeCard(3, 12)], faceUpCount: 1 }, // ?, K♠ — has face-down card to reveal
        ...Array.from({ length: 4 }, () => ({ cards: [] as number[], faceUpCount: 0 })),
      ],
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [],
    };
    const moves = legalMoves(state);
    // 3♦ cannot go to empty column (not a King)
    expect(
      moves.some(
        (m) =>
          m.type === 'TABLEAU_TO_TABLEAU' &&
          m.fromColumn === 1 &&
          m.toColumn === 0,
      ),
    ).toBe(false);

    // K♠ can go to empty column
    expect(
      moves.some(
        (m) =>
          m.type === 'TABLEAU_TO_TABLEAU' &&
          m.fromColumn === 2 &&
          m.toColumn === 0,
      ),
    ).toBe(true);
  });

  it('skips no-op King moves between empty columns', () => {
    // Col 0: K♠ (only card, face-up), Col 1-6: empty
    // Moving K♠ from col 0 to empty col 1 is pointless (no face-down revealed)
    const state: GameState = {
      tableau: [
        { cards: [makeCard(3, 12)], faceUpCount: 1 },
        ...Array.from({ length: 6 }, () => ({ cards: [] as number[], faceUpCount: 0 })),
      ],
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [],
    };
    const moves = legalMoves(state);
    const kingMoves = moves.filter(
      (m) => m.type === 'TABLEAU_TO_TABLEAU' && m.fromColumn === 0,
    );
    expect(kingMoves.length).toBe(0);
  });

  it('allows multi-card tableau moves', () => {
    // Col 0: face-down card + 5♣ + 4♦ (2 face-up)
    // Col 1: 6♦ face-up
    // Should allow moving just 4♦ or the pair 5♣+4♦
    const state: GameState = {
      tableau: [
        { cards: [makeCard(2, 10), makeCard(0, 4), makeCard(1, 3)], faceUpCount: 2 }, // ?, 5♣, 4♦
        { cards: [makeCard(1, 5)], faceUpCount: 1 }, // 6♦
        ...Array.from({ length: 5 }, () => ({ cards: [] as number[], faceUpCount: 0 })),
      ],
      foundations: [0, 0, 0, 0],
      stock: [],
      waste: [],
    };
    const moves = legalMoves(state);
    // 4♦ (red) can go on 5♣ (black)? No, 5♣ is in same column.
    // 4♦ cannot go on 6♦ (same color).
    // But 5♣ (black, rank 4) can go on 6♦ (red, rank 5): yes, opposite color, rank-1
    const multiMove = moves.filter(
      (m) =>
        m.type === 'TABLEAU_TO_TABLEAU' &&
        m.fromColumn === 0 &&
        m.toColumn === 1 &&
        m.count === 2,
    );
    expect(multiMove.length).toBe(1);
  });
});
