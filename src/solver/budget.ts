export interface ExplorationBudget {
  /** Hard cap on total states explored */
  maxNodes: number;
  /** Maximum depth from root */
  maxDepth: number;
  /** States to explore before yielding to message loop */
  batchSize: number;
  /** States between progress reports to main thread */
  reportInterval: number;
}

export const DEFAULT_BUDGET: ExplorationBudget = {
  maxNodes: 500_000,
  maxDepth: 200,
  batchSize: 500,
  reportInterval: 1000,
};
