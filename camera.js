import * as THREE from 'three';

// Cámara cinematográfica: keyframes por escena con interpolación Hermite (Catmull-Rom).
// pos/look pueden ser [x,y,z] o {f:'robot', o:[x,y,z]} (seguimiento de un personaje/objeto).
const ease = x => x * x * (3 - 2 * x);
export class CameraRig {
  constructor(camera, scenes, resolve) { this.cam = camera; this.scenes = scenes; this.resolve = resolve; this.free = false; this.tmp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; this.look = new THREE.Vector3(); this.orbit = { yaw: 0, pitch: 0, dist: 1 }; this.shake = 0; }
  v(k, out) { if (Array.isArray(k)) return out.set(k[0], k[1], k[2]); const b = this.resolve(k.f); return out.copy(b).add(new THREE.Vector3(...k.o)); }
  hermite(p0, p1, p2, p3, u, out, t0, t1, t2, t3) {
    // tangentes tipo Catmull-Rom no uniforme
    const m1 = new THREE.Vector3().subVectors(p2, p0).multiplyScalar((t2 - t1) / Math.max(1e-4, t2 - t0));
    const m2 = new THREE.Vector3().subVectors(p3, p1).multiplyScalar((t2 - t1) / Math.max(1e-4, t3 - t1));
    const u2 = u * u, u3 = u2 * u;
    out.copy(p1).multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(m1, u3 - 2 * u2 + u).addScaledVector(p2, -2 * u3 + 3 * u2).addScaledVector(m2, u3 - u2);
    return out;
  }
  sceneAt(t) { for (let i = this.scenes.length - 1; i >= 0; i--) if (t >= this.scenes[i].t0) return this.scenes[i]; return this.scenes[0]; }
  evaluate(t) {
    const sc = this.sceneAt(t), K = sc.cam;
    let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
    const u = b.t === a.t ? 1 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
    const k0 = K[Math.max(0, i - 1)], k3 = K[Math.min(K.length - 1, i + 2)];
    const [A, B, Cc, D] = this.tmp; const pos = new THREE.Vector3(), look = new THREE.Vector3();
    const s = u; // Hermite ya produce arranque/parada suaves por tangentes
    for (const [key, out] of [['pos', pos], ['look', look]]) {
      this.hermite(this.v(k0[key], new THREE.Vector3()), this.v(a[key], new THREE.Vector3()), this.v(b[key], new THREE.Vector3()), this.v(k3[key], new THREE.Vector3()), s, out, k0.t, a.t, b.t, k3.t);
    }
    const fov = a.fov + (b.fov - a.fov) * ease(u);
    return { pos, look, fov, scene: sc };
  }
  apply(t) {
    const e = this.evaluate(t);
    if (!this.free) {
      this.cam.position.copy(e.pos); this.look.copy(e.look);
      if (this.shake > 0) { this.cam.position.x += Math.sin(t * 90) * this.shake; this.cam.position.y += Math.cos(t * 77) * this.shake; }
      this.cam.fov = e.fov;
    } else {
      // cámara libre: orbitar alrededor de la mirada actual
      const base = this.orbitBase || { pos: e.pos, look: e.look };
      const off = base.pos.clone().sub(base.look); const r = off.length() * this.orbit.dist;
      const sph = new THREE.Spherical().setFromVector3(off); sph.radius = r; sph.theta += this.orbit.yaw; sph.phi = Math.min(2.8, Math.max(.2, sph.phi + this.orbit.pitch));
      this.cam.position.copy(base.look).add(new THREE.Vector3().setFromSpherical(sph)); this.look.copy(base.look);
      this.cam.fov = e.fov;
    }
    this.orbitBase = { pos: e.pos.clone(), look: e.look.clone() };
    this.cam.lookAt(this.look); this.cam.updateProjectionMatrix();
    return e;
  }
}
