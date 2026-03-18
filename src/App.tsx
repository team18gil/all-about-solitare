import Board from './ui/game/Board';
import MoveBar from './ui/game/MoveBar';
import Timeline from './ui/graph/Timeline';
import ExplorerView from './ui/inspector/ExplorerView';
import StateView from './ui/inspector/StateView';
import { GraphPanel } from './ui/panels/GraphPanel';
import { getState, executeMove, getSeed } from './stores/gameStore';

export default function App() {
  return (
    <div class="app">
      {/* Main center column: game + controls */}
      <div class="center-col">
        <div class="game-area">
          <Board />
        </div>
        <MoveBar />
        <Timeline />
      </div>

      {/* Right sidebar: explorer + state + graph */}
      <div class="sidebar">
        <div class="sidebar-scroll">
          <div class="inspector-section" style={{ 'padding-bottom': '6px' }}>
            <h3>Omniscient View</h3>
            <span style={{ 'font-size': '10px', color: 'rgba(255,255,255,0.3)' }}>
              seed: {getSeed()}
            </span>
          </div>
          <ExplorerView state={getState()} onExecuteMove={executeMove} />
          <StateView state={getState()} />
        </div>
        <div class="sidebar-graph">
          <GraphPanel />
        </div>
      </div>
    </div>
  );
}
