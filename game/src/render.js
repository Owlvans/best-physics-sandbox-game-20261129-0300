// render.js — draws the lab: gradient sky, blueprint grid, shaded bodies
// with material texture (wood grain, metal rivets, ice shine), springs,
// welds, stars, thruster flames, explosion flash and screen shake.
import { materialOf } from './materials.js';

export function drawWorld(ctx, world, particles, drag) {
  const W = world.w, H = world.h;
  const shx = world.shake ? (Math.random() - 0.5) * world.shake : 0;
  const shy = world.shake ? (Math.random() - 0.5) * world.shake : 0;
  ctx.save(); ctx.translate(shx, shy);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#232c42'); sky.addColorStop(0.7, '#2e3a56'); sky.addColorStop(1, '#3a4666');
  ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.strokeStyle = 'rgba(245,185,66,0.10)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 52); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 52; y < H; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // ground
  ctx.fillStyle = '#171b24'; ctx.fillRect(-20, world.groundY, W + 40, H - world.groundY + 20);
  ctx.fillStyle = '#f5b942'; ctx.fillRect(-20, world.groundY, W + 40, 4);
  ctx.fillStyle = 'rgba(255,243,214,0.25)';
  for (let x = 8; x < W; x += 36) ctx.fillRect(x, world.groundY + 12, 18, 4);
  // joints under bodies
  for (const j of world.joints) {
    if (j.kind === 'weld') { ctx.strokeStyle = '#e6edf7'; ctx.lineWidth = 5; ctx.setLineDash([]); }
    else { ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); }
    ctx.beginPath(); ctx.moveTo(j.a.x, j.a.y); ctx.lineTo(j.b.x, j.b.y); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const b of world.bodies) drawBody(ctx, b);
  if (particles) particles.draw(ctx);
  if (world.flash > 0) { ctx.fillStyle = `rgba(255,190,60,${world.flash * 0.26})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  if (drag && drag.body) {
    ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(drag.body.x, drag.body.y); ctx.lineTo(drag.x, drag.y); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  // gravity arrow badge
  ctx.fillStyle = 'rgba(32,38,52,0.92)'; ctx.fillRect(W / 2 - 92, H - 52, 184, 30);
  ctx.strokeStyle = '#f5b942'; ctx.strokeRect(W / 2 - 92, H - 52, 184, 30);
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 12px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(world.gravityDir > 0 ? '⬇ GRAVITY: DOWN' : '⬆ GRAVITY: FLIPPED!', W / 2, H - 32);
}
function pathOf(ctx, b) {
  ctx.beginPath();
  if (b.shape === 'circle') { ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); return; }
  const pts = b.vertices();
  ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.closePath();
}
export function drawBody(ctx, b) {
  const m = materialOf(b.mat);
  ctx.save(); pathOf(ctx, b);
  const g = ctx.createLinearGradient(b.x, b.y - b.radius(), b.x, b.y + b.radius());
  g.addColorStop(0, m.light); g.addColorStop(0.45, m.fill); g.addColorStop(1, m.dark);
  ctx.fillStyle = b.isStar ? '#ffd83d' : g; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = b.isStar ? '#a86e00' : 'rgba(10,12,18,0.65)'; ctx.stroke();
  ctx.clip();
  ctx.translate(b.x, b.y); ctx.rotate(b.angle);
  const hw = b.shape === 'circle' || b.shape === 'poly' ? b.r : b.w / 2, hh = b.shape === 'circle' || b.shape === 'poly' ? b.r : b.h / 2;
  if (b.mat === 'wood' && b.shape === 'box') { ctx.strokeStyle = 'rgba(90,50,10,0.5)'; ctx.lineWidth = 1.6; for (let y = -hh + 7; y < hh; y += 9) { ctx.beginPath(); ctx.moveTo(-hw, y); ctx.bezierCurveTo(-hw / 2, y + 2, hw / 2, y - 2, hw, y); ctx.stroke(); } }
  if (b.mat === 'metal') { ctx.fillStyle = 'rgba(20,26,38,0.55)'; for (const [rx, ry] of [[-hw + 7, -hh + 7], [hw - 7, -hh + 7], [-hw + 7, hh - 7], [hw - 7, hh - 7]]) { ctx.beginPath(); ctx.arc(rx, ry, 2.6, 0, 7); ctx.fill(); } }
  if (b.mat === 'ice') { ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-hw * 0.6, hh * 0.5); ctx.lineTo(hw * 0.1, -hh * 0.6); ctx.stroke(); }
  if (b.isTnt || b.mat === 'explosive') { ctx.fillStyle = '#fff3d6'; ctx.font = `900 ${Math.max(11, hh)}px Verdana`; ctx.textAlign = 'center'; ctx.fillText('TNT', 0, hh * 0.35); }
  if (b.thruster) { ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.moveTo(-7, hh); ctx.lineTo(0, hh + 20 + Math.random() * 10); ctx.lineTo(7, hh); ctx.fill(); }
  ctx.restore();
  if (b.isStar) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle); ctx.fillStyle = '#ffd83d'; ctx.strokeStyle = '#a86e00'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? b.r * 0.5 : b.r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  // motion streaks for fast bodies — force you can see
  if (!b.isStatic && b.speed() > 260) { ctx.strokeStyle = 'rgba(255,243,214,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.07, b.y - b.vy * 0.07); ctx.lineTo(b.x, b.y); ctx.stroke(); }
}
