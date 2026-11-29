// materials.js — the six build materials: density, grip, bounce and look.
export const MATERIALS = {
  wood:      { label: 'Wood',      density: 0.9, friction: 0.65, restitution: 0.18, fill: '#b5762e', dark: '#7c4c17', light: '#d99a4a' },
  metal:     { label: 'Metal',     density: 2.4, friction: 0.35, restitution: 0.32, fill: '#aab6c6', dark: '#68758a', light: '#e6edf7' },
  ice:       { label: 'Ice',       density: 0.8, friction: 0.04, restitution: 0.22, fill: '#aee6f7', dark: '#62b6d6', light: '#eafcff' },
  rubber:    { label: 'Rubber',    density: 0.7, friction: 0.9,  restitution: 0.88, fill: '#ff6b9d', dark: '#c93a68', light: '#ffa4c2' },
  stone:     { label: 'Stone',     density: 2.0, friction: 0.85, restitution: 0.08, fill: '#8a8f98', dark: '#565b64', light: '#b9bec7' },
  explosive: { label: 'Explosive', density: 1.0, friction: 0.55, restitution: 0.25, fill: '#e8452c', dark: '#9c2413', light: '#ff9a3d' },
};
export function materialOf(name) { return MATERIALS[name] || MATERIALS.wood; }
export const MATERIAL_NAMES = Object.keys(MATERIALS);
