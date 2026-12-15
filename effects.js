import * as THREE from 'three';
import { C, emissive } from './materials.js';
import { gearGeometry } from './models/gear.js';

// Ráfagas de partículas deterministas: la posición depende solo de (t - t0), así funcionan al arrastrar la línea de tiempo.
export class Bursts {
  constructor(scene, defs, max = 40) {
    this.defs = defs; this.items = [];
    const geo = new THREE.BoxGeometry(.03, .03, .03);
    defs.forEach((d, bi) => {
      const rnd = mulberry(bi * 977 + 13), list = [];
      for (let i = 0; i < d.n; i++) {
        const m = new THREE.Mesh(geo, emissive('sp' + d.color, d.color, 2.2)); m.visible = false; scene.add(m);
        const a = rnd() * Math.PI * 2, e = rnd() * 1.2 + .1, s = d.speed * (.4 + rnd() * .8);
        list.push({ m, v: new THREE.Vector3(Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + d.up, Math.sin(a) * Math.cos(e) * s), spin: rnd() * 10 });
      }
      this.items.push(list);
    });
  }
  update(t) {
    this.defs.forEach((d, bi) => {
      const age = t - d.t, on = age >= 0 && age < d.life;
      for (const p of this.items[bi]) {
        p.m.visible = on; if (!on) continue;
        p.m.position.set(d.pos[0] + p.v.x * age, Math.max(0, d.pos[1] + p.v.y * age - 4.9 * age * age), d.pos[2] + p.v.z * age);
        const k = 1 - age / d.life; p.m.scale.setScalar(.4 + k); p.m.rotation.set(age * p.spin, age * p.spin * .7, 0);
      }
    });
  }
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Proyección holográfica: el MISMO engranaje (geometría idéntica) en wireframe CAD + corte de "slicer" por capas.
export function makeHologram() {
  const g = new THREE.Group();
  const geo = gearGeometry(false);
  const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x35e0ff, wireframe: true, transparent: true, opacity: .9 }));
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const slice = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C.green, transparent: true, opacity: .75, clippingPlanes: [plane], side: THREE.DoubleSide }));
  slice.scale.setScalar(1.002);
  const inner = new THREE.Group(); inner.add(wire, slice); g.add(inner);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .006, 6, 48), new THREE.MeshBasicMaterial({ color: 0x35e0ff, transparent: true, opacity: .8 }));
  ring.rotation.x = Math.PI / 2; g.add(ring);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(.4, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x35e0ff, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = -.5; g.add(beam);
  // plano de corte visible
  const scan = new THREE.Mesh(new THREE.RingGeometry(.0, .55, 32), new THREE.MeshBasicMaterial({ color: 0xaaffcc, transparent: true, opacity: .35, side: THREE.DoubleSide }));
  scan.rotation.x = -Math.PI / 2; g.add(scan);
  g.userData = { wire, slice, inner, ring, beam, scan, plane };
  return g;
}
