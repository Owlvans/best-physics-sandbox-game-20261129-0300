// input.js — mouse play: spawn on empty sky, drag & throw bodies, pick two
// bodies for weld/spring, fit thrusters, drop bombs, erase.
import { bodyContains } from './physics.js';
import { SPAWN_SHAPES } from './tools.js';

export class Input {
  constructor(canvas, world, state, particles) {
    this.c = canvas; this.world = world; this.state = state; this.particles = particles;
    this.drag = null; this.pick = null; this.px = 0; this.py = 0;
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.move(e));
    canvas.addEventListener('pointerup', e => this.up(e));
    window.addEventListener('keydown', e => this.key(e));
  }
  pos(e) { const r = this.c.getBoundingClientRect(); return { x: (e.clientX - r.left) * (this.c.width / r.width), y: (e.clientY - r.top) * (this.c.height / r.height) }; }
  topAt(x, y) { const bs = this.world.bodies; for (let i = bs.length - 1; i >= 0; i--) if (!bs[i].isStatic && bodyContains(bs[i], x, y)) return bs[i]; return null; }
  down(e) {
    const { x, y } = this.pos(e); this.px = x; this.py = y;
    const tool = this.state.tool, hit = this.topAt(x, y);
    if (tool === 'bomb') { this.world.explode(x, y, 200, 540); return; }
    if (tool === 'erase') { if (hit) this.world.remove(hit); return; }
    if (tool === 'thruster') { if (hit) { hit.thruster = hit.thruster ? 0 : 2600; this.particles.spawn(x, y, { n: 10, colors: ['#ff8a3d', '#ffd83d'] }); } return; }
    if (tool === 'weld' || tool === 'spring') {
      if (!hit) return;
      if (!this.pick) { this.pick = hit; this.particles.spawn(x, y, { n: 8, colors: ['#2dd4bf'] }); }
      else { this.world.addJoint(this.pick, hit, tool); this.pick = null; }
      return;
    }
    // drag tool: grab a body, or spawn the selected shape on empty sky
    if (hit) { this.drag = { body: hit, x, y, vx: 0, vy: 0 }; }
    else if (y > 70) {
      const def = SPAWN_SHAPES[this.state.spawn];
      const b = this.world.spawn(def.shape, x, y, { w: def.w, h: def.h, r: def.r, sides: def.sides, mat: def.mat || this.state.mat });
      if (def.tnt) b.isTnt = true;
      this.drag = { body: b, x, y, vx: 0, vy: 0 };
    }
  }
  move(e) {
    const { x, y } = this.pos(e);
    if (this.drag) {
      const d = this.drag; d.vx = (x - d.x) * 14; d.vy = (y - d.y) * 14;
      d.body.x = x; d.body.y = y; d.body.vx = d.vx; d.body.vy = d.vy; d.body.va *= 0.8; d.x = x; d.y = y;
    }
    this.px = x; this.py = y;
  }
  up() { if (this.drag) { this.drag.body.vx = this.drag.vx; this.drag.body.vy = this.drag.vy; this.drag = null; } }
  key(e) {
    const s = this.state;
    if (e.key === ' ') { e.preventDefault(); this.world.paused = !this.world.paused; }
    if (e.key === 'g' || e.key === 'G') this.world.gravityDir *= -1;
    if (e.key === 'c' || e.key === 'C') this.world.clearDynamic();
    if (e.key >= '1' && e.key <= '4') s.selectScene(['tower', 'pyramid', 'bridge', 'domino'][+e.key - 1]);
  }
}
