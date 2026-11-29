// tools.js — what each toolbar choice means: spawn shapes and hand tools.
export const SPAWN_SHAPES = {
  box:   { shape: 'box',    w: 46, h: 46, label: 'Box' },
  ball:  { shape: 'circle', r: 23, label: 'Ball' },
  plank: { shape: 'box',    w: 118, h: 16, label: 'Plank' },
  poly:  { shape: 'poly',   r: 26, sides: 6, label: 'Polygon' },
  wheel: { shape: 'circle', r: 17, label: 'Wheel' },
  tnt:   { shape: 'box',    w: 42, h: 42, mat: 'explosive', tnt: true, label: 'TNT' },
};
export const HAND_TOOLS = ['drag', 'weld', 'spring', 'thruster', 'bomb', 'erase'];
export function describeTool(tool) {
  return {
    drag: 'Drag: grab, move and throw any body',
    weld: 'Weld: click two bodies to join them rigidly',
    spring: 'Spring: click two bodies to join them elastically',
    thruster: 'Thruster: click a body to fit a rocket booster',
    bomb: 'Bomb: click anywhere to detonate',
    erase: 'Erase: click a body to remove it',
  }[tool] || '';
}
