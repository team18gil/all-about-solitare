import { type Component } from 'solid-js';
import { CARD_W, CARD_H } from './Card';

interface EmptySlotProps {
  x: number;
  y: number;
  label?: string;
  onClick?: () => void;
}

const EmptySlot: Component<EmptySlotProps> = (props) => {
  return (
    <svg
      width={CARD_W}
      height={CARD_H}
      viewBox={`0 0 ${CARD_W} ${CARD_H}`}
      style={{
        position: 'absolute',
        left: `${props.x}px`,
        top: `${props.y}px`,
        cursor: props.onClick ? 'pointer' : 'default',
      }}
      onClick={props.onClick}
    >
      <rect
        width={CARD_W}
        height={CARD_H}
        rx={6}
        fill="none"
        stroke="rgba(255,255,255,0.25)"
        stroke-width={1.5}
        stroke-dasharray="4 3"
      />
      {props.label && (
        <text
          x={CARD_W / 2}
          y={CARD_H / 2 + 5}
          text-anchor="middle"
          font-size="12"
          fill="rgba(255,255,255,0.3)"
        >
          {props.label}
        </text>
      )}
    </svg>
  );
};

export default EmptySlot;
