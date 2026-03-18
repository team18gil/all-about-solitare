import type { GameState } from '../engine/state';
import type { MainToWorkerMessage, WorkerToMainMessage } from '../types/messages';
import type { ExplorationBudget } from '../solver/budget';
import {
  updateProgress,
  updateSummary,
  updateWinPath,
  resetExplorer,
  setExplorerExploring,
  addGraphNodes,
  setRootHash,
} from './explorerStore';
import { hashStateSync } from '../engine/hash';

let worker: Worker | null = null;

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(
      new URL('../solver/worker.ts', import.meta.url),
      { type: 'module' },
    );
    worker.onmessage = handleWorkerMessage;
  }
  return worker;
}

function handleWorkerMessage(e: MessageEvent<WorkerToMainMessage>) {
  const msg = e.data;

  switch (msg.type) {
    case 'PROGRESS':
      updateProgress(msg.progress);
      break;
    case 'NODES_BATCH':
      addGraphNodes(msg.nodes);
      break;
    case 'EXPLORATION_COMPLETE':
      updateSummary(msg.summary);
      break;
    case 'WIN_PATH':
      updateWinPath(msg.moves);
      break;
    case 'NODE_DETAIL':
      // Phase 5: will dispatch to graph viz store
      break;
  }
}

function send(msg: MainToWorkerMessage) {
  getWorker().postMessage(msg);
}

export function startExploration(state: GameState, budget?: Partial<ExplorationBudget>) {
  resetExplorer();
  setExplorerExploring();
  // Set root hash and add root as first node
  const rHash = hashStateSync(state);
  setRootHash(rHash);
  addGraphNodes([{
    hash: rHash,
    parentHash: null,
    status: 'OPEN',
    depth: 0,
    moveFromParent: null,
    edgeCount: 0,
  }]);
  send({ type: 'START_EXPLORATION', state, budget });
}

export function pauseExploration() {
  send({ type: 'PAUSE' });
}

export function resumeExploration() {
  send({ type: 'RESUME' });
}

export function cancelExploration() {
  send({ type: 'CANCEL' });
}

export function requestWinPath(fromHash: string) {
  send({ type: 'GET_WIN_PATH', fromHash });
}

export function requestNodeDetail(hash: string) {
  send({ type: 'GET_NODE', hash });
}
