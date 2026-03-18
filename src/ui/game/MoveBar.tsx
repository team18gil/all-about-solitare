import { type Component, For, Show } from 'solid-js';
import type { Move } from '../../engine/moves';
import type { GameState } from '../../engine/state';
import { cardName } from '../../engine/card';
import { undo, redo, newGame, canUndo, canRedo, executeMove, getState, getMoves } from '../../stores/gameStore';

function moveLabel(state: GameState, move: Move): string {
  switch (move.type) {
    case 'DRAW': {
      const card = state.stock[state.stock.length - 1];
      return `Draw ${cardName(card)}`;
    }
    case 'RECYCLE':
      return 'Recycle';
    case 'WASTE_TO_TABLEAU': {
      const card = state.waste[state.waste.length - 1];
      return `${cardName(card)} → T${move.toColumn}`;
    }
    case 'WASTE_TO_FOUNDATION': {
      const card = state.waste[state.waste.length - 1];
      return `${cardName(card)} → F`;
    }
    case 'TABLEAU_TO_FOUNDATION': {
      const col = state.tableau[move.fromColumn];
      const card = col.cards[col.cards.length - 1];
      return `${cardName(card)} → F`;
    }
    case 'TABLEAU_TO_TABLEAU': {
      const col = state.tableau[move.fromColumn];
      const card = col.cards[col.cards.length - move.count];
      const suffix = move.count > 1 ? ` +${move.count - 1}` : '';
      return `${cardName(card)} T${move.fromColumn}→T${move.toColumn}${suffix}`;
    }
  }
}

const MoveBar: Component = () => {
  const state = getState;
  const moves = getMoves;

  return (
    <div class="move-bar">
      <div class="move-bar-controls">
        <button class="ctrl-btn" onClick={() => undo()} disabled={!canUndo()}>Undo</button>
        <button class="ctrl-btn" onClick={() => redo()} disabled={!canRedo()}>Redo</button>
        <button class="ctrl-btn" onClick={() => newGame()}>New</button>
      </div>
      <div class="move-bar-moves">
        <Show
          when={moves().length > 0}
          fallback={<span class="no-moves">No moves</span>}
        >
          <For each={moves()}>
            {(move) => (
              <button class="move-chip" onClick={() => executeMove(move)}>
                {moveLabel(state(), move)}
              </button>
            )}
          </For>
        </Show>
      </div>
    </div>
  );
};

export default MoveBar;
