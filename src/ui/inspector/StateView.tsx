import { type Component, For, Show } from 'solid-js';
import type { GameState, TableauColumn } from '../../engine/state';
import { cardName, isRed, SUIT_SYMBOLS } from '../../engine/card';

interface StateViewProps {
  state: GameState;
}

const StateView: Component<StateViewProps> = (props) => {
  return (
    <div class="inspector-section">
      <h3>Board State</h3>

      {/* Foundations */}
      <div class="state-zone">
        <div class="state-zone-label">Foundations</div>
        <For each={[0, 1, 2, 3]}>
          {(s) => (
            <span style={{ 'margin-right': '10px' }}>
              <span style={{ color: s === 1 || s === 2 ? '#ef9a9a' : '#e0e0e0' }}>
                {SUIT_SYMBOLS[s]}
              </span>
              {' '}
              <span style={{ color: 'rgba(255,255,255,0.5)' }}>
                {props.state.foundations[s]}/13
              </span>
            </span>
          )}
        </For>
      </div>

      {/* Stock */}
      <div class="state-zone">
        <div class="state-zone-label">Stock ({props.state.stock.length})</div>
        <CardList cards={props.state.stock} allFaceDown={false} />
      </div>

      {/* Waste */}
      <div class="state-zone">
        <div class="state-zone-label">Waste ({props.state.waste.length})</div>
        <CardList cards={props.state.waste} allFaceDown={false} />
      </div>

      {/* Tableau */}
      <For each={props.state.tableau}>
        {(col, i) => (
          <div class="state-zone">
            <div class="state-zone-label">
              Column {i()} ({col.cards.length} cards, {col.faceUpCount} up)
            </div>
            <TableauCards column={col} />
          </div>
        )}
      </For>
    </div>
  );
};

function CardList(props: { cards: readonly number[]; allFaceDown: boolean }) {
  return (
    <Show when={props.cards.length > 0} fallback={<span style={{ color: 'rgba(255,255,255,0.2)' }}>empty</span>}>
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '1px' }}>
        <For each={[...props.cards]}>
          {(card) => (
            <span class={`card-tag ${props.allFaceDown ? 'face-down' : isRed(card) ? 'red' : 'black'}`}>
              {props.allFaceDown ? '?' : cardName(card)}
            </span>
          )}
        </For>
      </div>
    </Show>
  );
}

function TableauCards(props: { column: TableauColumn }) {
  const faceDownCount = () => props.column.cards.length - props.column.faceUpCount;

  return (
    <Show when={props.column.cards.length > 0} fallback={<span style={{ color: 'rgba(255,255,255,0.2)' }}>empty</span>}>
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '1px' }}>
        <For each={[...props.column.cards]}>
          {(card, i) => {
            const isFaceDown = () => i() < faceDownCount();
            return (
              <span
                class={`card-tag ${isFaceDown() ? 'face-down' : isRed(card) ? 'red' : 'black'}`}
                title={cardName(card)}
              >
                {isFaceDown()
                  ? cardName(card)
                  : cardName(card)}
              </span>
            );
          }}
        </For>
      </div>
    </Show>
  );
}

export default StateView;
