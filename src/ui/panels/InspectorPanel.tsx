import { type Component } from 'solid-js';
import StateView from '../inspector/StateView';
import MoveList from '../inspector/MoveList';
import ExplorerView from '../inspector/ExplorerView';
import Timeline from '../graph/Timeline';
import { GraphPanel } from './GraphPanel';
import { getState, getMoves, executeMove, getSeed } from '../../stores/gameStore';

export const InspectorPanel: Component = () => {
  return (
    <div class="inspector-container">
      {/* Top: scrollable inspector */}
      <div class="inspector">
        <div class="inspector-section" style={{ 'padding-bottom': '6px' }}>
          <h3>Omniscient View</h3>
          <span style={{ 'font-size': '10px', color: 'rgba(255,255,255,0.3)' }}>
            seed: {getSeed()}
          </span>
        </div>
        <Timeline />
        <ExplorerView state={getState()} onExecuteMove={executeMove} />
        <StateView state={getState()} />
        <MoveList
          state={getState()}
          moves={getMoves()}
          onExecute={executeMove}
        />
      </div>
      {/* Bottom: graph visualization */}
      <div class="graph-pane">
        <GraphPanel />
      </div>
    </div>
  );
};
