import type { GameState } from './state';

/**
 * Canonical serialization of GameState into a compact byte array.
 *
 * Layout:
 *   [4 bytes] foundations (one byte per suit count)
 *   For each of 7 tableau columns:
 *     [1 byte] faceUpCount
 *     [1 byte] card count
 *     [N bytes] cards (bottom to top)
 *   [1 byte] waste count
 *   [N bytes] waste cards (bottom to top)
 *   [1 byte] stock count
 *   [N bytes] stock cards (bottom to top)
 *
 * Max size: 4 + 7*(2+20) + 1+24 + 1+24 = 4 + 154 + 50 = 208 (generous bound)
 * In practice: ~70 bytes.
 */

const BUFFER_SIZE = 208;
const serializationBuffer = new Uint8Array(BUFFER_SIZE);

export function serializeState(state: GameState): { buffer: Uint8Array; length: number } {
  const buf = serializationBuffer;
  let offset = 0;

  // Foundations
  buf[offset++] = state.foundations[0];
  buf[offset++] = state.foundations[1];
  buf[offset++] = state.foundations[2];
  buf[offset++] = state.foundations[3];

  // Tableau
  for (let i = 0; i < 7; i++) {
    const col = state.tableau[i];
    buf[offset++] = col.faceUpCount;
    buf[offset++] = col.cards.length;
    for (let j = 0; j < col.cards.length; j++) {
      buf[offset++] = col.cards[j];
    }
  }

  // Waste
  buf[offset++] = state.waste.length;
  for (let j = 0; j < state.waste.length; j++) {
    buf[offset++] = state.waste[j];
  }

  // Stock
  buf[offset++] = state.stock.length;
  for (let j = 0; j < state.stock.length; j++) {
    buf[offset++] = state.stock[j];
  }

  return { buffer: buf, length: offset };
}

/**
 * Synchronous hash using a simple but effective string-based approach.
 * Used as a fallback and for testing. For production, use xxhash-wasm.
 */
export function hashStateSync(state: GameState): string {
  const { buffer, length } = serializeState(state);
  // Convert to hex string as a simple hash key
  let hex = '';
  for (let i = 0; i < length; i++) {
    hex += buffer[i].toString(16).padStart(2, '0');
  }
  return hex;
}

// ── xxHash-wasm async variant ───────────────────────────────────────

export type Hasher = {
  h64Raw: (data: Uint8Array) => bigint;
};

let hasherInstance: Hasher | null = null;

export async function initHasher(): Promise<Hasher> {
  if (hasherInstance) return hasherInstance;
  const xxhash = await import('xxhash-wasm');
  const instance = await xxhash.default();
  hasherInstance = instance;
  return instance;
}

export function hashState(state: GameState, hasher: Hasher): bigint {
  const { buffer, length } = serializeState(state);
  return hasher.h64Raw(buffer.subarray(0, length));
}
