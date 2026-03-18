import type { GameState } from '../engine/state';
import type { Move } from '../engine/moves';

export type NodeStatus = 'WIN' | 'DEAD' | 'OPEN' | 'EXPLORING';

export interface Edge {
  move: Move;
  targetHash: string;
}

export interface StateNode {
  hash: string;
  state: GameState;
  status: NodeStatus;
  edges: Edge[];
  depth: number;
  parentHash: string | null;
  parentMove: Move | null;
}

export class Graph {
  nodes = new Map<string, StateNode>();

  addNode(node: StateNode): void {
    this.nodes.set(node.hash, node);
  }

  getNode(hash: string): StateNode | undefined {
    return this.nodes.get(hash);
  }

  has(hash: string): boolean {
    return this.nodes.has(hash);
  }

  get size(): number {
    return this.nodes.size;
  }

  countByStatus(): Record<NodeStatus, number> {
    const counts: Record<NodeStatus, number> = { WIN: 0, DEAD: 0, OPEN: 0, EXPLORING: 0 };
    for (const node of this.nodes.values()) {
      counts[node.status]++;
    }
    return counts;
  }
}
