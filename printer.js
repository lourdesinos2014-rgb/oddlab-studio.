import * as THREE from 'three';
import { C, mat, emissive } from '../materials.js';
import { gearGeometry, gearMats, GEAR } from './gear.js';

const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const cyl = (rt, rb, h, m, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.castShadow = true; return o; };

// Cilindro fino entre dos puntos locales (tubo Bowden / filamento / correas)
function link(mesh, a, b) {
  const d = new THREE.Vector3().subVectors(b, a);
  mesh.position.copy(a).addScaledVector(d, .5);
  mesh.scale.set(1, d.length(), 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}
const thin = (m, r = .008) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6), m); return o; };

export const BED_TOP = 0.2;      // altura de la cama (local)
export const PART_SCALE = 0.5;  // escala del engranaje sobre la cama
export const PART_H = GEAR.thick * PART_SCALE;

export function makePrinter(isBackground = false) {
  const g = new THREE.Group();
  const alu = mat('alu2', 0xb8c0cc, { metalness: .85, roughness: .3 });
  const blk = mat('pblack', 0x1c2029, { roughness: .5 });
  const frameM = mat('pframe', 0x2b303b);

  // Base (bastidor de aluminio) + caja de electrónica
  g.add(box(.78, .09, .78, frameM, 0, .045, 0));
  g.add(box(.78, .05, .05, alu, 0, .115, .36), box(.78, .05, .05, alu, 0, .115, -.36));
  const ctrl = box(.3, .16, .26, blk, .56, .1, .05); g.add(ctrl);   // caja control lateral
  // panel de control con pantalla y perilla
  const panel = box(.22, .2, .08, blk, .2, .14, .45); panel.rotation.x = -.35; g.add(panel);
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(.15, .08), new THREE.MeshBasicMaterial({ color: 0x39ff14 }));
  lcd.position.set(.2, .16, .495); lcd.rotation.x = -.35; g.add(lcd);
  const knob = cyl(.03, .03, .03, mat('knobP', C.blue)); knob.rotation.x = Math.PI / 2 - .35; knob.position.set(.2, .08, .5); g.add(knob);

  // Cama móvil (eje Y => se mueve en Z local)
  const bed = new THREE.Group(); g.add(bed);
  bed.add(box(.64, .03, .64, alu, 0, .16, 0));                       // carro de aluminio
  bed.add(box(.52, .012, .52, mat('glass', 0x2a3a52, { roughness: .2, metalness: .3 }), 0, BED_TOP - .02, 0)); // vidrio/PEI
  bed.add(box(.56, .012, .56, mat('pei', C.graphite), 0, BED_TOP - .03, 0));
  for (const [x, z] of [[-.26, -.26], [.26, -.26], [-.26, .26], [.26, .26]]) { const k = cyl(.025, .025, .03, mat('knobB', 0xff7a1a)); k.position.set(x, .18, z); bed.add(k); }
  const partAnchor = new THREE.Group(); partAnchor.position.set(0, BED_TOP - .02, 0); bed.add(partAnchor);

  // Pórtico vertical: dos columnas de aluminio + travesaño superior
  const lp = box(.06, .95, .06, alu, -.42, .52, -.05), rp = box(.06, .95, .06, alu, .42, .52, -.05);
  g.add(lp, rp, box(.9, .05, .06, alu, 0, 1.0, -.05));
  // motor Z + husillo
  const mz = box(.08, .08, .08, blk, -.42, .13, -.05); g.add(mz);
  const lead = cyl(.008, .008, .85, mat('lead', C.steel, { metalness: .8 })); lead.position.set(-.34, .55, -.05); g.add(lead);
  // soporte bobina (arriba)
  const holder = cyl(.012, .012, .2, alu); holder.rotation.z = Math.PI / 2; holder.position.set(.42, 1.1, -.05); g.add(holder);
  const spool = new THREE.Group();
  spool.add(cyl(.09, .09, .09, mat('spoolCore', C.green, { roughness: .4 }), 16).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) { const f = cyl(.14, .14, .012, mat('spoolFl', 0x20242c), 18); f.rotation.z = Math.PI / 2; f.position.x = s * .05; spool.add(f); }
  const mark = box(.02, .03, .02, mat('mark', 0xffffff), 0, .1, 0); spool.add(mark);
  spool.position.set(.42, 1.1, -.05); g.add(spool);

  // Eje X: perfil horizontal que sube con las capas
  const gantry = new THREE.Group(); g.add(gantry);
  gantry.add(box(.84, .045, .045, alu, 0, 0, -.05));               // perfil
  gantry.add(box(.84, .01, .02, mat('railX', C.steel, { metalness: .9 }), 0, .03, -.05));
  const mx = box(.09, .09, .09, blk, -.38, 0, -.05); gantry.add(mx);  // motor X
  for (const x of [-.42, .42]) gantry.add(box(.08, .07, .08, mat('wheelB', C.blue), x, 0, -.05)); // placas
  const beltX = box(.8, .006, .006, mat('belt', 0x15181f), 0, .045, -.03); gantry.add(beltX);

  // Cabezal de impresión
  const head = new THREE.Group(); gantry.add(head);
  head.add(box(.14, .13, .06, mat('carr', C.graphite), 0, -.02, .0));
  head.add(box(.07, .09, .07, mat('extr', C.blue), .05, .1, .02));         // extrusor
  const ex = cyl(.025, .025, .05, mat('extMot', 0x20242c)); ex.rotation.x = Math.PI / 2; ex.position.set(.05, .1, -.04); head.add(ex);
  const fan = box(.09, .09, .03, blk, 0, -.01, .06); head.add(fan);
  const fanRotor = cyl(.035, .035, .008, mat('fanR', C.violet), 8); fanRotor.rotation.x = Math.PI / 2; fanRotor.position.set(0, -.01, .08); head.add(fanRotor);
  const shroud = box(.1, .05, .06, mat('shroud', C.green, { roughness: .5 }), 0, -.08, .05); head.add(shroud);
  const hotend = box(.04, .07, .04, mat('heat', 0xc0c6d0, { metalness: .8, roughness: .3 }), 0, -.09, .0); head.add(hotend);
  const heater = box(.05, .035, .05, mat('block', 0xb26a2b, { metalness: .6 }), 0, -.13, 0); head.add(heater);
  const nozzle = new THREE.Mesh(new THREE.ConeGeometry(.014, .03, 8), emissive('nozzle', 0xffb347, .9)); nozzle.rotation.x = Math.PI; nozzle.position.set(0, -.16, 0); head.add(nozzle);
  const NOZZLE_DROP = .175; // distancia del eje del perfil hasta la punta

  // Tubo Bowden y filamento (se actualizan cada frame)
  const bowden = thin(mat('bowden', 0xf2f2f2, { roughness: .3 }), .009); g.add(bowden);
  const filament = thin(emissive('filamentM', C.green, .6), .004); g.add(filament);
  const spoolPt = new THREE.Vector3(.42, 1.1, -.05), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();

  // Pieza impresa (misma geometría del engranaje), recortada por capa
  let part = null, hot = null, clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), bandLo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  if (!isBackground) {
    const pm = gearMats.plastic(); pm.clippingPlanes = [clipPlane]; pm.side = THREE.DoubleSide;
    part = new THREE.Mesh(gearGeometry(false), pm); part.scale.setScalar(PART_SCALE); part.position.y = PART_H / 2; part.castShadow = true;
    partAnchor.add(part);
    const hm = new THREE.MeshBasicMaterial({ color: 0xfff1a0, clippingPlanes: [clipPlane, bandLo], side: THREE.DoubleSide });
    hot = new THREE.Mesh(part.geometry, hm); hot.scale.copy(part.scale); hot.position.copy(part.position); hot.scale.multiplyScalar(1.004); partAnchor.add(hot);
    part.visible = hot.visible = false;
  }
  // pila genérica para impresoras de fondo
  let stub = null;
  if (isBackground) { stub = cyl(.08, .08, .01, mat('stub', C.violet), 10); stub.position.y = BED_TOP - .01; partAnchor.add(stub); }

  const state = { progress: 0, nozzleWorld: new THREE.Vector3(), active: false, spoolSpin: 0 };

  // p: 0..1 de progreso de impresión; t: tiempo (s). Mueve eje X, cama (Y), gantry (Z), filamento.
  function pose(p, t, running = true) {
    const layer = Math.min(1, p);
    g.updateMatrixWorld(true);
    const printH = PART_H * layer;
    const zLayer = BED_TOP - .02 + printH + .001;
    // trayectoria tipo raster: X rápido, cama en Z más lento
    const rx = running ? Math.sin(t * 7.3) * .12 : 0;
    const bz = running ? Math.sin(t * 2.9) * .12 : 0;
    head.position.x = rx;
    bed.position.z = bz;
    const gy = zLayer + NOZZLE_DROP;
    gantry.position.y = gy;
    lead.rotation.y = t * 6;
    fanRotor.rotation.z = running ? t * 40 : 0;
    spool.rotation.x = running ? t * .9 : spool.rotation.x;
    // Bowden: de la bobina al extrusor
    tmpA.set(.42, 1.08, -.05); head.getWorldPosition(tmpB); g.worldToLocal(tmpB); tmpB.y += .1; tmpB.x += .05;
    link(bowden, tmpA, tmpB);
    tmpA.set(.42, 1.1, -.05); tmpB.y -= .02; link(filament, tmpA, tmpB);
    filament.visible = bowden.visible = true;
    // pieza
    if (part) {
      part.visible = hot.visible = layer > 0.002;
      g.updateMatrixWorld(true);
      const wy = partAnchor.localToWorld(new THREE.Vector3(0, 0, 0)).y;
      const sc = g.getWorldScale(new THREE.Vector3()).y;
      const lim = wy + printH * sc;
      clipPlane.constant = lim;            // conserva y < lim
      bandLo.constant = -(lim - .008 * sc); // y > lim - banda
      hot.visible = layer > .002 && layer < .999;
      part.rotation.y = 0;
    }
    if (stub) { const hh = .05 + .04 * Math.abs(Math.sin(t * .3)); stub.scale.y = hh / .01; stub.position.y = BED_TOP - .02 + hh / 2; }
    nozzle.material.emissiveIntensity = running ? .9 + Math.sin(t * 20) * .3 : .2;
    head.getWorldPosition(state.nozzleWorld); state.nozzleWorld.y -= .16;
  }
  pose(0, 0, false);
  return { group: g, pose, part, hot, head, bed, spool, state, partAnchor, nozzle, update: (t) => isBackground && pose(0, t + 1.3, true) };
}
