import { type Component, For, Show } from 'solid-js';
import Card, { CARD_W, CARD_H } from './Card';
import EmptySlot from './EmptySlot';
import { getState } from '../../stores/gameStore';
import { SUIT_SYMBOLS } from '../../engine/card';
import { wasteTop, isWin } from '../../engine/state';

const GAP = 10;
const STACK_OFFSET = 20;
const FACE_DOWN_OFFSET = 7;
const TOP_ROW_Y = 8;
const TABLEAU_Y = TOP_ROW_Y + CARD_H + 16;

function colX(col: number): number {
  return 8 + col * (CARD_W + GAP);
}

function getTableauCardY(index: number, faceDownCount: number): number {
  if (index < faceDownCount) return index * FACE_DOWN_OFFSET;
  return faceDownCount * FACE_DOWN_OFFSET + (index - faceDownCount) * STACK_OFFSET;
}

const Board: Component = () => {
  const boardWidth = () => colX(7) + 8;
  const boardHeight = () => {
    const state = getState();
    let maxColH = 0;
    for (const col of state.tableau) {
      const fd = col.cards.length - col.faceUpCount;
      if (col.cards.length > 0) {
        const h = getTableauCardY(col.cards.length - 1, fd) + CARD_H;
        if (h > maxColH) maxColH = h;
      }
    }
    return TABLEAU_Y + Math.max(maxColH, CARD_H) + 8;
  };

  return (
    <div
      class="board"
      style={{
        position: 'relative',
        width: `${boardWidth()}px`,
        height: `${boardHeight()}px`,
      }}
    >
      {/* Stock */}
      <Show
        when={getState().stock.length > 0}
        fallback={<EmptySlot x={colX(0)} y={TOP_ROW_Y} label="0" />}
      >
        <Card card={0} faceUp={false} x={colX(0)} y={TOP_ROW_Y} />
        <div
          style={{
            position: 'absolute',
            left: `${colX(0)}px`,
            top: `${TOP_ROW_Y + CARD_H - 14}px`,
            width: `${CARD_W}px`,
            'text-align': 'center',
            'font-size': '10px',
            color: 'rgba(255,255,255,0.6)',
            'pointer-events': 'none',
          }}
        >
          {getState().stock.length}
        </div>
      </Show>

      {/* Waste */}
      <Show
        when={wasteTop(getState()) !== undefined}
        fallback={<EmptySlot x={colX(1)} y={TOP_ROW_Y} />}
      >
        <Card card={wasteTop(getState())!} faceUp={true} x={colX(1)} y={TOP_ROW_Y} />
      </Show>

      {/* Foundations */}
      <For each={[0, 1, 2, 3]}>
        {(suitIdx) => {
          const count = () => getState().foundations[suitIdx];
          return (
            <Show
              when={count() > 0}
              fallback={<EmptySlot x={colX(3 + suitIdx)} y={TOP_ROW_Y} label={SUIT_SYMBOLS[suitIdx]} />}
            >
              <Card card={suitIdx * 13 + (count() - 1)} faceUp={true} x={colX(3 + suitIdx)} y={TOP_ROW_Y} />
            </Show>
          );
        }}
      </For>

      {/* Tableau */}
      <For each={[0, 1, 2, 3, 4, 5, 6]}>
        {(col) => {
          const column = () => getState().tableau[col];
          const faceDownCount = () => column().cards.length - column().faceUpCount;

          return (
            <Show when={column().cards.length > 0} fallback={<EmptySlot x={colX(col)} y={TABLEAU_Y} />}>
              <For each={[...column().cards]}>
                {(card, i) => (
                  <Card
                    card={card}
                    faceUp={i() >= faceDownCount()}
                    x={colX(col)}
                    y={TABLEAU_Y + getTableauCardY(i(), faceDownCount())}
                    style={{ 'z-index': `${i()}` }}
                  />
                )}
              </For>
            </Show>
          );
        }}
      </For>

      {/* Win overlay */}
      <Show when={isWin(getState())}>
        <div
          style={{
            position: 'absolute',
            inset: '0',
            display: 'flex',
            'align-items': 'center',
            'justify-content': 'center',
            background: 'rgba(0,0,0,0.6)',
            'z-index': '100',
            'border-radius': '8px',
          }}
        >
          <div style={{ 'font-size': '36px', color: '#fff' }}>WIN</div>
        </div>
      </Show>
    </div>
  );
};

export default Board;
