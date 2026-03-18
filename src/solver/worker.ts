import { Explorer, findWinPath } from './explorer';
import type { StateNode } from './graph';
import type {
  MainToWorkerMessage,
  WorkerToMainMessage,
  TransferableNode,
  ExplorationSummary,
} from '../types/messages';
import type { ExplorationProgress } from './explorer';

let explorer: Explorer | null = null;

function post(msg: WorkerToMainMessage) {
  self.postMessage(msg);
}

function toTransferable(node: StateNode): TransferableNode {
  return {
    hash: node.hash,
    parentHash: node.parentHash,
    status: node.status,
    depth: node.depth,
    moveFromParent: node.parentMove,
    edgeCount: node.edges.length,
  };
}

function handleProgress(progress: ExplorationProgress, newNodes: StateNode[]) {
  post({ type: 'PROGRESS', progress });
  if (newNodes.length > 0) {
    post({
      type: 'NODES_BATCH',
      nodes: newNodes.map(toTransferable),
    });
  }
}

self.onmessage = async (e: MessageEvent<MainToWorkerMessage>) => {
  const msg = e.data;

  switch (msg.type) {
    case 'START_EXPLORATION': {
      explorer = new Explorer(handleProgress, msg.budget);
      const result = await explorer.explore(msg.state);

      const counts = result.graph.countByStatus();
      const summary: ExplorationSummary = {
        totalNodes: result.graph.size,
        wins: counts.WIN,
        dead: counts.DEAD,
        open: counts.OPEN + counts.EXPLORING,
        solvable: counts.WIN > 0,
      };
      post({ type: 'EXPLORATION_COMPLETE', summary });
      break;
    }

    case 'PAUSE':
      explorer?.pause();
      break;

    case 'RESUME':
      if (explorer) {
        const result = await explorer.resume();
        const counts = result.graph.countByStatus();
        const summary: ExplorationSummary = {
          totalNodes: result.graph.size,
          wins: counts.WIN,
          dead: counts.DEAD,
          open: counts.OPEN + counts.EXPLORING,
          solvable: counts.WIN > 0,
        };
        post({ type: 'EXPLORATION_COMPLETE', summary });
      }
      break;

    case 'CANCEL':
      explorer?.cancel();
      break;

    case 'GET_NODE': {
      if (!explorer) break;
      const graph = explorer.getGraph();
      const node = graph.getNode(msg.hash);
      if (node) {
        post({
          type: 'NODE_DETAIL',
          hash: node.hash,
          state: node.state,
          edges: node.edges.map((e) => ({
            move: e.move,
            targetHash: e.targetHash,
            targetStatus: graph.getNode(e.targetHash)?.status ?? 'OPEN',
          })),
        });
      }
      break;
    }

    case 'GET_WIN_PATH': {
      if (!explorer) break;
      const graph = explorer.getGraph();
      const path = findWinPath(graph, msg.fromHash);
      post({ type: 'WIN_PATH', moves: path });
      break;
    }
  }
};
