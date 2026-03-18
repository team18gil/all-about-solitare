import { type Component, onMount, onCleanup, createEffect } from 'solid-js';
import { CanvasRenderer, type Camera } from './CanvasRenderer';
import {
  getGraphNodes,
  getGraphVersion,
  getExplorerStatus,
  getRootHash,
} from '../../stores/explorerStore';
import { hashStateSync } from '../../engine/hash';
import { getState } from '../../stores/gameStore';

const GraphCanvas: Component = () => {
  let canvasRef!: HTMLCanvasElement;
  let renderer: CanvasRenderer | null = null;

  // Pan/zoom state
  let isPanning = false;
  let panStartX = 0;
  let panStartY = 0;
  let camStartX = 0;
  let camStartY = 0;

  onMount(() => {
    const nodes = getGraphNodes();
    renderer = new CanvasRenderer(canvasRef, nodes);
    renderer.start();

    // Center on root initially
    renderer.setCamera({ x: 0, y: 0, zoom: 1 });
  });

  onCleanup(() => {
    renderer?.stop();
  });

  // Rebuild index when graph version changes
  createEffect(() => {
    const _v = getGraphVersion();
    const _s = getExplorerStatus();
    if (renderer) {
      renderer.rebuildIndex();
    }
  });

  // Update current hash when game state changes
  createEffect(() => {
    const state = getState();
    if (renderer) {
      const hash = hashStateSync(state);
      renderer.setCurrentHash(hash);
      renderer.markDirty();
    }
  });

  function handlePointerDown(e: PointerEvent) {
    if (e.button === 0) {
      isPanning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      const cam = renderer?.getCamera();
      if (cam) {
        camStartX = cam.x;
        camStartY = cam.y;
      }
      canvasRef.setPointerCapture(e.pointerId);
    }
  }

  function handlePointerMove(e: PointerEvent) {
    if (!isPanning || !renderer) return;
    const cam = renderer.getCamera();
    const dx = (e.clientX - panStartX) / cam.zoom;
    const dy = (e.clientY - panStartY) / cam.zoom;
    renderer.setCamera({
      ...cam,
      x: camStartX - dx,
      y: camStartY - dy,
    });
  }

  function handlePointerUp(e: PointerEvent) {
    if (isPanning) {
      isPanning = false;
      canvasRef.releasePointerCapture(e.pointerId);

      // If barely moved, treat as click for hit test
      const dx = Math.abs(e.clientX - panStartX);
      const dy = Math.abs(e.clientY - panStartY);
      if (dx < 3 && dy < 3 && renderer) {
        const rect = canvasRef.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const hash = renderer.hitTest(sx, sy);
        if (hash) {
          // TODO: dispatch jump-to-state action
          console.log('clicked node:', hash);
        }
      }
    }
  }

  function handleWheel(e: WheelEvent) {
    e.preventDefault();
    if (!renderer) return;
    const cam = renderer.getCamera();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.01, Math.min(50, cam.zoom * factor));
    renderer.setCamera({ ...cam, zoom: newZoom });
  }

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        cursor: isPanning ? 'grabbing' : 'grab',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
    />
  );
};

export default GraphCanvas;
