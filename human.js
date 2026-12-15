import * as THREE from 'three';
import { Character } from './rig.js';
import { C } from '../materials.js';

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, metalness: 0, flatShading: true, ...o });

export function makeHuman() {
  const ch = new Character('human');
  const skin = M(0xe3a36b), shirt = M(0x3b4152), pants = M(0x26335c), shoe = M(0x39ff14, { roughness: .5 }), cap = M(C.blue, { roughness: .5 });
  const dark = M(0x15181f), lens = M(0x8ad0ff, { transparent: true, opacity: .55, roughness: .1 });

  const hips = ch.joint('hips', ch.body, 0, .55, 0);
  ch.mesh(B(.36, .16, .22), pants, hips, 0, .04, 0);
  // piernas
  for (const [s, side] of [[1, 'L'], [-1, 'R']]) {
    const hip = ch.joint('hip' + side, hips, s * .1, 0, 0);
    ch.mesh(B(.14, .28, .15), pants, hip, 0, -.14, 0);
    const knee = ch.joint('knee' + side, hip, 0, -.28, 0);
    ch.mesh(B(.125, .24, .13), pants, knee, 0, -.12, 0);
    ch.mesh(B(.15, .08, .24), shoe, knee, 0, -.26, .04);
  }
  // torso
  const torso = ch.joint('torso', hips, 0, .08, 0);
  ch.mesh(B(.4, .46, .24), shirt, torso, 0, .25, 0);
  ch.mesh(B(.41, .06, .25), M(C.blue), torso, 0, .06, 0);               // cinturón azul
  ch.mesh(B(.12, .16, .01), M(C.green, { emissive: C.green, emissiveIntensity: .4 }), torso, .08, .33, .125); // logo pecho
  // cabeza cuadrada
  const head = ch.joint('head', torso, 0, .5, 0);
  ch.mesh(B(.1, .06, .1), skin, head, 0, .02, 0);                       // cuello
  ch.mesh(B(.44, .42, .4), skin, head, 0, .27, 0);
  ch.mesh(B(.47, .13, .43), cap, head, 0, .47, 0);                      // gorra azul
  ch.mesh(B(.4, .035, .26), cap, head, 0, .43, .28);                    // visera
  // anteojos cuadrados
  for (const s of [-1, 1]) {
    const fr = ch.mesh(B(.15, .12, .02), dark, head, s * .1, .3, .205);
    ch.mesh(B(.12, .09, .022), lens, head, s * .1, .3, .212);
    ch.eyes.push(ch.mesh(B(.04, .05, .02), dark, head, s * .1, .3, .226));
  }
  ch.mesh(B(.06, .02, .02), dark, head, 0, .31, .205);                   // puente
  ch.brows = [-1, 1].map(s => ch.mesh(B(.13, .025, .02), M(0x4a3020), head, s * .1, .39, .205));
  ch.mouth = ch.mesh(B(.12, .03, .02), M(0x7a2d2d), head, 0, .13, .205);
  ch.mesh(B(.05, .07, .05), M(0xd18f58), head, 0, .22, .22);             // nariz
  // brazos
  for (const [s, side] of [[1, 'L'], [-1, 'R']]) {
    const sh = ch.joint('shoulder' + side, torso, s * .27, .44, 0);
    ch.mesh(B(.1, .1, .1), shirt, sh, 0, 0, 0);
    ch.mesh(B(.1, .26, .1), shirt, sh, 0, -.13, 0);
    const el = ch.joint('elbow' + side, sh, 0, -.26, 0);
    ch.mesh(B(.09, .24, .09), skin, el, 0, -.12, 0);
    const hand = ch.joint('hand' + side, el, 0, -.26, .02);
    ch.mesh(B(.11, .1, .11), skin, hand, 0, 0, 0);
    ch.mesh(B(.025, .07, .05), skin, hand, s * .06, 0, .02);              // pulgar
  }
  ch.body.traverse(o => { if (o.isMesh) o.castShadow = true; });
  let blink = 0, nextBlink = 2;
  ch.extra = (dt, t) => {
    nextBlink -= dt; if (nextBlink < 0) { blink = .12; nextBlink = 2 + Math.random() * 3; }
    blink = Math.max(0, blink - dt);
    ch.eyes.forEach(e => e.scale.y = blink > 0 ? .1 : 1);
    let open = 1, w = 1, br = 0;
    if (ch.talking) open = .6 + Math.abs(Math.sin(ch.talkT * 15)) * 2.4;
    if (ch.action === 'react') { open = 4; w = .6; br = .05; }
    if (ch.action === 'celebrate') { open = 3; w = 1.3; br = .03; }
    ch.mouth.scale.set(w, open, 1);
    ch.brows.forEach((b, i) => b.position.y = .39 + br + (ch.action === 'examine' ? Math.sin(t * 5) * .01 : 0));
  };
  return ch;
}
