// shots.js — deterministic staged scenes for the maker's screenshots.
// ?shot=title|collapse|toolbox|explosion — each builds a scene, steps the
// simulation a fixed number of frames and freezes a readable moment.
import { buildTower, buildPyramid } from './scenes.js';

export function stageShot(world, particles, name) {
  world.clearDynamic(); particles.clear();
  const title = document.getElementById('titleCard');
  if (title) title.style.display = name === 'title' ? 'block' : 'none';
  if (name === 'title') {
    buildTower(world);
    for (let i = 0; i < 18; i++) world.step(1 / 60);
  } else if (name === 'collapse') {
    const ball = buildTower(world);
    ball.vx = 330; ball.vy = -40;
    for (let i = 0; i < 40; i++) world.step(1 / 60);
    // freeze mid-collapse: lift a few upper blocks into the air, mid-tumble
    let n = 0;
    for (const b of world.bodies) {
      if (!b.isStatic && !b.isStar && b.y < world.groundY - 120 && n < 6) { b.angle += 0.4 + n * 0.16; b.x += n * 14 - 26; b.y -= 26 + n * 12; b.vx = 170; b.vy = -60; n++; }
    }
    particles.spawn(world.w * 0.52, world.groundY - 150, { n: 30, speed: 130, colors: ['#d99a4a', '#8a8f98', '#fff3d6'], life: 2 });
    particles.step(1 / 60, world.groundY);
  } else if (name === 'toolbox') {
    buildPyramid(world);
    // a rainbow of materials stacked at left, sand poured over them
    const gy = world.groundY, mats = ['wood', 'metal', 'ice', 'rubber', 'stone', 'explosive'];
    mats.forEach((m, i) => { const b = world.spawn('box', 452 + (i % 2) * 48, gy - 24 - Math.floor(i / 2) * 48, { w: 44, h: 44, mat: m }); if (m === 'explosive') b.isTnt = true; });
    for (let i = 0; i < 30; i++) particles.sandPour(476, gy - 210);
    // spring-suspended ball + a thruster box taking off, top-left sky
    const anchor = world.spawn('circle', 330, 120, { r: 7, static: true, mat: 'metal' });
    const orb = world.spawn('circle', 390, 210, { r: 21, mat: 'rubber' });
    world.addJoint(anchor, orb, 'spring');
    const boosted = world.spawn('box', 520, gy - 330, { w: 46, h: 34, mat: 'metal' }); boosted.thruster = 2400; boosted.angle = -0.25; boosted.vy = -190;
    for (let i = 0; i < 20; i++) { world.step(1 / 60); particles.step(1 / 60, world.groundY); }
  } else if (name === 'explosion') {
    buildPyramid(world);
    const tnt = world.spawn('box', world.w * 0.60, world.groundY - 250, { w: 40, h: 40, mat: 'explosive' }); tnt.isTnt = true;
    world.gravityDir = -1; // gravity flipped for extra chaos in the badge
    world.explode(world.w * 0.60, world.groundY - 130, 230, 560);
    particles.burst(world.w * 0.60, world.groundY - 130);
    for (let i = 0; i < 10; i++) { world.step(1 / 60); particles.step(1 / 60, world.groundY); }
    world.flash = 0.35;
  }
}
