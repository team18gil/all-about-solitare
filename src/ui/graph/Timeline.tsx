import { type Component, For, Show, createMemo } from 'solid-js';
import {
  getHistory,
  getHistoryIndex,
  jumpTo,
  type HistoryEntry,
} from '../../stores/gameStore';
import { cardName } from '../../engine/card';
import type { Move } from '../../engine/moves';
import type { GameState } from '../../engine/state';

function shortMoveLabel(state: GameState, move: Move): string {
  switch (move.type) {
    case 'DRAW': {
      const card = state.stock[state.stock.length - 1];
      return `D ${cardName(card)}`;
    }
    case 'RECYCLE':
      return 'R';
    case 'WASTE_TO_TABLEAU': {
      const card = state.waste[state.waste.length - 1];
      return `${cardName(card)}→T${move.toColumn}`;
    }
    case 'WASTE_TO_FOUNDATION': {
      const card = state.waste[state.waste.length - 1];
      return `${cardName(card)}→F`;
    }
    case 'TABLEAU_TO_FOUNDATION': {
      const col = state.tableau[move.fromColumn];
      const card = col.cards[col.cards.length - 1];
      return `${cardName(card)}→F`;
    }
    case 'TABLEAU_TO_TABLEAU': {
      const col = state.tableau[move.fromColumn];
      const card = col.cards[col.cards.length - move.count];
      return `${cardName(card)}→T${move.toColumn}`;
    }
  }
}

const Timeline: Component = () => {
  const history = getHistory;
  const currentIdx = getHistoryIndex;

  const entries = createMemo(() => {
    return history().map((entry, i) => ({
      index: i,
      label: shortMoveLabel(entry.state, entry.move),
      isCurrent: i === currentIdx(),
      isPast: i <= currentIdx(),
    }));
  });

  return (
    <div class="timeline">
      <div class="timeline-header">
        <h3>Timeline</h3>
        <span class="timeline-count">
          {currentIdx() + 1} / {history().length} moves
        </span>
      </div>
      <div class="timeline-strip">
        {/* Initial state node */}
        <div
          class={`timeline-node ${currentIdx() === -1 ? 'current' : 'past'}`}
          onClick={() => jumpTo(-1)}
          title="Initial deal"
        >
          <div class="timeline-dot" />
          <div class="timeline-label">Start</div>
        </div>

        <For each={entries()}>
          {(entry) => (
            <div
              class={`timeline-node ${entry.isCurrent ? 'current' : entry.isPast ? 'past' : 'future'}`}
              onClick={() => jumpTo(entry.index)}
              title={`Move ${entry.index + 1}: ${entry.label}`}
            >
              <div class="timeline-connector" />
              <div class="timeline-dot" />
              <div class="timeline-label">{entry.label}</div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
};

export default Timeline;
