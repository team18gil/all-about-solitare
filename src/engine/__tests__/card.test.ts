import { describe, it, expect } from 'vitest';
import {
  suit,
  rank,
  makeCard,
  isRed,
  isBlack,
  oppositeColor,
  cardName,
  fullDeck,
  DECK_SIZE,
} from '../card';

describe('card', () => {
  it('suit and rank extract correctly', () => {
    // Card 0 = Clubs Ace
    expect(suit(0)).toBe(0);
    expect(rank(0)).toBe(0);

    // Card 12 = Clubs King
    expect(suit(12)).toBe(0);
    expect(rank(12)).toBe(12);

    // Card 13 = Diamonds Ace
    expect(suit(13)).toBe(1);
    expect(rank(13)).toBe(0);

    // Card 51 = Spades King
    expect(suit(51)).toBe(3);
    expect(rank(51)).toBe(12);
  });

  it('makeCard is inverse of suit/rank', () => {
    for (let id = 0; id < DECK_SIZE; id++) {
      expect(makeCard(suit(id), rank(id))).toBe(id);
    }
  });

  it('color detection works', () => {
    // Clubs (0) = black
    expect(isBlack(0)).toBe(true);
    expect(isRed(0)).toBe(false);

    // Diamonds (1) = red
    expect(isRed(13)).toBe(true);
    expect(isBlack(13)).toBe(false);

    // Hearts (2) = red
    expect(isRed(26)).toBe(true);

    // Spades (3) = black
    expect(isBlack(39)).toBe(true);
  });

  it('oppositeColor detects opposite colors', () => {
    const clubsAce = 0; // black
    const diamondsAce = 13; // red
    const heartsAce = 26; // red
    const spadesAce = 39; // black

    expect(oppositeColor(clubsAce, diamondsAce)).toBe(true);
    expect(oppositeColor(clubsAce, heartsAce)).toBe(true);
    expect(oppositeColor(clubsAce, spadesAce)).toBe(false);
    expect(oppositeColor(diamondsAce, heartsAce)).toBe(false);
  });

  it('cardName formats correctly', () => {
    expect(cardName(0)).toBe('A♣');
    expect(cardName(12)).toBe('K♣');
    expect(cardName(13)).toBe('A♦');
    expect(cardName(21)).toBe('9♦');
    expect(cardName(36)).toBe('J♥');
    expect(cardName(51)).toBe('K♠');
  });

  it('fullDeck returns 52 unique cards', () => {
    const deck = fullDeck();
    expect(deck.length).toBe(52);
    expect(new Set(deck).size).toBe(52);
    expect(deck[0]).toBe(0);
    expect(deck[51]).toBe(51);
  });
});
