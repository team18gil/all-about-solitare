import { describe, it, expect } from 'vitest';
import { shuffleDeck } from '../deal';

describe('shuffleDeck', () => {
  it('returns 52 unique cards', () => {
    const deck = shuffleDeck(42);
    expect(deck.length).toBe(52);
    expect(new Set(deck).size).toBe(52);
  });

  it('is deterministic for the same seed', () => {
    const a = shuffleDeck(123);
    const b = shuffleDeck(123);
    expect(a).toEqual(b);
  });

  it('produces different decks for different seeds', () => {
    const a = shuffleDeck(1);
    const b = shuffleDeck(2);
    // Extremely unlikely to be equal
    expect(a).not.toEqual(b);
  });

  it('actually shuffles (not identity)', () => {
    const deck = shuffleDeck(999);
    const sorted = Array.from({ length: 52 }, (_, i) => i);
    expect(deck).not.toEqual(sorted);
  });
});
