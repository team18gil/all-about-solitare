import { createSignal, batch } from 'solid-js';
import { type GameState, createInitialState } from '../engine/state';
import { type Move, legalMoves } from '../engine/moves';
import { applyMove } from '../engine/apply';

export interface HistoryEntry {
  state: GameState;
  move: Move;
  /** Branches forked from this point: [branchName, entries[]] */
  branches?: { move: Move; entries: HistoryEntry[] }[];
}

const [state, setState] = createSignal<GameState>(createInitialState(Date.now()));
const [history, setHistory] = createSignal<HistoryEntry[]>([]);
const [historyIndex, setHistoryIndex] = createSignal(-1);
const [seed, setSeed] = createSignal(Date.now());
const [initialState, setInitialState] = createSignal<GameState>(createInitialState(Date.now()));

export function getState() { return state(); }
export function getMoves() { return legalMoves(state()); }
export function getSeed() { return seed(); }
export function getHistory() { return history(); }
export function getHistoryIndex() { return historyIndex(); }
export function getInitialState() { return initialState(); }

export function executeMove(move: Move) {
  const current = state();
  const next = applyMove(current, move);

  batch(() => {
    const idx = historyIndex();
    const hist = history();
    const truncated = idx < hist.length - 1 ? hist.slice(0, idx + 1) : [...hist];

    truncated.push({ state: current, move });
    setHistory(truncated);
    setHistoryIndex(truncated.length - 1);
    setState(next);
  });
}

export function undo() {
  const idx = historyIndex();
  if (idx < 0) return;
  batch(() => {
    setState(history()[idx].state);
    setHistoryIndex(idx - 1);
  });
}

export function redo() {
  const idx = historyIndex();
  const hist = history();
  if (idx >= hist.length - 1) return;
  batch(() => {
    const entry = hist[idx + 1];
    setState(applyMove(entry.state, entry.move));
    setHistoryIndex(idx + 1);
  });
}

/** Jump to a specific point in history. -1 = initial state. */
export function jumpTo(targetIndex: number) {
  const hist = history();
  if (targetIndex < -1 || targetIndex >= hist.length) return;

  batch(() => {
    if (targetIndex === -1) {
      setState(initialState());
    } else {
      setState(applyMove(hist[targetIndex].state, hist[targetIndex].move));
    }
    setHistoryIndex(targetIndex);
  });
}

/** Replay a sequence of moves from current state (for win path playback). */
export function executeMoveSequence(moves: Move[], delayMs = 300): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    function step() {
      if (i >= moves.length) { resolve(); return; }
      executeMove(moves[i]);
      i++;
      setTimeout(step, delayMs);
    }
    step();
  });
}

export function canUndo() { return historyIndex() >= 0; }
export function canRedo() { return historyIndex() < history().length - 1; }

export function newGame(newSeed?: number) {
  const s = newSeed ?? Date.now();
  const init = createInitialState(s);
  batch(() => {
    setSeed(s);
    setInitialState(init);
    setState(init);
    setHistory([]);
    setHistoryIndex(-1);
  });
}
