// world.js — the simulation: bodies, springs/welds, gravity, explosions,
// breakable joints and the challenge stars. Steps the physics in substeps.
import { Body, collide, resolveContact } from './physics.js';

export class Joint {
  constructor(a, b, kind) {
    this.a = a; this.b = b; this.kind = kind; // 'spring' | 'weld'
    this.rest = Math.hypot(a.x - b.x, a.y - b.y);
    this.stiff = kind === 'weld' ? 0.5 : 0.06; this.broken = false;
  }
}
export class World {
  constructor(width, height) {
    this.w = width; this.h = height;
    this.bodies = []; this.joints = [];
    this.gravity = 900; this.gravityDir = 1; // 1 = down, -1 = up
    this.timeScale = 1; this.paused = false;
    this.groundY = height - 26; this.flash = 0; this.shake = 0;
    this.starsDown = 0; this.onImpact = null; this.onExplode = null;
    this.addWalls();
  }
  addWalls() {
    const H = this.h, W = this.w;
    this.floor = new Body('box', W / 2, H - 13, { w: W * 2, h: 26, static: true, mat: 'stone' });
    this.bodies.push(this.floor);
  }
  resize(w, h) { this.w = w; this.h = h; this.groundY = h - 26; if (this.floor) { this.floor.x = w / 2; this.floor.y = h - 13; this.floor.w = w * 2; } }
  spawn(shape, x, y, opts = {}) { const b = new Body(shape, x, y, opts); this.bodies.push(b); return b; }
  remove(b) { this.bodies = this.bodies.filter(v => v !== b); this.joints = this.joints.filter(j => j.a !== b && j.b !== b); }
  clearDynamic() { this.bodies = this.bodies.filter(b => b.isStatic); this.joints = []; this.starsDown = 0; }
  addJoint(a, b, kind) { if (a !== b) this.joints.push(new Joint(a, b, kind)); }
  explode(x, y, radius = 190, power = 520) {
    this.flash = 1; this.shake = 14;
    for (const b of this.bodies) {
      if (b.isStatic) continue;
      const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1;
      if (d < radius + b.radius()) {
        const f = power * (1 - d / (radius + b.radius())) * 3.2;
        b.vx += dx / d * f / Math.sqrt(b.mass); b.vy += dy / d * f / Math.sqrt(b.mass) - 120;
        b.va += (Math.random() - 0.5) * 6;
      }
    }
    // overstressed welds snap in a blast
    for (const j of this.joints) { const d = Math.hypot(j.a.x - x, j.a.y - y); if (d < radius) j.broken = true; }
    this.joints = this.joints.filter(j => !j.broken);
    if (this.onExplode) this.onExplode(x, y);
  }
  step(rawDt) {
    if (this.paused) return;
    const dt = Math.min(0.033, rawDt) * this.timeScale;
    const sub = 3, sdt = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (const b of this.bodies) {
        if (b.isStatic) continue;
        b.vy += this.gravity * this.gravityDir * sdt;
        if (b.thruster) { b.vx += Math.sin(b.angle) * -b.thruster * sdt * -1; b.vy -= Math.cos(b.angle) * b.thruster * sdt; }
        b.vx *= 0.999; b.vy *= 0.999; b.va *= 0.985;
        b.x += b.vx * sdt; b.y += b.vy * sdt; b.angle += b.va * sdt;
        if (b.x < 14) { b.x = 14; b.vx = Math.abs(b.vx) * 0.4; }
        if (b.x > this.w - 14) { b.x = this.w - 14; b.vx = -Math.abs(b.vx) * 0.4; }
        if (this.gravityDir > 0 && b.y < 70) { /* open sky */ }
      }
      // springs & welds
      for (const j of this.joints) {
        const dx = j.b.x - j.a.x, dy = j.b.y - j.a.y, d = Math.hypot(dx, dy) || 1;
        const diff = (d - j.rest) / d, f = diff * j.stiff * 0.5;
        if (j.kind === 'spring' && Math.abs(d - j.rest) > j.rest * 1.9) { j.broken = true; continue; }
        if (!j.a.isStatic) { j.a.x += dx * f * 2 * (j.b.isStatic ? 1 : 0.5); j.a.y += dy * f * 2 * (j.b.isStatic ? 1 : 0.5); }
        if (!j.b.isStatic) { j.b.x -= dx * f * 2 * (j.a.isStatic ? 1 : 0.5); j.b.y -= dy * f * 2 * (j.a.isStatic ? 1 : 0.5); }
      }
      this.joints = this.joints.filter(j => !j.broken);
      // collisions (two relaxation passes)
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < this.bodies.length; i++) for (let k = i + 1; k < this.bodies.length; k++) {
          const a = this.bodies[i], b = this.bodies[k];
          if (a.isStatic && b.isStatic) continue;
          const dx = b.x - a.x, dy = b.y - a.y, rr = a.radius() + b.radius();
          if (dx * dx + dy * dy > rr * rr) continue;
          const hit = collide(a, b); if (!hit) continue;
          const impact = resolveContact(a, b, hit);
          if (impact > 260 && pass === 0) {
            if ((a.isTnt || b.isTnt) && !a._boom && !b._boom) { const t = a.isTnt ? a : b; t._boom = true; setTimeout(() => { this.remove(t); this.explode(t.x, t.y, 170, 460); }, 60); }
            if (this.onImpact) this.onImpact((a.x + b.x) / 2, (a.y + b.y) / 2, impact);
          }
        }
      }
    }
    // challenge: a star counts as DOWN once it tips over or hits the ground hard
    for (const b of this.bodies) {
      if (b.isStar && !b._counted && (Math.abs(((b.angle % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) > 0.9 || b.y > this.groundY - 30)) {
        b._counted = true; this.starsDown++;
      }
    }
    this.flash = Math.max(0, this.flash - rawDt * 2.4);
    this.shake = Math.max(0, this.shake - rawDt * 30);
    this.bodies = this.bodies.filter(b => b.y < this.h + 300 && b.x > -200 && b.x < this.w + 200);
  }
}
