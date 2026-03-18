import { type Component, Show, createSignal } from 'solid-js';
import {
  getExplorerStatus,
  getNodesExplored,
  getWins,
  getDead,
  getOpen,
  getSolvable,
  getWinPath,
} from '../../stores/explorerStore';
import {
  startExploration,
  pauseExploration,
  resumeExploration,
  cancelExploration,
  requestWinPath,
} from '../../stores/workerBridge';
import { hashStateSync } from '../../engine/hash';
import { executeMoveSequence } from '../../stores/gameStore';
import type { GameState } from '../../engine/state';
import type { Move } from '../../engine/moves';

interface ExplorerViewProps {
  state: GameState;
  onExecuteMove: (move: Move) => void;
}

const ExplorerView: Component<ExplorerViewProps> = (props) => {
  const status = getExplorerStatus;
  const explored = getNodesExplored;
  const wins = getWins;
  const dead = getDead;
  const open = getOpen;
  const solvable = getSolvable;
  const winPath = getWinPath;
  const [autoPlaying, setAutoPlaying] = createSignal(false);

  function handleStart() {
    startExploration(props.state);
  }

  function handlePause() {
    pauseExploration();
  }

  function handleResume() {
    resumeExploration();
  }

  function handleCancel() {
    cancelExploration();
  }

  function handleFindPath() {
    const hash = hashStateSync(props.state);
    requestWinPath(hash);
  }

  function handlePlayWinMove() {
    const path = winPath();
    if (path && path.length > 0) {
      props.onExecuteMove(path[0]);
    }
  }

  async function handleAutoPlay() {
    const path = winPath();
    if (!path || path.length === 0) return;
    setAutoPlaying(true);
    await executeMoveSequence(path, 250);
    setAutoPlaying(false);
  }

  return (
    <div class="inspector-section">
      <h3>State Space Explorer</h3>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '6px', 'margin-bottom': '10px', 'flex-wrap': 'wrap' }}>
        <Show when={status() === 'IDLE' || status() === 'COMPLETE' || status() === 'CANCELLED'}>
          <button class="explorer-btn" onClick={handleStart}>
            Explore
          </button>
        </Show>
        <Show when={status() === 'EXPLORING'}>
          <button class="explorer-btn" onClick={handlePause}>
            Pause
          </button>
          <button class="explorer-btn" onClick={handleCancel}>
            Cancel
          </button>
        </Show>
        <Show when={status() === 'PAUSED'}>
          <button class="explorer-btn" onClick={handleResume}>
            Resume
          </button>
          <button class="explorer-btn" onClick={handleCancel}>
            Cancel
          </button>
        </Show>
        <Show when={status() === 'COMPLETE' && solvable()}>
          <button class="explorer-btn win" onClick={handleFindPath}>
            Find Path
          </button>
        </Show>
      </div>

      {/* Stats */}
      <Show when={status() !== 'IDLE'}>
        <div class="explorer-stats">
          <div class="stat-row">
            <span class="stat-label">Status</span>
            <span class={`stat-value status-${status().toLowerCase()}`}>
              {status()}
            </span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Nodes explored</span>
            <span class="stat-value">{explored().toLocaleString()}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Win states</span>
            <span class="stat-value" style={{ color: wins() > 0 ? '#66bb6a' : undefined }}>
              {wins().toLocaleString()}
            </span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Dead states</span>
            <span class="stat-value" style={{ color: dead() > 0 ? '#ef5350' : undefined }}>
              {dead().toLocaleString()}
            </span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Open states</span>
            <span class="stat-value">{open().toLocaleString()}</span>
          </div>
          <Show when={solvable() !== null}>
            <div class="stat-row">
              <span class="stat-label">Solvable</span>
              <span
                class="stat-value"
                style={{ color: solvable() ? '#66bb6a' : '#ef5350', 'font-weight': 'bold' }}
              >
                {solvable() ? 'YES' : 'NO'}
              </span>
            </div>
          </Show>
        </div>
      </Show>

      {/* Win path guidance */}
      <Show when={winPath() !== null}>
        <div style={{ 'margin-top': '10px' }}>
          <div style={{ 'font-size': '10px', color: 'rgba(255,255,255,0.4)', 'text-transform': 'uppercase', 'margin-bottom': '4px' }}>
            Winning path ({winPath()!.length} moves)
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button class="explorer-btn win" onClick={handlePlayWinMove} disabled={autoPlaying()}>
              Next move
            </button>
            <button class="explorer-btn win" onClick={handleAutoPlay} disabled={autoPlaying()}>
              {autoPlaying() ? 'Playing...' : 'Auto-play'}
            </button>
          </div>
        </div>
      </Show>
    </div>
  );
};

export default ExplorerView;
