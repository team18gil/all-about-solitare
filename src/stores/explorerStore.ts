import { createSignal, batch } from 'solid-js';
import type { ExplorationProgress } from '../solver/explorer';
import type { TransferableNode, ExplorationSummary } from '../types/messages';
import type { Move } from '../engine/moves';
import type { NodeStatus } from '../solver/graph';

export type ExplorerStatus = 'IDLE' | 'EXPLORING' | 'PAUSED' | 'COMPLETE' | 'CANCELLED';

/** Laid-out node for graph rendering */
export interface LayoutNode {
  hash: string;
  parentHash: string | null;
  status: NodeStatus;
  depth: number;
  x: number;
  y: number;
}

const [status, setStatus] = createSignal<ExplorerStatus>('IDLE');
const [nodesExplored, setNodesExplored] = createSignal(0);
const [wins, setWins] = createSignal(0);
const [dead, setDead] = createSignal(0);
const [open, setOpen] = createSignal(0);
const [solvable, setSolvable] = createSignal<boolean | null>(null);
const [winPath, setWinPath] = createSignal<Move[] | null>(null);

// Graph node data for visualization
const graphNodes = new Map<string, LayoutNode>();
const childCount = new Map<number, number>(); // depth -> next horizontal index
const [graphVersion, setGraphVersion] = createSignal(0); // trigger reactivity on batch adds
let rootHash = '';

const NODE_SPACING_X = 14;
const NODE_SPACING_Y = 20;

export function getExplorerStatus() { return status(); }
export function getNodesExplored() { return nodesExplored(); }
export function getWins() { return wins(); }
export function getDead() { return dead(); }
export function getOpen() { return open(); }
export function getSolvable() { return solvable(); }
export function getWinPath() { return winPath(); }
export function getGraphVersion() { return graphVersion(); }
export function getGraphNodes() { return graphNodes; }
export function getRootHash() { return rootHash; }

export function addGraphNodes(nodes: TransferableNode[]) {
  for (const n of nodes) {
    if (graphNodes.has(n.hash)) continue;

    const depthIdx = childCount.get(n.depth) ?? 0;
    childCount.set(n.depth, depthIdx + 1);

    graphNodes.set(n.hash, {
      hash: n.hash,
      parentHash: n.parentHash,
      status: n.status,
      depth: n.depth,
      x: depthIdx * NODE_SPACING_X,
      y: n.depth * NODE_SPACING_Y,
    });
  }
  setGraphVersion((v) => v + 1);
}

export function setRootHash(hash: string) {
  rootHash = hash;
}

export function updateProgress(progress: ExplorationProgress) {
  batch(() => {
    setStatus(progress.status as ExplorerStatus);
    setNodesExplored(progress.nodesExplored);
    setWins(progress.wins);
    setDead(progress.dead);
    setOpen(progress.open);
  });
}

export function updateSummary(summary: ExplorationSummary) {
  batch(() => {
    setStatus('COMPLETE');
    setNodesExplored(summary.totalNodes);
    setWins(summary.wins);
    setDead(summary.dead);
    setOpen(summary.open);
    setSolvable(summary.solvable);
  });
}

export function updateWinPath(moves: Move[] | null) {
  setWinPath(moves);
}

export function resetExplorer() {
  batch(() => {
    setStatus('IDLE');
    setNodesExplored(0);
    setWins(0);
    setDead(0);
    setOpen(0);
    setSolvable(null);
    setWinPath(null);
    graphNodes.clear();
    childCount.clear();
    rootHash = '';
    setGraphVersion(0);
  });
}

export function setExplorerExploring() {
  setStatus('EXPLORING');
}
