import * as THREE from 'three';

// Parámetros ÚNICOS del engranaje: usados en las 5 etapas (roto, CAD, slicer, impreso, instalado).
export const GEAR = { teeth: 16, rOuter: 0.5, rRoot: 0.41, rHole: 0.12, thick: 0.18, hub: 0.2 };

function gearShape(missing = []) {
  const { teeth, rOuter, rRoot, rHole } = GEAR;
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  let first = true;
  const add = (r, a) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; first ? (s.moveTo(x, y), first = false) : s.lineTo(x, y); };
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const rt = missing.includes(i) ? rRoot : rOuter;
    add(rRoot, a - step * 0.5);
    add(rRoot, a - step * 0.22);
    add(rt, a - step * 0.14);
    add(rt, a + step * 0.14);
    add(rRoot, a + step * 0.22);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, rHole, 0, Math.PI * 2, true);
  s.holes.push(hole);
  // ranuras de aligeramiento (detalle mecánico)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, p = new THREE.Path();
    p.absarc(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.06, 0, Math.PI * 2, true);
    s.holes.push(p);
  }
  return s;
}

export function gearGeometry(broken = false) {
  const g = new THREE.ExtrudeGeometry(gearShape(broken ? [2, 3, 4, 10] : []), {
    depth: GEAR.thick, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 6,
  });
  g.translate(0, 0, -GEAR.thick / 2);
  g.rotateX(-Math.PI / 2); // eje del engranaje = Y (apoyado sobre una mesa)
  return g;
}

export const gearMats = {
  plastic: () => new THREE.MeshStandardMaterial({ color: 0x39ff14, roughness: 0.55, metalness: 0.05, flatShading: true }),
  old: () => new THREE.MeshStandardMaterial({ color: 0x7d8594, roughness: 0.7, metalness: 0.2, flatShading: true }),
  holo: () => new THREE.MeshBasicMaterial({ color: 0x35e0ff, wireframe: true, transparent: true, opacity: 0.85 }),
};

export function makeGear(kind = 'plastic') {
  const broken = kind === 'old';
  const g = new THREE.Group();
  const m = new THREE.Mesh(gearGeometry(broken), gearMats[kind]());
  m.castShadow = true;
  g.add(m);
  g.userData.mesh = m;
  return g;
}
