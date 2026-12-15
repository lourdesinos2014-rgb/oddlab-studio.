import * as THREE from 'three';
export const C = { green: 0x39ff14, blue: 0x2f6bff, violet: 0x8a4dff, graphite: 0x3a3f4b, steel: 0x9aa3b2, floor: 0x4a505e, wall: 0x5b6475 };
const cache = {};
export const mat = (name, color, o = {}) => cache[name] || (cache[name] = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, flatShading: true, ...o }));
export const emissive = (name, color, k = 1.5) => cache[name] || (cache[name] = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.4 }));

export function floorTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#4d5361'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? 255 : 0},${Math.random() < .5 ? 255 : 0},255,.03)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  x.strokeStyle = '#2a2e38'; x.lineWidth = 3; x.strokeRect(0, 0, 256, 256);
  x.strokeStyle = '#39ff14'; x.globalAlpha = .25; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 128); x.lineTo(256, 128); x.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 6); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function screenTexture(draw) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return { canvas: c, texture: t, draw: (time) => { draw(c.getContext('2d'), time); t.needsUpdate = true; } };
}
