import type { GameState } from '../engine/state';
import type { Move } from '../engine/moves';
import type { ExplorationProgress } from '../solver/explorer';
import type { NodeStatus } from '../solver/graph';
import type { ExplorationBudget } from '../solver/budget';

// ── Main → Worker ─────────────────────────────────────────────────

export type MainToWorkerMessage =
  | { type: 'START_EXPLORATION'; state: GameState; budget?: Partial<ExplorationBudget> }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'CANCEL' }
  | { type: 'GET_NODE'; hash: string }
  | { type: 'GET_WIN_PATH'; fromHash: string };

// ── Worker → Main ─────────────────────────────────────────────────

/** Lightweight node for transfer to main thread */
export interface TransferableNode {
  hash: string;
  parentHash: string | null;
  status: NodeStatus;
  depth: number;
  moveFromParent: Move | null;
  edgeCount: number;
}

export interface ExplorationSummary {
  totalNodes: number;
  wins: number;
  dead: number;
  open: number;
  solvable: boolean;
}

export type WorkerToMainMessage =
  | { type: 'PROGRESS'; progress: ExplorationProgress }
  | { type: 'NODES_BATCH'; nodes: TransferableNode[] }
  | { type: 'EXPLORATION_COMPLETE'; summary: ExplorationSummary }
  | { type: 'NODE_DETAIL'; hash: string; state: GameState; edges: { move: Move; targetHash: string; targetStatus: NodeStatus }[] }
  | { type: 'WIN_PATH'; moves: Move[] | null };
