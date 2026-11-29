// physics.js — real rigid-body physics written for CRASH LAB: gravity,
// integration, SAT collision for boxes/polygons, circle collision, impulse
// resolution with friction and restitution, and angular dynamics.
import { materialOf } from './materials.js';

let NEXT_ID = 1;
export class Body {
  constructor(shape, x, y, opts = {}) {
    this.id = NEXT_ID++;
    this.shape = shape;                 // 'box' | 'circle' | 'poly'
    this.x = x; this.y = y;
    this.w = opts.w || 44; this.h = opts.h || 44; this.r = opts.r || 22;
    this.sides = opts.sides || 6;
    this.angle = opts.angle || 0;
    this.vx = opts.vx || 0; this.vy = opts.vy || 0; this.va = opts.va || 0;
    this.mat = opts.mat || 'wood';
    const m = materialOf(this.mat);
    this.friction = m.friction; this.restitution = m.restitution;
    this.isStatic = !!opts.static;
    this.isStar = !!opts.star; this.isTnt = !!opts.tnt;
    this.thruster = 0; this.broken = false; this.sleep = 0;
    const area = shape === 'circle' ? Math.PI * this.r * this.r : this.w * this.h;
    this.mass = this.isStatic ? Infinity : Math.max(0.2, area / 900 * m.density);
    this.invMass = this.isStatic ? 0 : 1 / this.mass;
    this.inertia = this.mass * (this.w * this.w + this.h * this.h) / 12;
    this.invInertia = this.isStatic ? 0 : 1 / Math.max(1, this.inertia);
    if (shape === 'circle') { this.inertia = 0.5 * this.mass * this.r * this.r; this.invInertia = this.isStatic ? 0 : 1 / this.inertia; }
  }
  vertices() {
    if (this.shape === 'circle') return [];
    const pts = [];
    const n = this.shape === 'poly' ? this.sides : 4;
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    for (let i = 0; i < n; i++) {
      let lx, ly;
      if (this.shape === 'poly') { const a = i / n * Math.PI * 2; lx = Math.cos(a) * this.r; ly = Math.sin(a) * this.r; }
      else { lx = (i === 0 || i === 3 ? -this.w / 2 : this.w / 2); ly = (i < 2 ? -this.h / 2 : this.h / 2); }
      pts.push({ x: this.x + lx * c - ly * s, y: this.y + lx * s + ly * c });
    }
    return pts;
  }
  radius() { return this.shape === 'circle' || this.shape === 'poly' ? this.r : Math.hypot(this.w, this.h) / 2; }
  speed() { return Math.hypot(this.vx, this.vy); }
}

function project(pts, ax, ay) { let lo = 1e9, hi = -1e9; for (const p of pts) { const d = p.x * ax + p.y * ay; if (d < lo) lo = d; if (d > hi) hi = d; } return [lo, hi]; }

// SAT collision between two bodies -> {nx,ny,depth} or null.
export function collide(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), rr = a.r + b.r;
    if (d === 0 || d >= rr) return null;
    return { nx: dx / d, ny: dy / d, depth: rr - d, px: a.x + dx / d * a.r, py: a.y + dy / d * a.r };
  }
  if (a.shape === 'circle' || b.shape === 'circle') {
    const circ = a.shape === 'circle' ? a : b, poly = a.shape === 'circle' ? b : a, flip = a.shape === 'circle' ? 1 : -1;
    const pts = poly.vertices(); let best = null;
    // closest point on polygon edges to circle centre
    let closest = null, cd = 1e18;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const ex = q.x - p.x, ey = q.y - p.y, L2 = ex * ex + ey * ey || 1;
      let t = ((circ.x - p.x) * ex + (circ.y - p.y) * ey) / L2; t = Math.max(0, Math.min(1, t));
      const cx = p.x + ex * t, cy = p.y + ey * t, d = Math.hypot(circ.x - cx, circ.y - cy);
      if (d < cd) { cd = d; closest = { x: cx, y: cy }; }
    }
    // also need centre-inside test via SAT on poly axes
    const inside = pointInPoly(circ.x, circ.y, pts);
    if (!inside && cd >= circ.r) return null;
    if (inside) {
      // push out along nearest edge normal
      let bd = 1e18, bn = null;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const ex = q.x - p.x, ey = q.y - p.y, L = Math.hypot(ex, ey) || 1;
        let nx = -ey / L, ny = ex / L;
        const d = (circ.x - p.x) * nx + (circ.y - p.y) * ny;
        if (Math.abs(d) < bd) { bd = Math.abs(d); bn = { nx: d < 0 ? -nx : nx, ny: d < 0 ? -ny : ny }; }
      }
      return { nx: bn.nx * flip, ny: bn.ny * flip, depth: bd + circ.r, px: circ.x, py: circ.y };
    }
    const nx = (circ.x - closest.x) / (cd || 1), ny = (circ.y - closest.y) / (cd || 1);
    return { nx: nx * flip, ny: ny * flip, depth: circ.r - cd, px: closest.x, py: closest.y };
  }
  const pa = a.vertices(), pb = b.vertices();
  let minDepth = 1e18, best = null;
  for (const pts of [pa, pb]) {
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      let ax = -(q.y - p.y), ay = q.x - p.x; const L = Math.hypot(ax, ay) || 1; ax /= L; ay /= L;
      const [loa, hia] = project(pa, ax, ay), [lob, hib] = project(pb, ax, ay);
      if (hia < lob || hib < loa) return null;
      const depth = Math.min(hia - lob, hib - loa);
      if (depth < minDepth) { minDepth = depth; const cx = (a.x - b.x) * ax + (a.y - b.y) * ay; best = { nx: cx > 0 ? -ax : ax, ny: cx > 0 ? -ay : ay }; }
    }
  }
  return { nx: best.nx, ny: best.ny, depth: minDepth, px: (a.x + b.x) / 2, py: (a.y + b.y) / 2 };
}
export function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function bodyContains(b, x, y) {
  if (b.shape === 'circle' || b.shape === 'poly') return Math.hypot(x - b.x, y - b.y) <= b.r + 4;
  const c = Math.cos(-b.angle), s = Math.sin(-b.angle), dx = x - b.x, dy = y - b.y;
  return Math.abs(dx * c - dy * s) <= b.w / 2 + 4 && Math.abs(dx * s + dy * c) <= b.h / 2 + 4;
}

// Resolve one contact with impulse, friction, restitution and torque.
export function resolveContact(a, b, hit) {
  const totalInv = a.invMass + b.invMass; if (totalInv === 0) return 0;
  const sep = hit.depth / totalInv;
  a.x -= hit.nx * sep * a.invMass; a.y -= hit.ny * sep * a.invMass;
  b.x += hit.nx * sep * b.invMass; b.y += hit.ny * sep * b.invMass;
  const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
  const vn = rvx * hit.nx + rvy * hit.ny;
  let impact = 0;
  if (vn < 0) {
    impact = -vn;
    const e = Math.max(a.restitution, b.restitution);
    const jimp = -(1 + e) * vn / totalInv;
    a.vx -= jimp * hit.nx * a.invMass; a.vy -= jimp * hit.ny * a.invMass;
    b.vx += jimp * hit.nx * b.invMass; b.vy += jimp * hit.ny * b.invMass;
    // friction along tangent + a little spin from off-centre hits
    const tx = -hit.ny, ty = hit.nx, vt = rvx * tx + rvy * ty;
    const mu = Math.sqrt(a.friction * b.friction);
    const jt = -vt * mu / totalInv;
    a.vx -= jt * tx * a.invMass; a.vy -= jt * ty * a.invMass;
    b.vx += jt * tx * b.invMass; b.vy += jt * ty * b.invMass;
    const lever = ((hit.px - a.x) * hit.ny - (hit.py - a.y) * hit.nx) - ((hit.px - b.x) * hit.ny - (hit.py - b.y) * hit.nx);
    a.va -= jimp * lever * a.invInertia * 0.002; b.va += jimp * lever * b.invInertia * 0.002;
  }
  return impact;
}
