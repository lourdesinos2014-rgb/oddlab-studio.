import * as THREE from 'three';
import { Character } from './rig.js';
import { C } from '../materials.js';

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .45, metalness: .25, flatShading: true, ...o });
const glow = (c, k = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k });

export function makeRobot() {
  const ch = new Character('robot');
  const green = M(0x2ecc10), dgreen = M(0x1f9a0b), steel = M(0x9aa3b2, { metalness: .7 }), dark = M(0x0a0c10, { roughness: .2 });
  const hips = ch.joint('hips', ch.body, 0, .26, 0);
  ch.mesh(B(.28, .08, .22), steel, hips, 0, 0, 0);
  for (const [s, side] of [[1, 'L'], [-1, 'R']]) {
    const hip = ch.joint('hip' + side, hips, s * .09, 0, 0);
    ch.mesh(B(.09, .13, .09), steel, hip, 0, -.07, 0);
    const knee = ch.joint('knee' + side, hip, 0, -.13, 0);
    ch.mesh(B(.08, .1, .08), dgreen, knee, 0, -.05, 0);
    ch.mesh(B(.13, .06, .2), green, knee, 0, -.12, .035);
  }
  const torso = ch.joint('torso', hips, 0, .04, 0);
  ch.mesh(B(.38, .32, .28), green, torso, 0, .17, 0);
  ch.mesh(B(.2, .12, .02), dark, torso, 0, .2, .145);                         // panel pecho
  ch.mesh(B(.05, .05, .02), glow(C.violet), torso, -.05, .2, .155);
  ch.mesh(B(.05, .05, .02), glow(C.blue), torso, .05, .2, .155);
  ch.mesh(B(.4, .04, .3), dgreen, torso, 0, .02, 0);
  const head = ch.joint('head', torso, 0, .34, 0);
  ch.mesh(B(.08, .05, .08), steel, head, 0, 0, 0);
  ch.mesh(B(.44, .32, .34), green, head, 0, .19, 0);
  ch.mesh(B(.36, .24, .02), dark, head, 0, .19, .175);                         // pantalla negra
  for (const s of [-1, 1]) { ch.eyes.push(ch.mesh(B(.07, .07, .02), glow(C.green, 2.5), head, s * .09, .22, .188)); }
  ch.mouth = ch.mesh(B(.14, .02, .02), glow(C.green, 2), head, 0, .12, .188);
  ch.mesh(B(.04, .06, .06), steel, head, .23, .19, 0); ch.mesh(B(.04, .06, .06), steel, head, -.23, .19, 0);
  const ant = ch.mesh(new THREE.CylinderGeometry(.012, .012, .14, 6), steel, head, 0, .42, 0);
  ch.tip = ch.mesh(new THREE.SphereGeometry(.04, 8, 6), glow(C.green, 3), head, 0, .5, 0);
  for (const [s, side] of [[1, 'L'], [-1, 'R']]) {
    const sh = ch.joint('shoulder' + side, torso, s * .25, .3, 0);
    ch.mesh(B(.1, .1, .1), steel, sh, 0, 0, 0);
    ch.mesh(B(.07, .18, .07), green, sh, 0, -.09, 0);
    const el = ch.joint('elbow' + side, sh, 0, -.18, 0);
    ch.mesh(B(.06, .17, .06), dgreen, el, 0, -.085, 0);
    const hand = ch.joint('hand' + side, el, 0, -.18, .01);
    ch.mesh(B(.09, .05, .09), steel, hand, 0, 0, 0);
    ch.mesh(B(.025, .07, .03), steel, hand, .035, -.05, 0);                    // pinza
    ch.mesh(B(.025, .07, .03), steel, hand, -.035, -.05, 0);
  }
  let blink = 0, nb = 2;
  ch.extra = (dt, t) => {
    nb -= dt; if (nb < 0) { blink = .1; nb = 2.5 + Math.random() * 3; } blink = Math.max(0, blink - dt);
    ch.eyes.forEach(e => e.scale.y = blink > 0 ? .1 : (ch.action === 'react' ? 1.4 : 1));
    ch.mouth.scale.set(ch.talking ? .5 + Math.abs(Math.sin(ch.talkT * 18)) * .9 : 1, ch.talking ? 1 + Math.abs(Math.sin(ch.talkT * 11)) * 3 : 1, 1);
    ch.tip.material.emissiveIntensity = 2 + Math.sin(t * 6) * 1.2;
    ch.j.head.rotation.z += Math.sin(t * 1.3) * .02;
  };
  ch.body.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return ch;
}
