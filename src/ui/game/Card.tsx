import { type Component } from 'solid-js';
import { type CardId, suit, rank, isRed, SUIT_SYMBOLS, RANK_NAMES } from '../../engine/card';

export const CARD_W = 72;
export const CARD_H = 100;

interface CardProps {
  card: CardId;
  faceUp: boolean;
  x?: number;
  y?: number;
  style?: Record<string, string>;
}

const Card: Component<CardProps> = (props) => {
  const color = () => (isRed(props.card) ? 'var(--suit-red)' : 'var(--suit-black)');
  const suitSymbol = () => SUIT_SYMBOLS[suit(props.card)];
  const rankName = () => RANK_NAMES[rank(props.card)];

  return (
    <svg
      width={CARD_W}
      height={CARD_H}
      viewBox={`0 0 ${CARD_W} ${CARD_H}`}
      style={{
        position: 'absolute',
        left: `${props.x ?? 0}px`,
        top: `${props.y ?? 0}px`,
        ...props.style,
      }}
    >
      {props.faceUp ? (
        <FaceUp color={color()} suit={suitSymbol()} rank={rankName()} />
      ) : (
        <FaceDown />
      )}
    </svg>
  );
};

function FaceUp(props: { color: string; suit: string; rank: string }) {
  return (
    <>
      <rect
        width={CARD_W}
        height={CARD_H}
        rx={6}
        fill="var(--card-bg)"
        stroke="var(--card-border)"
        stroke-width={1}
      />
      {/* Top-left rank + suit */}
      <text
        x={5}
        y={16}
        font-size="13"
        font-weight="bold"
        font-family="inherit"
        fill={props.color}
      >
        {props.rank}
      </text>
      <text
        x={5}
        y={29}
        font-size="12"
        fill={props.color}
      >
        {props.suit}
      </text>
      {/* Center suit (large) */}
      <text
        x={CARD_W / 2}
        y={CARD_H / 2 + 8}
        font-size="28"
        text-anchor="middle"
        fill={props.color}
      >
        {props.suit}
      </text>
      {/* Bottom-right rank + suit (rotated) */}
      <g transform={`rotate(180, ${CARD_W / 2}, ${CARD_H / 2})`}>
        <text
          x={5}
          y={16}
          font-size="13"
          font-weight="bold"
          font-family="inherit"
          fill={props.color}
        >
          {props.rank}
        </text>
        <text
          x={5}
          y={29}
          font-size="12"
          fill={props.color}
        >
          {props.suit}
        </text>
      </g>
    </>
  );
}

function FaceDown() {
  return (
    <>
      <rect
        width={CARD_W}
        height={CARD_H}
        rx={6}
        fill="var(--card-back)"
        stroke="#0d47a1"
        stroke-width={1}
      />
      <rect
        x={4}
        y={4}
        width={CARD_W - 8}
        height={CARD_H - 8}
        rx={3}
        fill="none"
        stroke="rgba(255,255,255,0.25)"
        stroke-width={1}
      />
      {/* Simple crosshatch pattern */}
      <line x1={4} y1={4} x2={CARD_W - 4} y2={CARD_H - 4} stroke="rgba(255,255,255,0.1)" stroke-width={0.5} />
      <line x1={CARD_W - 4} y1={4} x2={4} y2={CARD_H - 4} stroke="rgba(255,255,255,0.1)" stroke-width={0.5} />
    </>
  );
}

export default Card;
