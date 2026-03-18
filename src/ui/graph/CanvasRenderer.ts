import type { LayoutNode } from '../../stores/explorerStore';
import { QuadTree, buildQuadTree, type Point, type Rect } from './QuadTree';
import type { NodeStatus } from '../../solver/graph';

const STATUS_COLORS: Record<NodeStatus, string> = {
  WIN: '#66bb6a',
  DEAD: '#ef5350',
  OPEN: '#78909c',
  EXPLORING: '#ffd54f',
};

const NODE_RADIUS = 3;
const EDGE_COLOR = 'rgba(255,255,255,0.08)';
const HIGHLIGHT_PATH_COLOR = '#ffd54f';
const CURRENT_NODE_COLOR = '#fff';

export interface Camera {
  x: number; // pan offset in world coords
  y: number;
  zoom: number;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private nodes: Map<string, LayoutNode>;
  private quadTree: QuadTree | null = null;
  private camera: Camera = { x: 0, y: 0, zoom: 1 };
  private animFrameId = 0;
  private dirty = true;
  private currentHash: string | null = null;
  private highlightPath: Set<string> = new Set();

  constructor(canvas: HTMLCanvasElement, nodes: Map<string, LayoutNode>) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.nodes = nodes;
  }

  setCamera(camera: Camera) {
    this.camera = camera;
    this.dirty = true;
  }

  getCamera(): Camera {
    return this.camera;
  }

  setCurrentHash(hash: string | null) {
    this.currentHash = hash;
    this.dirty = true;
  }

  setHighlightPath(hashes: Set<string>) {
    this.highlightPath = hashes;
    this.dirty = true;
  }

  rebuildIndex() {
    if (this.nodes.size > 0) {
      this.quadTree = buildQuadTree(this.nodes);
    }
    this.dirty = true;
  }

  markDirty() {
    this.dirty = true;
  }

  start() {
    const loop = () => {
      this.animFrameId = requestAnimationFrame(loop);
      if (this.dirty) {
        this.render();
        this.dirty = false;
      }
    };
    loop();
  }

  stop() {
    cancelAnimationFrame(this.animFrameId);
  }

  /** Convert screen (pixel) coordinates to world coordinates */
  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: (sx - this.canvas.width / 2) / this.camera.zoom + this.camera.x,
      y: (sy - this.canvas.height / 2) / this.camera.zoom + this.camera.y,
    };
  }

  /** Find node hash at screen position, or null */
  hitTest(sx: number, sy: number): string | null {
    if (!this.quadTree) return null;
    const world = this.screenToWorld(sx, sy);
    const hitRadius = Math.max(6, NODE_RADIUS * 2) / this.camera.zoom;
    const nearest = this.quadTree.queryNearest(world.x, world.y, hitRadius);
    return nearest ? nearest.data : null;
  }

  private render() {
    const { canvas, ctx, camera, nodes } = this;
    const dpr = window.devicePixelRatio || 1;
    const displayW = canvas.clientWidth;
    const displayH = canvas.clientHeight;

    // Resize canvas buffer if needed
    if (canvas.width !== displayW * dpr || canvas.height !== displayH * dpr) {
      canvas.width = displayW * dpr;
      canvas.height = displayH * dpr;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, displayW, displayH);

    // Background
    ctx.fillStyle = '#111122';
    ctx.fillRect(0, 0, displayW, displayH);

    // Apply camera transform
    ctx.save();
    ctx.translate(displayW / 2, displayH / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Viewport in world coords
    const vpRect: Rect = {
      x: camera.x - displayW / 2 / camera.zoom,
      y: camera.y - displayH / 2 / camera.zoom,
      w: displayW / camera.zoom,
      h: displayH / camera.zoom,
    };

    // Query visible nodes
    let visiblePoints: Point[];
    if (this.quadTree) {
      visiblePoints = this.quadTree.queryRect(vpRect);
    } else {
      visiblePoints = [];
      for (const [hash, n] of nodes) {
        if (
          n.x >= vpRect.x && n.x <= vpRect.x + vpRect.w &&
          n.y >= vpRect.y && n.y <= vpRect.y + vpRect.h
        ) {
          visiblePoints.push({ x: n.x, y: n.y, data: hash });
        }
      }
    }

    const visibleCount = visiblePoints.length;

    // Density mode: if too many nodes visible, draw simple dots
    const densityMode = visibleCount > 5000;
    const nodeRadius = densityMode ? 1 : NODE_RADIUS;

    // Draw edges (only if not too dense)
    if (!densityMode && visibleCount < 3000) {
      ctx.lineWidth = 0.5 / camera.zoom;
      ctx.strokeStyle = EDGE_COLOR;
      ctx.beginPath();
      for (const p of visiblePoints) {
        const node = nodes.get(p.data);
        if (node?.parentHash) {
          const parent = nodes.get(node.parentHash);
          if (parent) {
            ctx.moveTo(parent.x, parent.y);
            ctx.lineTo(node.x, node.y);
          }
        }
      }
      ctx.stroke();
    }

    // Draw highlight path edges
    if (this.highlightPath.size > 0 && !densityMode) {
      ctx.lineWidth = 2 / camera.zoom;
      ctx.strokeStyle = HIGHLIGHT_PATH_COLOR;
      ctx.beginPath();
      for (const hash of this.highlightPath) {
        const node = nodes.get(hash);
        if (node?.parentHash && this.highlightPath.has(node.parentHash)) {
          const parent = nodes.get(node.parentHash);
          if (parent) {
            ctx.moveTo(parent.x, parent.y);
            ctx.lineTo(node.x, node.y);
          }
        }
      }
      ctx.stroke();
    }

    // Draw nodes
    for (const p of visiblePoints) {
      const node = nodes.get(p.data);
      if (!node) continue;

      const isHighlight = this.highlightPath.has(p.data);
      const isCurrent = p.data === this.currentHash;

      ctx.beginPath();
      ctx.arc(p.x, p.y, isCurrent ? nodeRadius * 2 : nodeRadius, 0, Math.PI * 2);

      if (isCurrent) {
        ctx.fillStyle = CURRENT_NODE_COLOR;
      } else if (isHighlight) {
        ctx.fillStyle = HIGHLIGHT_PATH_COLOR;
      } else {
        ctx.fillStyle = STATUS_COLORS[node.status] ?? '#78909c';
      }
      ctx.fill();
    }

    ctx.restore();

    // HUD overlay
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '10px monospace';
    ctx.fillText(`nodes: ${nodes.size.toLocaleString()} | visible: ${visibleCount} | zoom: ${camera.zoom.toFixed(2)}`, 8, 14);
  }
}
