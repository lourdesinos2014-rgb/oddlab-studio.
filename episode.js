import * as THREE from 'three';
import { C, mat } from './materials.js';
import { makeGear } from './models/gear.js';
import { PART_SCALE } from './models/printer.js';
import { Bursts, makeHologram } from './effects.js';

// ===== DATOS DEL EPISODIO 01 (todo basado en tiempo absoluto, en segundos) =====
export const DURATION = 30;
const k = (t, pos, look, fov) => ({ t, pos, look, fov });
export const SCENES = [
  { name: 'Taller', t0: 0, t1: 4.2, cam: [
    k(0, [0, 3, 7.5], [0, 1.6, -4], 70), k(1.2, [-3, 2.4, 3.5], [-4.4, 1.3, -5.2], 58), k(2.4, [.5, 2.2, 2.6], [3.4, 1.3, -4.4], 55),
    k(3.4, [1, 1.9, 1.3], [-.2, 1.25, -2.9], 48), k(4.19, [.9, 1.75, .9], [-.1, 1.2, -2.9], 46)] },
  { name: 'Problema', t0: 4.2, t1: 9.6, cam: [
    k(4.2, [1.4, 1.8, -.4], [-.1, 1.4, -3.4], 46), k(5.6, [.9, 1.7, -.9], [0, 1.5, -3.7], 40), k(6.3, [.7, 1.6, -1.3], [0, 1.5, -3.7], 36),
    k(7.4, [.8, 1.5, -1], [.1, 1.2, -3.1], 42), k(8.6, [.5, 1.65, -1.3], [0, 1.35, -2.95], 34), k(9.59, [.45, 1.65, -1.3], [0, 1.35, -2.95], 33)] },
  { name: 'Robot', t0: 9.6, t1: 13.4, cam: [
    k(9.6, { f: 'robot', o: [-1.6, 1.3, 2.4] }, { f: 'robot', o: [0, .5, 0] }, 58), k(10.8, [2.6, 1.4, -.2], [.55, .9, -2.7], 46),
    k(12, [2, 1.1, -1], [1.15, .8, -2.6], 40), k(13.39, [1.6, 1.2, -1.1], [.9, .9, -2.7], 40)] },
  { name: 'CAD', t0: 13.4, t1: 17.4, cam: [
    k(13.4, [1.9, 1.5, -.8], [.6, 1.2, -2.6], 48), k(14.6, [1.4, 2.1, -1.5], [.62, 1.3, -2.62], 38),
    k(15.8, [1, 2.2, -1.75], [.62, 1.28, -2.62], 32), k(17.39, [.8, 2.15, -1.8], [.62, 1.28, -2.62], 28)] },
  { name: 'Impresión', t0: 17.4, t1: 21.8, cam: [
    k(17.4, { f: 'robot', o: [-1.8, 1.3, 2] }, { f: 'robot', o: [.4, .6, 0] }, 52), k(18.6, [3.2, 1.5, -.8], [3.6, 1.1, -4.2], 44),
    k(19.6, [4.4, 1.65, -2.9], [4, 1.25, -4.4], 40), k(21, [4.15, 1.5, -3.5], [4.03, 1.2, -4.4], 32), k(21.79, [4.2, 1.45, -3.45], [4.03, 1.18, -4.4], 30)] },
  { name: 'Instalación', t0: 21.8, t1: 25.8, cam: [
    k(21.8, [5, 1.7, -1.6], [3.6, 1, -3.6], 50), k(22.7, [5, 1.5, -2.2], [3.8, 1.1, -4], 38),
    k(23.5, { f: 'human', o: [-.6, 1.25, 2] }, { f: 'human', o: [0, 1, 0] }, 50), k(24.6, [1.9, 1.55, -.6], [.4, 1.4, -3.3], 42),
    k(25.3, [1, 1.65, -1.2], [0, 1.5, -3.65], 34), k(25.79, [.95, 1.62, -1.1], [0, 1.5, -3.6], 34)] },
  { name: 'Final', t0: 25.8, t1: 30, cam: [
    k(25.8, [.7, 1.5, -.6], [0, 1.3, -3.2], 44), k(27, [.6, 1.55, .2], [.1, 1.3, -3.2], 48), k(28.4, [1.2, 1.8, 2.2], [0, 1.3, -3.4], 54), k(30, [1.5, 2.2, 4.2], [0, 1.4, -3.4], 60)] },
];

export const LINES = [
  { t0: 6.0, t1: 8.9, who: 'human', text: '¡No puede ser! ¡No consigo esta pieza!' },
  { t0: 11.2, t1: 13.2, who: 'robot', text: 'Dejá de buscar. La fabricamos.' },
  { t0: 26.0, t1: 28.3, who: 'human', text: '¿Todo este quilombo por una piecita?' },
  { t0: 28.5, t1: 29.9, who: 'robot', text: 'Bienvenido a ODDLAB.' },
];

// eventos sonoros puntuales [t, tipo]
export const SFX = [[5.7, 'break'], [9.0, 'run'], [13.6, 'holo'], [15.6, 'scan'], [18.5, 'beep'], [21.45, 'done'], [23.7, 'jump'], [24.2, 'land'], [25.6, 'start'], [25.9, 'tada'], [29.0, 'logo']];

const HUMAN_POS = [[0, -3.4, 0, -1], [3.6, 0, 0, -2.95], [17.6, 0, 0, -2.95], [19.2, 2.6, 0, -3], [21.8, 2.6, 0, -3], [22.7, 3.75, 0, -3.55], [23.0, 3.75, 0, -3.55], [24.6, 1, 0, -2.8], [30, 1, 0, -2.8]];
const ROBOT_POS = [[0, 7.5, 0, -1.2], [9, 7, 0, -1.2], [10.7, 1.15, 0, -2.55], [17.2, 1.15, 0, -2.55], [18.8, 3.4, 0, -2.75], [22.2, 3.4, 0, -2.75], [23.7, .15, 0, -3], [24.2, .15, .94, -3.5], [30, .15, .94, -3.5]];
const HUMAN_FACE = [[0, null], [3.4, 'machine'], [9.9, 'robot'], [17.5, null], [19.3, 'printer'], [21.9, null], [22.6, 'printer'], [23.0, null], [24.5, 'robot'], [25.7, 'cam']];
const ROBOT_FACE = [[0, null], [10.6, 'human'], [17.3, null], [18.9, 'printer'], [22.1, null], [24.4, 'machine'], [27.9, 'human']];
const HUMAN_ACT = [[0, 'none'], [4.2, 'work'], [5.7, 'react'], [6.8, 'grab'], [7.3, 'examine'], [9.8, 'hold'], [14.8, 'point'], [16.6, 'grab'], [17.4, 'none'], [20, 'point'], [21.7, 'none'], [22.6, 'grab'], [23.05, 'hold'], [24.5, 'install'], [24.95, 'none'], [25.8, 'celebrate']];
const ROBOT_ACT = [[0, 'none'], [10.8, 'examine'], [11.9, 'none'], [12.8, 'present'], [17.2, 'none'], [19.0, 'point'], [22.0, 'none'], [24.4, 'grab'], [24.95, 'install'], [25.7, 'none'], [28.4, 'present']];

const ss = x => x * x * (3 - 2 * x);
function track(K, t, ease = true) {
  if (t <= K[0][0]) return K[0].slice(1);
  for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) {
    let u = (t - K[i][0]) / (K[i + 1][0] - K[i][0]); if (ease) u = ss(u);
    return K[i].slice(1).map((v, j) => v + (K[i + 1][j + 1] - v) * u);
  }
  return K[K.length - 1].slice(1);
}
const last = (K, t) => { let v = K[0][1], t0 = K[0][0]; for (const e of K) if (t >= e[0]) { v = e[1]; t0 = e[0]; } return [v, t0]; };
const clamp01 = x => Math.min(1, Math.max(0, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildEpisode(ctx) {
  const { scene, refs, human, robot, camRig, audio } = ctx;
  const P = refs.printer;
  const old = makeGear('old'), intact = makeGear('old'), fresh = makeGear('plastic');
  intact.userData.mesh.geometry = fresh.userData.mesh.geometry; // original antes de romperse: dientes completos, mismo diseño
  [old, fresh].forEach(g => { g.scale.setScalar(PART_SCALE); scene.add(g); });
  intact.scale.setScalar(PART_SCALE); refs.gearSlot.add(intact);
  fresh.visible = old.visible = false;
  const holo = makeHologram(); holo.scale.setScalar(.8); holo.position.set(.62, 1.3, -2.62); holo.visible = false; scene.add(holo);
  const bursts = new Bursts(scene, [
    { t: 5.7, pos: [0, 1.5, -3.6], n: 28, color: 0xffa13a, speed: 2.4, up: 1.5, life: 1.2 },
    { t: 5.72, pos: [0, 1.5, -3.6], n: 12, color: 0x9aa3b2, speed: 1.6, up: 1.2, life: 1.2 },
    { t: 13.6, pos: [.62, 1.3, -2.62], n: 18, color: 0x35e0ff, speed: 1.2, up: .3, life: 1.0 },
    { t: 21.45, pos: [4.0, 1.2, -4.4], n: 14, color: C.green, speed: 1.0, up: 1.4, life: 1.0 },
    { t: 25.6, pos: [0, 1.5, -3.6], n: 26, color: C.green, speed: 2.0, up: 1.6, life: 1.2 },
    { t: 25.9, pos: [1, 2.1, -2.8], n: 40, color: C.violet, speed: 3.0, up: 3.0, life: 2.0 },
    { t: 25.95, pos: [1, 2.1, -2.8], n: 40, color: C.blue, speed: 3.2, up: 3.2, life: 2.0 },
    { t: 25.98, pos: [1, 2.1, -2.8], n: 30, color: C.green, speed: 2.6, up: 3.4, life: 2.0 },
  ]);
  // velo de transición pegado a la cámara
  const fadeMat = new THREE.MeshBasicMaterial({ color: 0x12151c, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  const fadeQuad = new THREE.Mesh(new THREE.PlaneGeometry(4, 8), fadeMat); fadeQuad.position.z = -.3; fadeQuad.renderOrder = 999; ctx.camera.add(fadeQuad);

  const targets = { machine: V(0, 0, -4), printer: V(4, 0, -4.4), cam: V(1, 0, 6) };
  const tgt = n => n === 'robot' ? robot.root.position : n === 'human' ? human.root.position : targets[n];
  camRig.resolve = n => n === 'robot' ? robot.root.position : human.root.position;

  const wp = new THREE.Vector3(), wq = new THREE.Vector3();
  const handPos = (ch, side, out) => ch.j['hand' + side].getWorldPosition(out);
  const holder = new Map();
  function giveTo(obj, owner) {                       // owner: null (mundo) | [ch, side]
    const key = owner ? owner[0].name + owner[1] : 'world';
    if (holder.get(obj) === key) return;
    holder.set(obj, key);
    if (owner) { owner[0].hold[owner[1]] = null; owner[0].grab(obj, owner[1]); obj.rotation.set(Math.PI / 2, 0, 0); obj.position.set(0, -.05, .07); }
    else { for (const c of [human, robot]) for (const s of ['L', 'R']) if (c.hold[s] === obj) c.hold[s] = null; scene.attach(obj); }
  }
  const world = (obj, p, rx = 0, ry = 0) => { giveTo(obj, null); obj.position.set(...p); obj.rotation.set(rx, ry, 0); };
  const lerpTo = (obj, a, b, u) => { giveTo(obj, null); obj.position.lerpVectors(a, b, ss(u)); };

  let lastHumanAct = '', lastRobotAct = '', lastLine = -1;
  const mt = t => t < 5.7 ? t : t < 25.6 ? 5.7 : 5.7 + (t - 25.6); // reloj de la máquina (parada entre medias)

  function apply(t, dt, jump = false) {
    // ----- personajes -----
    const hp = track(HUMAN_POS, t), rp = track(ROBOT_POS, t);
    human.root.position.set(hp[0], hp[1], hp[2]);
    let ry = rp[1]; const ju = seg(t, 23.7, 24.2); if (ju > 0 && ju < 1) ry += Math.sin(ju * Math.PI) * .45;
    robot.root.position.set(rp[0], ry, rp[2]); robot.root.visible = t > 8.9;
    const hf = last(HUMAN_FACE, t)[0], rf = last(ROBOT_FACE, t)[0];
    human.face(hf ? tgt(hf) : null); robot.face(rf ? tgt(rf) : null);
    const [ha, hat] = last(HUMAN_ACT, t), [ra, rat] = last(ROBOT_ACT, t);
    if (ha !== lastHumanAct || Math.abs(human.actionT - (t - hat)) > .35) { human.setAction(ha); human.actionT = Math.max(0, t - hat); lastHumanAct = ha; }
    if (ra !== lastRobotAct || Math.abs(robot.actionT - (t - rat)) > .35) { robot.setAction(ra); robot.actionT = Math.max(0, t - rat); lastRobotAct = ra; }
    let li = -1; LINES.forEach((l, i) => { if (t >= l.t0 && t < l.t1) li = i; });
    human.say(li >= 0 && LINES[li].who === 'human'); robot.say(li >= 0 && LINES[li].who === 'robot');
    human.look(t > 10.2 && t < 17 ? V(.9, 1.2, -2.6) : t > 17.5 && t < 22 ? V(4, 1.2, -4.4) : null);
    robot.look(t > 10.6 && t < 12.2 ? human.j.head.getWorldPosition(wq) : null);
    if (jump) for (const c of [human, robot]) { c.prev.copy(c.root.position); c.speed = 0; c.walkBlend = 0; c.runBlend = 0; }
    human.update(dt, t); robot.update(dt, t);

    // ----- máquina del taller -----
    const m = mt(t) * 3.2;
    refs.mate.userData.mesh.rotation.y = -m + Math.PI / 16;
    intact.visible = t < 5.7; intact.rotation.y = m;
    refs.lamps.forEach((l, i) => { l.material.emissiveIntensity = 1 + Math.sin(t * (3 + i)) * .8; });

    // ----- engranaje roto (original) -----
    if (t < 5.7) old.visible = false;
    else {
      old.visible = true;
      if (t < 6.7) { const u = seg(t, 5.7, 6.7); giveTo(old, null); old.position.set(.3 * u, 1.5 - .51 * ss(u) + Math.sin(u * Math.PI) * .6, -3.7 + .25 * u); old.rotation.set(u * 9, u * 7, 0); }
      else if (t < 7.25) world(old, [.3, .99, -3.45], 0, .6);
      else if (t < 16.6) giveTo(old, [human, 'R']);
      else if (t < 17.1) { const u = seg(t, 16.6, 17.1); handPos(human, 'R', wp); giveTo(old, null); old.position.lerpVectors(wp, V(-.35, .99, -3.3), ss(u)); old.rotation.set(Math.PI / 2 * (1 - u), 0, 0); }
      else world(old, [-.35, .99, -3.3], 0, -.4);
    }
    // ----- engranaje nuevo -----
    const printDone = 21.45, pickT = 22.7;
    if (t < pickT) fresh.visible = false;
    else {
      fresh.visible = true;
      if (t < 23.05) { const u = seg(t, 22.7, 23.05); handPos(human, 'R', wp); lerpTo(fresh, V(4, 1.14, -4.4), wp, u); fresh.rotation.set(0, 0, 0); }
      else if (t < 24.5) giveTo(fresh, [human, 'R']);
      else if (t < 24.95) { const u = seg(t, 24.5, 24.95); handPos(robot, 'R', wp); handPos(human, 'R', wq); const a = wq.clone(); giveTo(fresh, null); fresh.position.lerpVectors(a, wp, ss(u)); fresh.rotation.set(Math.PI / 2, 0, 0); }
      else if (t < 25.6) { const u = seg(t, 24.95, 25.6); handPos(robot, 'R', wp); const a = wp.clone(); giveTo(fresh, null); fresh.position.lerpVectors(a, V(0, 1.5, -3.5), ss(u)); fresh.rotation.set(Math.PI / 2, 0, 0); }
      else { if (holder.get(fresh) !== 'slot') { holder.set(fresh, 'slot'); refs.gearSlot.add(fresh); fresh.position.set(0, 0, 0); fresh.rotation.set(0, 0, 0); } fresh.rotation.y = m; }
    }

    // ----- impresora principal y de fondo -----
    const p = seg(t, 18.6, 21.45), running = t > 18.4 && t < 21.5;
    P.pose(p, t, running);
    if (t >= pickT) { P.part.visible = false; P.hot.visible = false; }
    refs.bgPrinters.forEach(b => b.update(t));
    refs.screen.draw(t);

    // ----- holograma CAD / slicer -----
    const hv = t > 13.6 && t < 17.3; holo.visible = hv;
    if (hv) {
      const sc = ss(seg(t, 13.6, 14.1)) * (1 - ss(seg(t, 16.95, 17.3)));
      holo.scale.setScalar(.8 * Math.max(.001, sc));
      const d = holo.userData; d.inner.rotation.y = t * 1.3; d.ring.rotation.z = t * 2;
      const thick = .18 * .8, base = holo.position.y - thick / 2, up = seg(t, 15.6, 17.0);
      d.plane.constant = base - .002 + up * (thick + .004);
      d.scan.position.y = -thick / 2 + up * thick; d.scan.visible = up > 0 && up < 1;
      d.wire.material.opacity = t < 15.6 ? .95 : .45; d.beam.material.opacity = .12 + Math.sin(t * 8) * .03;
    }
    bursts.update(t);

    // ----- cámara, transición y luz -----
    camRig.shake = t > 5.7 && t < 6.2 ? .02 * (1 - (t - 5.7) / .5) : 0;
    camRig.apply(t);
    let f = 0; for (const s of SCENES.slice(1)) f = Math.max(f, 1 - Math.abs(t - s.t0) / .14); fadeMat.opacity = Math.max(0, f);
    return { line: li >= 0 ? LINES[li] : null, lineIndex: li, scene: camRig.sceneAt(t), logo: ss(seg(t, 29.0, 29.5)), machine: (t < 5.7 && t > 4.2) || t > 25.6 ? 1 : 0, printer: running ? 1 : 0 };
  }
  return { apply };
}
