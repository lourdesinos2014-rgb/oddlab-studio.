import * as THREE from 'three';
import { C, mat, emissive, floorTexture, screenTexture } from '../materials.js';
import { makePrinter } from './printer.js';
import { makeGear, GEAR } from './gear.js';

const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (rt, rb, h, m, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.castShadow = true; return o; };

function table(w, d, h = 0.9) {
  const g = new THREE.Group();
  g.add(box(w, 0.08, d, mat('top', 0x8a6b4a, { roughness: .8 }), 0, h, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.07, h, 0.07, mat('leg', C.steel, { metalness: .6 }), sx * (w / 2 - .06), h / 2, sz * (d / 2 - .06)));
  g.add(box(w - .1, 0.05, 0.05, mat('leg', C.steel), 0, 0.25, d / 2 - .06));
  return g;
}

function spool(color, r = 0.2) {
  const g = new THREE.Group();
  const m = mat('spl' + color, color, { roughness: .45 });
  const fl = mat('flange', 0x20242c);
  g.add(cyl(r * .6, r * .6, .16, m, 14).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) { const f = cyl(r, r, .02, fl, 16); f.rotation.z = Math.PI / 2; f.position.x = s * .09; g.add(f); }
  return g;
}

function shelf(w = 2.2) {
  const g = new THREE.Group();
  const post = mat('post', C.graphite);
  for (const s of [-1, 1]) g.add(box(.06, 2.2, .45, post, s * w / 2, 1.1, 0));
  const cols = [C.green, C.blue, C.violet, 0xe8ecf4, 0xff7a1a, C.green];
  for (let i = 0; i < 4; i++) {
    const y = .35 + i * .6;
    g.add(box(w, .05, .45, mat('shelf', 0x6b7284), 0, y, 0));
    if (i < 3) for (let k = 0; k < 5; k++) { const s = spool(cols[(i + k) % cols.length], .16 + (k % 2) * .03); s.position.set(-w / 2 + .3 + k * .4, y + .22, 0); g.add(s); }
    else { // cajas de componentes
      for (let k = 0; k < 4; k++) g.add(box(.35, .22, .3, mat('crate' + k, [C.blue, C.graphite, C.violet, 0x5a6275][k]), -w / 2 + .3 + k * .48, y + .14, 0));
    }
  }
  return g;
}

function tools(panel) {
  const g = new THREE.Group();
  const steel = mat('toolsteel', C.steel, { metalness: .7, roughness: .35 });
  for (let i = 0; i < 5; i++) {
    const h = new THREE.Group();
    h.add(cyl(.025, .025, .35, mat('handle' + i, [C.green, C.blue, C.violet, 0xff7a1a, 0xe8ecf4][i])));
    const head = box(.14, .07, .04, steel, 0, .2, 0); h.add(head);
    h.position.set(-.8 + i * .4, 1.8, 0); g.add(h);
  }
  g.add(box(2.2, .06, .06, mat('rail', C.graphite), 0, 1.55, 0));
  return g;
}

function computer(screen) {
  const g = new THREE.Group();
  g.add(box(.7, .45, .05, mat('mon', 0x1c2029), 0, 1.2, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.64, .4), new THREE.MeshBasicMaterial({ map: screen.texture }));
  scr.position.set(0, 1.2, .03); g.add(scr);
  g.add(box(.08, .2, .08, mat('stand', C.graphite), 0, .95, -.03));
  g.add(box(.3, .02, .2, mat('stand', C.graphite), 0, .86, 0));
  g.add(box(.55, .03, .18, mat('kb', 0x20242c), 0, .84, .4));
  g.add(box(.22, .4, .45, mat('pc', C.graphite), .65, 1.1, 0)); // torre
  const led = box(.03, .03, .01, emissive('led', C.green), .65, 1.2, .23); g.add(led);
  return g;
}

function windowFrame(w, h) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x8fc9ff }));
  g.add(glass);
  const f = mat('frame', 0x20242c);
  g.add(box(w + .1, .06, .08, f, 0, h / 2, 0.02), box(w + .1, .06, .08, f, 0, -h / 2, .02), box(.06, h, .08, f, -w / 2, 0, .02), box(.06, h, .08, f, w / 2, 0, .02), box(.04, h, .06, f, 0, 0, .02), box(w, .04, .06, f, 0, 0, .02));
  return g;
}

export function buildWorkshop(scene) {
  const W = new THREE.Group();
  scene.add(W);
  const refs = { spinners: [], lamps: [] };

  // piso, paredes, techo
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: .55, metalness: .15 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.position.set(0, 0, -1); W.add(floor);
  const wallM = mat('wall', C.wall, { roughness: .9 });
  W.add(box(16, 5, .2, wallM, 0, 2.5, -7));
  W.add(box(.2, 5, 12, mat('wallL', 0x535c6e, { roughness: .9 }), -8, 2.5, -1));
  W.add(box(.2, 5, 12, mat('wallR', 0x535c6e, { roughness: .9 }), 8, 2.5, -1));
  W.add(box(16, .2, 12, mat('ceil', 0x6c7587), 0, 5, -1));
  W.add(box(16, .35, .22, mat('base', C.graphite), 0, .17, -6.85)); // zócalo
  W.add(box(16, .08, .22, emissive('stripeG', C.green, 1.2), 0, 1.0, -6.88)); // franja neón verde
  W.add(box(.22, .08, 12, emissive('stripeV', C.violet, 1.2), -7.88, 1.0, -1));

  // ventanales (luz de día azulada)
  for (const x of [-4.5, 0, 4.5]) { const w = windowFrame(2.6, 1.8); w.position.set(x, 3, -6.88); W.add(w); }
  // vigas de techo + paneles luminosos
  for (let i = -2; i <= 2; i++) {
    W.add(box(.15, .2, 12, mat('beam', C.graphite), i * 3, 4.85, -1));
    const l = box(1.6, .05, .5, emissive('ceilLight', 0xeaf6ff, 2.2), i * 3, 4.75, -2.5); W.add(l);
  }
  // póster / logo ODDLAB
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 192;
  const lx = lc.getContext('2d'); lx.fillStyle = '#1b1f29'; lx.fillRect(0, 0, 512, 192);
  lx.fillStyle = '#39ff14'; lx.font = 'bold 96px system-ui'; lx.textAlign = 'center'; lx.fillText('ODDLAB®', 256, 125);
  lx.strokeStyle = '#8a4dff'; lx.lineWidth = 8; lx.strokeRect(6, 6, 500, 180);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.12), new THREE.MeshBasicMaterial({ map: lt })); sign.position.set(-8 + .12, 3, -1.5); sign.rotation.y = Math.PI / 2; W.add(sign);

  // estanterías
  const sh = shelf(); sh.position.set(-6.6, 0, -6.4); W.add(sh);
  const sh2 = shelf(); sh2.position.set(6.6, 0, -6.4); W.add(sh2);
  // panel de herramientas
  const tp = tools(); tp.position.set(-3.2, 0, -6.8); W.add(tp);
  // panel de control con luces
  const cp = new THREE.Group(); cp.add(box(1.2, 1.0, .12, mat('cp', C.graphite), 0, 1.7, 0));
  for (let i = 0; i < 6; i++) { const l = box(.1, .1, .03, emissive('cpl' + i, [C.green, C.blue, C.violet][i % 3], 1.8), -.4 + (i % 3) * .4, 1.95 - Math.floor(i / 3) * .25, .08); cp.add(l); refs.lamps.push(l); }
  for (let i = 0; i < 3; i++) { const k = cyl(.06, .06, .05, mat('knob', C.steel, { metalness: .7 })); k.rotation.x = Math.PI / 2; k.position.set(-.4 + i * .4, 1.4, .09); cp.add(k); }
  cp.position.set(2.0, 0, -6.8); W.add(cp);

  // mesa de computadora + CAD
  const dt = table(2.2, .9); dt.position.set(-4.6, 0, -5.2); W.add(dt);
  const scr = screenTexture((x, t) => {
    x.fillStyle = '#0e1320'; x.fillRect(0, 0, 256, 160);
    x.strokeStyle = '#2a3a5a'; x.lineWidth = 1; for (let i = 0; i < 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 160); x.stroke(); }
    x.strokeStyle = '#35e0ff'; x.lineWidth = 2; const cx = 128, cy = 84, r = 40;
    x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t * .5; x.lineTo(cx + Math.cos(a) * (i % 2 ? r : r + 9), cy + Math.sin(a) * (i % 2 ? r : r + 9) * .6); } x.closePath(); x.stroke();
    x.beginPath(); x.ellipse(cx, cy, 12, 7, 0, 0, 7); x.stroke();
    x.fillStyle = '#39ff14'; x.font = '10px monospace'; x.fillText('CAD  GEAR-16T  v3', 8, 14);
  });
  refs.screen = scr; scr.draw(0);
  const pc = computer(scr); pc.position.set(-4.6, 0, -5.3); W.add(pc);

  // mesa de trabajo del humano + máquina con engranaje
  const wt = table(2.4, 1.1); wt.position.set(0, 0, -4.0); W.add(wt);
  const mach = new THREE.Group();
  mach.add(box(1.3, .5, .8, mat('machBase', C.graphite), 0, 1.19, 0));
  mach.add(box(.9, .9, .35, mat('machBody', C.blue, { roughness: .5 }), 0, 1.9, -.2));
  mach.add(box(.35, .35, .3, emissive('machLed', C.violet, .8), .35, 1.55, .0));
  const belt = cyl(.07, .07, .85, mat('motor', 0x20242c)); belt.rotation.z = Math.PI / 2; belt.position.set(-.1, 1.5, .1); mach.add(belt);
  const axle = cyl(GEAR.rHole * .9, GEAR.rHole * .9, .5, mat('axle', C.steel, { metalness: .8 }), 10); axle.position.set(0, 1.5, .25); axle.rotation.x = Math.PI / 2; mach.add(axle);
  // engranaje vecino (conducido) que gira cuando la máquina funciona
  const mate = makeGear('old'); mate.userData.mesh.material = mat('mateGear', C.steel, { metalness: .6, roughness: .4 });
  mate.userData.mesh.geometry = makeGear('plastic').userData.mesh.geometry; // dientes completos
  mate.rotation.x = Math.PI / 2; mate.position.set(-.46, 1.5, .25); mate.scale.setScalar(.5); mach.add(mate);
  refs.mate = mate;
  const slot = new THREE.Group(); slot.rotation.x = Math.PI / 2; slot.position.set(0, 1.5, .25); mach.add(slot);
  refs.gearSlot = slot;
  mach.position.set(0, 0, -4.0); W.add(mach);
  refs.machine = mach; refs.machineLed = mach.children[2];
  refs.machPos = new THREE.Vector3(0, 1.5, -3.75);

  // mesa de la impresora
  const pt = table(2.0, 1.2); pt.position.set(4.0, 0, -4.4); W.add(pt);
  const P = makePrinter(); P.group.position.set(4.0, .94, -4.4); P.group.rotation.y = -.35; W.add(P.group);
  refs.printer = P;
  // impresoras de fondo (más pequeñas, imprimen en loop)
  refs.bgPrinters = [];
  [[-1.8, -6.2], [6.0, -2.2]].forEach(([x, z], i) => {
    const t = table(1.3, .9); t.position.set(x, 0, z); W.add(t);
    const bp = makePrinter(true); bp.group.position.set(x, .94, z); bp.group.scale.setScalar(.85); bp.group.rotation.y = i ? -1.2 : 0; W.add(bp.group); refs.bgPrinters.push(bp);
  });

  // mesa auxiliar con componentes mecánicos
  const at = table(1.6, .8); at.position.set(-2.4, 0, -2.2); W.add(at);
  const steel = mat('comp', C.steel, { metalness: .7, roughness: .35 });
  for (let i = 0; i < 4; i++) { const b = cyl(.08, .08, .1, steel); b.position.set(-2.9 + i * .22, .99, -2.1); W.add(b); }
  const pulley = cyl(.2, .2, .08, steel, 16); pulley.position.set(-2.1, .99, -2.3); W.add(pulley);
  const motor = cyl(.13, .13, .3, mat('nema', 0x20242c), 10); motor.rotation.z = Math.PI / 2; motor.position.set(-1.8, 1.05, -2.1); W.add(motor);
  const alu = box(.9, .04, .04, mat('alu', 0xb8c0cc, { metalness: .8, roughness: .3 }), -2.6, 1.0, -2.4); W.add(alu);

  // rieles de piso / cajas / barril para dar vida
  W.add(box(.7, .5, .5, mat('crateF', 0x5a6275), 6.6, .25, -.5), box(.5, .35, .5, mat('crateF2', C.blue), 6.6, .68, -.5));
  const barrel = cyl(.3, .3, .7, mat('barrel', C.violet)); barrel.position.set(-6.8, .35, -2); W.add(barrel);

  // luces
  const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x5a6275, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-3, 8, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 25; sun.shadow.radius = 4; sun.shadow.bias = -.0005;
  scene.add(sun);
  const pl = new THREE.PointLight(C.violet, 18, 10); pl.position.set(-4, 3, -3); scene.add(pl);
  const pg = new THREE.PointLight(C.green, 14, 9); pg.position.set(3, 3, -2); scene.add(pg);
  refs.lights = { hemi, sun, pl, pg };
  scene.background = new THREE.Color(0x3a4258);
  scene.fog = new THREE.Fog(0x3a4258, 16, 34);
  return refs;
}
