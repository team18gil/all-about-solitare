import { describe, it, expect } from 'vitest';
import { hashStateSync, serializeState } from '../hash';
import { createInitialState } from '../state';
import { applyMove } from '../apply';

describe('hash', () => {
  it('same state produces same hash', () => {
    const a = createInitialState(42);
    const b = createInitialState(42);
    expect(hashStateSync(a)).toBe(hashStateSync(b));
  });

  it('different seeds produce different hashes', () => {
    const a = createInitialState(42);
    const b = createInitialState(43);
    expect(hashStateSync(a)).not.toBe(hashStateSync(b));
  });

  it('hash changes after a move', () => {
    const state = createInitialState(42);
    const next = applyMove(state, { type: 'DRAW' });
    expect(hashStateSync(state)).not.toBe(hashStateSync(next));
  });

  it('serialization is deterministic', () => {
    const state = createInitialState(42);
    const a = serializeState(state);
    const b = serializeState(state);
    const bytesA = Array.from(a.buffer.subarray(0, a.length));
    const bytesB = Array.from(b.buffer.subarray(0, b.length));
    expect(bytesA).toEqual(bytesB);
  });

  it('serialization length is reasonable', () => {
    const state = createInitialState(42);
    const { length } = serializeState(state);
    // 4 (foundations) + 7*(2+col_cards) + 1+waste + 1+stock
    // = 4 + 7*2 + 28 + 1 + 0 + 1 + 24 = 72
    expect(length).toBeGreaterThan(50);
    expect(length).toBeLessThan(120);
  });
});
