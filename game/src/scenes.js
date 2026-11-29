// scenes.js — prebuilt constructions that collapse spectacularly:
// tower + wrecking ball, pyramid & ramp, bridge + car, domino run.
// Every scene also plants gold challenge stars on top.
export function star(world, x, y) {
  const s = world.spawn('poly', x, y, { r: 17, sides: 5, mat: 'metal' });
  s.isStar = true; s.restitution = 0.35; return s;
}
export function buildTower(world) {
  const cx = world.w * 0.52, gy = world.groundY;
  for (let row = 0; row < 7; row++) {
    const y = gy - 21 - row * 42, off = row % 2 ? 24 : 0;
    world.spawn('box', cx - 46 + off * 0, y, { w: 42, h: 40, mat: row % 3 === 0 ? 'wood' : row % 3 === 1 ? 'stone' : 'metal' });
    world.spawn('box', cx + 46, y, { w: 42, h: 40, mat: row % 3 === 1 ? 'wood' : 'ice' });
    if (row % 2 === 0) world.spawn('box', cx, y - 20, { w: 130, h: 16, mat: 'wood' });
  }
  star(world, cx, gy - 7 * 42 - 26);
  // wrecking ball on a spring chain from a crane arm
  const craneX = cx + 300;
  world.spawn('box', craneX, 120, { w: 16, h: 190, static: true, mat: 'metal' });
  world.spawn('box', craneX - 110, 66, { w: 240, h: 16, static: true, mat: 'metal' });
  const ball = world.spawn('circle', craneX - 170, 210, { r: 30, mat: 'metal' });
  ball.vx = 40;
  const anchor = world.spawn('circle', craneX - 110, 74, { r: 6, static: true, mat: 'metal' });
  world.addJoint(anchor, ball, 'spring');
  const link = world.spawn('circle', craneX - 150, 140, { r: 9, mat: 'metal' });
  world.addJoint(anchor, link, 'weld'); world.addJoint(link, ball, 'weld');
  return ball;
}
export function buildPyramid(world) {
  const cx = world.w * 0.60, gy = world.groundY, s = 44;
  for (let row = 0; row < 5; row++) {
    const n = 5 - row;
    for (let i = 0; i < n; i++) world.spawn('box', cx + (i - (n - 1) / 2) * (s + 2), gy - s / 2 - row * (s + 1), { w: s, h: s, mat: ['wood', 'stone', 'wood', 'metal', 'rubber'][(i + row) % 5] });
  }
  star(world, cx, gy - 5 * 45 - 18);
  // ramp + rolling boulder aimed at the pyramid
  const rx = world.w * 0.24;
  const ramp = world.spawn('box', rx, gy - 90, { w: 250, h: 16, static: true, mat: 'metal', angle: -0.32 });
  const rock = world.spawn('circle', rx - 90, gy - 190, { r: 26, mat: 'stone' });
  rock.vx = 30;
  return rock;
}
export function buildBridge(world) {
  const gy = world.groundY, x0 = world.w * 0.30, x1 = world.w * 0.78;
  world.spawn('box', x0 - 30, gy - 60, { w: 60, h: 120, static: true, mat: 'stone' });
  world.spawn('box', x1 + 30, gy - 60, { w: 60, h: 120, static: true, mat: 'stone' });
  let prev = null; const deckY = gy - 128;
  const anchorL = world.spawn('circle', x0 - 30, deckY, { r: 7, static: true, mat: 'metal' });
  const anchorR = world.spawn('circle', x1 + 30, deckY, { r: 7, static: true, mat: 'metal' });
  for (let i = 0; i < 7; i++) {
    const seg = world.spawn('box', x0 + 28 + i * ((x1 - x0 - 40) / 6), deckY, { w: 78, h: 15, mat: 'wood' });
    if (prev) world.addJoint(prev, seg, 'weld');
    if (i === 0) world.addJoint(anchorL, seg, 'weld');
    if (i === 6) world.addJoint(anchorR, seg, 'weld');
    prev = seg;
  }
  // little car: body + two wheels, welded, with a thruster-ready tail
  const carX = x0 - 120, carY = gy - 40;
  const body = world.spawn('box', carX, carY - 22, { w: 92, h: 26, mat: 'explosive' });
  world.spawn('box', carX + 6, carY - 44, { w: 44, h: 20, mat: 'ice' });
  const w1 = world.spawn('circle', carX - 30, carY, { r: 15, mat: 'rubber' });
  const w2 = world.spawn('circle', carX + 30, carY, { r: 15, mat: 'rubber' });
  world.addJoint(body, w1, 'weld'); world.addJoint(body, w2, 'weld');
  body.vx = 150; w1.vx = 150; w2.vx = 150; w1.va = 5; w2.va = 5;
  star(world, (x0 + x1) / 2, deckY - 30);
  return body;
}
export function buildDominoes(world) {
  const gy = world.groundY, x0 = world.w * 0.26;
  for (let i = 0; i < 11; i++) world.spawn('box', x0 + i * 52, gy - 32, { w: 14, h: 64, mat: i % 3 ? 'wood' : 'metal' });
  const ball = world.spawn('circle', x0 - 70, gy - 120, { r: 20, mat: 'rubber' });
  world.spawn('box', x0 - 96, gy - 70, { w: 150, h: 13, static: true, mat: 'metal', angle: 0.30 });
  const last = x0 + 10 * 52 + 70;
  world.spawn('box', last, gy - 21, { w: 90, h: 42, mat: 'wood' });
  star(world, last, gy - 62);
  world.spawn('box', last, gy - 100, { w: 40, h: 40, mat: 'explosive', tnt: false });
  const tnt = world.spawn('box', last + 2, gy - 142, { w: 38, h: 38, mat: 'explosive' }); tnt.isTnt = true;
  return ball;
}
export const SCENES = { tower: buildTower, pyramid: buildPyramid, bridge: buildBridge, domino: buildDominoes };
