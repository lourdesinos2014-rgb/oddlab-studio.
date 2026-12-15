import * as THREE from 'three';

// Esqueleto jerárquico: root > hips > torso > (head, shoulderL/R > elbowL/R > hand) ; hips > hipL/R > kneeL/R
// El personaje mira hacia +Z. Su izquierda es +X. Rotación X negativa en hombro = brazo hacia adelante/arriba.
export const JOINTS = ['torso', 'head', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'hipL', 'hipR', 'kneeL', 'kneeR'];

export class Character {
  constructor(name) {
    this.name = name;
    this.root = new THREE.Group();          // posición en el mundo + yaw
    this.body = new THREE.Group();          // rebote vertical
    this.root.add(this.body);
    this.j = {};                            // joints (Object3D)
    this.cur = {}; this.tgt = {};
    this.action = 'none'; this.actionT = 0; this.actionArg = null;
    this.talking = false; this.talkT = 0;
    this.yaw = 0; this.yawTarget = 0; this.faceLock = null; this.lookTarget = null;
    this.prev = new THREE.Vector3(); this.speed = 0; this.phase = 0; this.walkBlend = 0; this.runBlend = 0;
    this.bounce = 0; this.hold = { L: null, R: null };
    this.mouth = null; this.eyes = [];
  }
  joint(name, parent, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    this.j[name] = g; this.cur[name] = [0, 0, 0]; this.tgt[name] = [0, 0, 0]; return g;
  }
  mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  setAction(name, arg = null) { this.action = name; this.actionT = 0; this.actionArg = arg; }
  say(on) { this.talking = on; }
  face(v) { this.faceLock = v ? v.clone() : null; }
  look(v) { this.lookTarget = v ? v.clone() : null; }
  teleport(x, y, z) { this.root.position.set(x, y, z); this.prev.copy(this.root.position); }

  grab(obj, side = 'R') {
    this.release(side);
    const h = this.j['hand' + side]; h.add(obj); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); this.hold[side] = obj;
  }
  release(side = 'R', newParent = null) {
    const o = this.hold[side]; if (!o) return null;
    if (newParent) newParent.attach(o); else this.root.parent.attach(o);
    this.hold[side] = null; return o;
  }

  set(n, x = 0, y = 0, z = 0) { this.tgt[n] = [x, y, z]; }

  computePose(t) {
    const T = this.tgt, a = this.actionT, wb = this.walkBlend, rb = this.runBlend;
    for (const k of JOINTS) T[k] = [0, 0, 0];
    this.bounce = 0;
    const br = Math.sin(t * 2.2) * .02;
    // idle
    T.torso = [br, 0, 0]; T.head = [0, 0, 0]; T.shoulderL = [0, 0, -.08]; T.shoulderR = [0, 0, .08]; T.elbowL = [-.1, 0, 0]; T.elbowR = [-.1, 0, 0];
    // locomoción
    if (wb > .01) {
      const s = Math.sin(this.phase), c = Math.cos(this.phase);
      const amp = .55 + .35 * rb, arm = .5 + .7 * rb;
      T.hipL = [s * amp, 0, 0]; T.hipR = [-s * amp, 0, 0];
      T.kneeL = [Math.max(0, -c) * (.7 + .5 * rb), 0, 0]; T.kneeR = [Math.max(0, c) * (.7 + .5 * rb), 0, 0];
      T.shoulderL = [-s * arm, 0, -.08]; T.shoulderR = [s * arm, 0, .08];
      T.elbowL = [-.2 - rb * 1.0, 0, 0]; T.elbowR = [-.2 - rb * 1.0, 0, 0];
      T.torso = [.08 + rb * .25, Math.sin(this.phase) * .12, 0];
      this.bounce = Math.abs(Math.cos(this.phase)) * (.04 + .06 * rb);
    }
    // acción de la parte superior (sobrescribe brazos/torso/cabeza)
    const A = this.action;
    const arms = (Lx, Lz, Rx, Rz, eL = -.1, eR = -.1) => { T.shoulderL = [Lx, 0, Lz]; T.shoulderR = [Rx, 0, Rz]; T.elbowL = [eL, 0, 0]; T.elbowR = [eR, 0, 0]; };
    if (A === 'point') { arms(-.2, -.1, -1.45, .1, -.2, -.05); T.torso[1] = -.15; }
    else if (A === 'raise') { arms(-2.8 + Math.sin(a * 8) * .15, -.3, -2.8 - Math.sin(a * 8) * .15, .3, -.2, -.2); this.bounce = Math.abs(Math.sin(a * 8)) * .06; }
    else if (A === 'wave') { arms(-.1, -.1, -2.5, .5, -.1, -.6 + Math.sin(a * 10) * .5); }
    else if (A === 'hold') { arms(-.9, -.15, -.9, .15, -1.3, -1.3); T.torso[0] += .05; }
    else if (A === 'examine') { arms(-.85, -.1, -.95, .1, -1.5, -1.6); T.head = [.45, Math.sin(a * 2) * .35, 0]; T.torso[0] += .12; T.shoulderR[1] = Math.sin(a * 3) * .25; }
    else if (A === 'react') { arms(-1.0, -.8, -1.0, .8, -.3, -.3); T.torso[0] = -.25; T.head[1] = Math.sin(a * 14) * .3 * Math.max(0, 1 - a / 1.2); this.bounce = Math.max(0, .2 - a * .5); }
    else if (A === 'celebrate') { const s = Math.sin(a * 9); arms(-2.6 + s * .3, -.4, -2.6 - s * .3, .4, -.2, -.2); T.torso = [-.12, Math.sin(a * 4.5) * .3, Math.sin(a * 9) * .08]; this.bounce = Math.abs(Math.sin(a * 6)) * .28; T.hipL = [-Math.max(0, s) * .5, 0, 0]; T.hipR = [-Math.max(0, -s) * .5, 0, 0]; T.kneeL = [Math.max(0, s) * .9, 0, 0]; T.kneeR = [Math.max(0, -s) * .9, 0, 0]; }
    else if (A === 'work') { arms(-1.0 + Math.sin(a * 7) * .08, -.1, -1.25 + Math.sin(a * 9) * .15, .05, -.8, -.6); T.torso[0] += .1; }
    else if (A === 'install') { arms(-1.2, -.1, -1.35, .1, -.35 + Math.sin(a * 4) * .05, -.3); T.torso[0] += .12; T.head[0] = .15; }
    else if (A === 'present') { arms(-.3, -.1, -1.3, .45, -.3, -.5 + Math.sin(a * 3) * .06); T.torso[1] = -.18; }
    else if (A === 'shrug') { arms(-.3, -.9, -.3, .9, -1.2, -1.2); T.head[2] = Math.sin(a * 6) * .1; this.bounce = Math.abs(Math.sin(a * 5)) * .03; }
    else if (A === 'grab') { arms(-1.3, -.1, -1.4, .1, -.2, -.2); T.torso[0] += .12; }
    // gesticulación al hablar (si no hay acción que ocupe los brazos)
    if (this.talking) {
      const g = this.talkT;
      T.head[0] += Math.sin(g * 9) * .05; T.head[1] += Math.sin(g * 3.1) * .12; T.head[2] += Math.sin(g * 2.3) * .05;
      if (A === 'none' && wb < .2) { T.shoulderR = [-.7 + Math.sin(g * 5) * .35, 0, .3]; T.elbowR = [-.9 + Math.sin(g * 7) * .3, 0, 0]; T.shoulderL = [-.4 + Math.sin(g * 4.2) * .25, 0, -.25]; T.elbowL = [-.6, 0, 0]; }
    }
  }

  update(dt, t) {
    const p = this.root.position;
    const dx = p.x - this.prev.x, dz = p.z - this.prev.z;
    const v = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
    this.speed += (v - this.speed) * Math.min(1, dt * 10);
    this.prev.copy(p);
    this.walkBlend += ((this.speed > .15 ? 1 : 0) - this.walkBlend) * Math.min(1, dt * 10);
    this.runBlend += ((this.speed > 2.4 ? 1 : 0) - this.runBlend) * Math.min(1, dt * 8);
    this.phase += dt * (3 + this.speed * 2.2) * (this.walkBlend > .1 ? 1 : 0);
    this.actionT += dt; if (this.talking) this.talkT += dt;
    // orientación
    if (this.faceLock) this.yawTarget = Math.atan2(this.faceLock.x - p.x, this.faceLock.z - p.z);
    else if (this.speed > .3) this.yawTarget = Math.atan2(dx, dz);
    let d = this.yawTarget - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += d * Math.min(1, dt * 9); this.root.rotation.y = this.yaw;
    this.computePose(t);
    // cabeza mira a objetivo
    if (this.lookTarget) {
      const w = this.j.head.getWorldPosition(new THREE.Vector3()), dv = this.lookTarget.clone().sub(w);
      const loc = Math.atan2(dv.x, dv.z) - this.yaw; const ay = Math.max(-1, Math.min(1, Math.atan2(Math.sin(loc), Math.cos(loc))));
      this.tgt.head[1] += ay; this.tgt.head[0] += Math.max(-.4, Math.min(.5, -Math.atan2(dv.y, Math.hypot(dv.x, dv.z))));
    }
    const k = 1 - Math.exp(-dt * 14);
    for (const n of JOINTS) { const c = this.cur[n], g = this.tgt[n]; for (let i = 0; i < 3; i++) c[i] += (g[i] - c[i]) * k; this.j[n].rotation.set(c[0], c[1], c[2]); }
    this.body.position.y += (this.bounce - this.body.position.y) * Math.min(1, dt * 20);
    this.extra && this.extra(dt, t);
  }
}
