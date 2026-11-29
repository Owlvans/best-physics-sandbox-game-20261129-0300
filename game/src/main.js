// main.js — CRASH LAB boot: canvas, world, UI wiring, game loop, challenge HUD.
import { World } from './world.js';
import { ParticleField } from './particles.js';
import { drawWorld } from './render.js';
import { Input } from './input.js';
import { SCENES } from './scenes.js';
import { stageShot } from './shots.js';
import { describeTool } from './tools.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
function fit() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
fit();

const world = new World(canvas.width, canvas.height);
const particles = new ParticleField();
const state = {
  spawn: 'box', mat: 'wood', tool: 'drag',
  selectScene(name) { world.clearDynamic(); particles.clear(); SCENES[name](world); hideTitle(); },
};
world.onImpact = (x, y, v) => { if (v > 420) particles.spawn(x, y, { n: 6, speed: 90, colors: ['#fff3d6', '#f5b942'], life: 0.4 }); };
world.onExplode = (x, y) => particles.burst(x, y);

const input = new Input(canvas, world, state, particles);
window.addEventListener('resize', () => { fit(); world.resize(canvas.width, canvas.height); });

function pick(container, attr, fn) {
  document.querySelectorAll(`#${container} button`).forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll(`#${container} button`).forEach(b => b.classList.remove('sel'));
      btn.classList.add('sel'); fn(btn.dataset[attr]);
    });
  });
}
pick('spawnGrid', 'spawn', v => { state.spawn = v; state.tool = 'drag'; syncTools(); });
pick('matGrid', 'mat', v => { state.mat = v; });
pick('toolGrid', 'tool', v => { state.tool = v; document.getElementById('status').textContent = describeTool(v); });
function syncTools() { document.querySelectorAll('#toolGrid button').forEach(b => b.classList.toggle('sel', b.dataset.tool === state.tool)); }
syncTools();
document.querySelectorAll('#sceneList button').forEach(btn => btn.addEventListener('click', () => state.selectScene(btn.dataset.scene)));

let sandOn = false;
document.querySelectorAll('#worldbar button').forEach(btn => btn.addEventListener('click', () => {
  const k = btn.dataset.world;
  if (k === 'gravity' || k === 'flip') { world.gravityDir *= -1; btn.textContent = world.gravityDir > 0 ? '⬇ Gravity: DOWN' : '⬆ Gravity: UP!'; }
  if (k === 'slow') { world.timeScale = world.timeScale === 1 ? 0.35 : 1; btn.classList.toggle('on'); btn.textContent = world.timeScale === 1 ? '🐢 Slow Motion' : '🐢 Slow-Mo ON'; }
  if (k === 'pause') { world.paused = !world.paused; btn.textContent = world.paused ? '▶ Resume' : '⏸ Pause'; }
  if (k === 'sand') { sandOn = !sandOn; btn.classList.toggle('on'); }
  if (k === 'rain') { for (let i = 0; i < 14; i++) world.spawn(Math.random() < 0.5 ? 'circle' : 'box', 230 + Math.random() * (canvas.width - 460), 90 + Math.random() * 60, { r: 16, w: 34, h: 34, mat: ['wood', 'rubber', 'ice', 'metal'][i % 4] }); }
  if (k === 'boom') world.explode(canvas.width / 2, canvas.height / 2, 260, 620);
  if (k === 'clear') { world.clearDynamic(); particles.clear(); }
  hideTitle();
}));
function hideTitle() { const t = document.getElementById('titleCard'); if (t && !shotMode) t.style.display = 'none'; }

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
if (shotMode) { stageShot(world, particles, shotMode); world.paused = true; }
else { SCENES.tower(world); }

let last = performance.now(), pour = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (sandOn) { pour += dt; if (pour > 0.03) { pour = 0; particles.sandPour(canvas.width / 2 + (Math.random() - 0.5) * 30, 80); } }
  world.step(dt);
  particles.step(dt, world.groundY);
  drawWorld(ctx, world, particles, input.drag);
  document.getElementById('bodies').textContent = 'BODIES ' + world.bodies.filter(b => !b.isStatic).length;
  document.getElementById('stars').textContent = `STARS DOWN ${world.starsDown} / 3` + (world.starsDown >= 3 ? ' — YOU WIN! 🎉' : '');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
