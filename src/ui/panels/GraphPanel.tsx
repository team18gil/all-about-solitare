import { type Component, Show } from 'solid-js';
import GraphCanvas from '../graph/GraphCanvas';
import { getExplorerStatus, getGraphVersion } from '../../stores/explorerStore';

export const GraphPanel: Component = () => {
  const hasData = () => getGraphVersion() > 0;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: '#111122',
      }}
    >
      <Show
        when={hasData()}
        fallback={
          <div
            style={{
              display: 'flex',
              'align-items': 'center',
              'justify-content': 'center',
              height: '100%',
              color: 'rgba(255,255,255,0.2)',
              'font-size': '12px',
            }}
          >
            Click "Explore" to start
          </div>
        }
      >
        <GraphCanvas />
      </Show>

      {/* Legend */}
      <div
        style={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          display: 'flex',
          gap: '10px',
          'font-size': '9px',
          color: 'rgba(255,255,255,0.5)',
        }}
      >
        <span><span style={{ color: '#66bb6a' }}>●</span> win</span>
        <span><span style={{ color: '#ef5350' }}>●</span> dead</span>
        <span><span style={{ color: '#78909c' }}>●</span> open</span>
        <span><span style={{ color: '#fff' }}>●</span> current</span>
      </div>
    </div>
  );
};
