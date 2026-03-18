import { type GameState, isWin } from '../engine/state';
import { legalMoves, type Move } from '../engine/moves';
import { applyMove } from '../engine/apply';
import { hashStateSync } from '../engine/hash';
import { Graph, type StateNode, type Edge } from './graph';
import { type ExplorationBudget, DEFAULT_BUDGET } from './budget';

export type ExplorationStatus = 'IDLE' | 'EXPLORING' | 'PAUSED' | 'COMPLETE' | 'CANCELLED';

export interface ExplorationProgress {
  nodesExplored: number;
  wins: number;
  dead: number;
  open: number;
  status: ExplorationStatus;
}

export interface ExplorationResult {
  graph: Graph;
  rootHash: string;
  progress: ExplorationProgress;
}

type ProgressCallback = (progress: ExplorationProgress, newNodes: StateNode[]) => void;

/**
 * BFS state-space explorer with cycle detection and budget control.
 *
 * Runs in batches, yielding between batches so the caller (Worker)
 * can process incoming messages (pause/cancel).
 */
export class Explorer {
  private graph = new Graph();
  private frontier: string[] = [];
  private status: ExplorationStatus = 'IDLE';
  private budget: ExplorationBudget;
  private rootHash = '';
  private onProgress: ProgressCallback;

  // Stats
  private wins = 0;
  private dead = 0;

  constructor(
    onProgress: ProgressCallback,
    budget: Partial<ExplorationBudget> = {},
  ) {
    this.budget = { ...DEFAULT_BUDGET, ...budget };
    this.onProgress = onProgress;
  }

  getStatus(): ExplorationStatus {
    return this.status;
  }

  getGraph(): Graph {
    return this.graph;
  }

  getRootHash(): string {
    return this.rootHash;
  }

  /**
   * Start exploration from an initial state.
   * Returns a promise that resolves when exploration is complete, paused, or cancelled.
   */
  async explore(initialState: GameState): Promise<ExplorationResult> {
    this.graph = new Graph();
    this.frontier = [];
    this.wins = 0;
    this.dead = 0;
    this.status = 'EXPLORING';

    // Create root node
    const rootHash = hashStateSync(initialState);
    this.rootHash = rootHash;
    const rootNode: StateNode = {
      hash: rootHash,
      state: initialState,
      status: isWin(initialState) ? 'WIN' : 'OPEN',
      edges: [],
      depth: 0,
      parentHash: null,
      parentMove: null,
    };

    if (rootNode.status === 'WIN') {
      this.wins++;
      this.graph.addNode(rootNode);
      this.status = 'COMPLETE';
      return this.makeResult();
    }

    this.graph.addNode(rootNode);
    this.frontier.push(rootHash);

    // BFS in batches
    while (this.frontier.length > 0 && this.status === 'EXPLORING') {
      await this.processBatch();
    }

    if (this.status === 'EXPLORING') {
      this.status = 'COMPLETE';
    }

    // Mark remaining OPEN nodes with no unexplored edges as DEAD
    this.classifyOpenNodes();

    return this.makeResult();
  }

  pause(): void {
    if (this.status === 'EXPLORING') {
      this.status = 'PAUSED';
    }
  }

  resume(): Promise<ExplorationResult> {
    if (this.status !== 'PAUSED') {
      return Promise.resolve(this.makeResult());
    }
    this.status = 'EXPLORING';
    return this.continueExploration();
  }

  cancel(): void {
    this.status = 'CANCELLED';
  }

  private async continueExploration(): Promise<ExplorationResult> {
    while (this.frontier.length > 0 && this.status === 'EXPLORING') {
      await this.processBatch();
    }
    if (this.status === 'EXPLORING') {
      this.status = 'COMPLETE';
    }
    this.classifyOpenNodes();
    return this.makeResult();
  }

  private processBatch(): Promise<void> {
    return new Promise((resolve) => {
      const batchEnd = Math.min(this.budget.batchSize, this.frontier.length);
      const newNodes: StateNode[] = [];
      let processed = 0;

      while (processed < batchEnd && this.frontier.length > 0) {
        if (this.graph.size >= this.budget.maxNodes) {
          this.frontier = [];
          break;
        }

        const hash = this.frontier.shift()!;
        const node = this.graph.getNode(hash);
        if (!node || node.status !== 'OPEN') {
          processed++;
          continue;
        }

        node.status = 'EXPLORING';
        const moves = legalMoves(node.state);

        if (moves.length === 0) {
          node.status = 'DEAD';
          this.dead++;
          processed++;
          continue;
        }

        const edges: Edge[] = [];
        for (const move of moves) {
          const nextState = applyMove(node.state, move);
          const nextHash = hashStateSync(nextState);

          edges.push({ move, targetHash: nextHash });

          if (this.graph.has(nextHash)) {
            // Already visited — cycle detected, don't re-enqueue
            continue;
          }

          const nextNode: StateNode = {
            hash: nextHash,
            state: nextState,
            status: isWin(nextState) ? 'WIN' : 'OPEN',
            edges: [],
            depth: node.depth + 1,
            parentHash: hash,
            parentMove: move,
          };

          this.graph.addNode(nextNode);
          newNodes.push(nextNode);

          if (nextNode.status === 'WIN') {
            this.wins++;
          } else if (nextNode.depth < this.budget.maxDepth) {
            this.frontier.push(nextHash);
          }
        }

        node.edges = edges;
        node.status = node.status === 'EXPLORING' ? 'OPEN' : node.status;
        // Re-mark: if all children are visited and none added to frontier, still OPEN for now
        // classifyOpenNodes will handle final DEAD classification
        processed++;

        // Report progress at intervals
        if (this.graph.size % this.budget.reportInterval === 0) {
          this.onProgress(this.makeProgress(), newNodes.splice(0));
        }
      }

      // Report batch results
      if (newNodes.length > 0) {
        this.onProgress(this.makeProgress(), newNodes);
      }

      // Yield to message loop
      setTimeout(resolve, 0);
    });
  }

  /**
   * After BFS completes, classify OPEN/EXPLORING nodes:
   * If a node has no path to any WIN node, it's DEAD.
   * We do reverse propagation from WIN nodes.
   */
  private classifyOpenNodes(): void {
    // Find all nodes that can reach a WIN (backward reachability)
    const canWin = new Set<string>();

    // Start from all WIN nodes
    for (const [hash, node] of this.graph.nodes) {
      if (node.status === 'WIN') {
        canWin.add(hash);
      }
    }

    // Build reverse adjacency
    const reverseEdges = new Map<string, string[]>();
    for (const [hash, node] of this.graph.nodes) {
      for (const edge of node.edges) {
        if (this.graph.has(edge.targetHash)) {
          let parents = reverseEdges.get(edge.targetHash);
          if (!parents) {
            parents = [];
            reverseEdges.set(edge.targetHash, parents);
          }
          parents.push(hash);
        }
      }
    }

    // BFS backward from WIN nodes
    const queue = [...canWin];
    while (queue.length > 0) {
      const hash = queue.shift()!;
      const parents = reverseEdges.get(hash);
      if (!parents) continue;
      for (const parentHash of parents) {
        if (!canWin.has(parentHash)) {
          canWin.add(parentHash);
          queue.push(parentHash);
        }
      }
    }

    // Mark nodes that cannot reach WIN as DEAD
    let deadCount = 0;
    for (const [hash, node] of this.graph.nodes) {
      if (node.status !== 'WIN' && !canWin.has(hash)) {
        node.status = 'DEAD';
        deadCount++;
      }
    }
    this.dead = deadCount;
  }

  private makeProgress(): ExplorationProgress {
    const counts = this.graph.countByStatus();
    return {
      nodesExplored: this.graph.size,
      wins: counts.WIN,
      dead: counts.DEAD,
      open: counts.OPEN + counts.EXPLORING,
      status: this.status,
    };
  }

  private makeResult(): ExplorationResult {
    return {
      graph: this.graph,
      rootHash: this.rootHash,
      progress: this.makeProgress(),
    };
  }
}

/**
 * Find shortest path from root to the nearest WIN node via BFS on the graph.
 */
export function findWinPath(graph: Graph, rootHash: string): Move[] | null {
  const visited = new Set<string>();
  const queue: { hash: string; path: Move[] }[] = [{ hash: rootHash, path: [] }];
  visited.add(rootHash);

  while (queue.length > 0) {
    const { hash, path } = queue.shift()!;
    const node = graph.getNode(hash);
    if (!node) continue;

    if (node.status === 'WIN') {
      return path;
    }

    for (const edge of node.edges) {
      if (!visited.has(edge.targetHash) && graph.has(edge.targetHash)) {
        visited.add(edge.targetHash);
        queue.push({ hash: edge.targetHash, path: [...path, edge.move] });
      }
    }
  }

  return null;
}
