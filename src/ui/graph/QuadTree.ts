export interface Point {
  x: number;
  y: number;
  data: string; // node hash
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MAX_POINTS = 8;
const MAX_DEPTH = 12;

export class QuadTree {
  private boundary: Rect;
  private points: Point[] = [];
  private divided = false;
  private nw: QuadTree | null = null;
  private ne: QuadTree | null = null;
  private sw: QuadTree | null = null;
  private se: QuadTree | null = null;
  private depth: number;

  constructor(boundary: Rect, depth = 0) {
    this.boundary = boundary;
    this.depth = depth;
  }

  insert(point: Point): boolean {
    if (!this.contains(point)) return false;

    if (this.points.length < MAX_POINTS || this.depth >= MAX_DEPTH) {
      this.points.push(point);
      return true;
    }

    if (!this.divided) this.subdivide();

    return (
      this.nw!.insert(point) ||
      this.ne!.insert(point) ||
      this.sw!.insert(point) ||
      this.se!.insert(point)
    );
  }

  /** Query all points within a rectangle */
  queryRect(range: Rect, found: Point[] = []): Point[] {
    if (!this.intersects(range)) return found;

    for (const p of this.points) {
      if (
        p.x >= range.x &&
        p.x <= range.x + range.w &&
        p.y >= range.y &&
        p.y <= range.y + range.h
      ) {
        found.push(p);
      }
    }

    if (this.divided) {
      this.nw!.queryRect(range, found);
      this.ne!.queryRect(range, found);
      this.sw!.queryRect(range, found);
      this.se!.queryRect(range, found);
    }

    return found;
  }

  /** Find the nearest point to (px, py) within maxDist */
  queryNearest(px: number, py: number, maxDist: number): Point | null {
    const range: Rect = {
      x: px - maxDist,
      y: py - maxDist,
      w: maxDist * 2,
      h: maxDist * 2,
    };
    const candidates = this.queryRect(range);

    let best: Point | null = null;
    let bestDist = maxDist * maxDist;

    for (const p of candidates) {
      const dx = p.x - px;
      const dy = p.y - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        best = p;
      }
    }

    return best;
  }

  get totalPoints(): number {
    let count = this.points.length;
    if (this.divided) {
      count += this.nw!.totalPoints + this.ne!.totalPoints + this.sw!.totalPoints + this.se!.totalPoints;
    }
    return count;
  }

  private subdivide() {
    const { x, y, w, h } = this.boundary;
    const hw = w / 2;
    const hh = h / 2;
    const d = this.depth + 1;
    this.nw = new QuadTree({ x, y, w: hw, h: hh }, d);
    this.ne = new QuadTree({ x: x + hw, y, w: hw, h: hh }, d);
    this.sw = new QuadTree({ x, y: y + hh, w: hw, h: hh }, d);
    this.se = new QuadTree({ x: x + hw, y: y + hh, w: hw, h: hh }, d);
    this.divided = true;
  }

  private contains(point: Point): boolean {
    return (
      point.x >= this.boundary.x &&
      point.x <= this.boundary.x + this.boundary.w &&
      point.y >= this.boundary.y &&
      point.y <= this.boundary.y + this.boundary.h
    );
  }

  private intersects(range: Rect): boolean {
    return !(
      range.x > this.boundary.x + this.boundary.w ||
      range.x + range.w < this.boundary.x ||
      range.y > this.boundary.y + this.boundary.h ||
      range.y + range.h < this.boundary.y
    );
  }
}

/** Build a QuadTree from LayoutNodes */
export function buildQuadTree(
  nodes: Map<string, { x: number; y: number }>,
): QuadTree {
  // Find bounds
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes.values()) {
    if (n.x < minX) minX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.x > maxX) maxX = n.x;
    if (n.y > maxY) maxY = n.y;
  }

  const pad = 100;
  const qt = new QuadTree({
    x: minX - pad,
    y: minY - pad,
    w: maxX - minX + pad * 2,
    h: maxY - minY + pad * 2,
  });

  for (const [hash, n] of nodes) {
    qt.insert({ x: n.x, y: n.y, data: hash });
  }

  return qt;
}
