// particles.js — sand grains, sparks, smoke and explosion debris bits.
// Cheap point physics: gravity, ground bounce, drag — hundreds at 60 Hz.
export class ParticleField {
  constructor() { this.bits = []; }
  spawn(x, y, opts = {}) {
    const n = opts.n || 1;
    for (let i = 0; i < n; i++) {
      if (this.bits.length > 900) this.bits.shift();
      const a = Math.random() * Math.PI * 2, sp = (opts.speed || 60) * (0.3 + Math.random());
      this.bits.push({
        x: x + (Math.random() - 0.5) * (opts.spread || 8), y: y + (Math.random() - 0.5) * (opts.spread || 8),
        vx: Math.cos(a) * sp + (opts.vx || 0), vy: Math.sin(a) * sp + (opts.vy || 0) - (opts.up || 0),
        life: 1, decay: 1 / (opts.life || 1.2), size: opts.size || 3,
        color: (opts.colors || ['#f5b942'])[i % (opts.colors || ['#f5b942']).length],
        grav: opts.grav !== undefined ? opts.grav : 500, sand: !!opts.sand,
      });
    }
  }
  burst(x, y) { this.spawn(x, y, { n: 46, speed: 340, life: 0.9, size: 4, colors: ['#ffdd66', '#ff8a3d', '#ff6b5e', '#fff3d6', '#8a8f98'] }); }
  sandPour(x, y) { this.spawn(x, y, { n: 7, speed: 14, life: 2.6, size: 3.4, colors: ['#e8c476', '#d9ab4e', '#f5d98f'], sand: true, vy: 30 }); }
  step(dt, groundY) {
    for (const p of this.bits) {
      p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > groundY - p.size) {
        p.y = groundY - p.size;
        if (p.sand) { p.vx *= 0.6; p.vy = 0; p.x += (Math.random() - 0.5) * 1.6; }
        else { p.vy *= -0.35; p.vx *= 0.7; }
      }
      p.life -= p.decay * dt;
    }
    this.bits = this.bits.filter(p => p.life > 0);
  }
  draw(ctx) {
    for (const p of this.bits) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
  clear() { this.bits = []; }
}
