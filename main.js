import * as THREE from 'three';
import { buildWorkshop } from './models/workshop.js';
import { makeHuman } from './characters/human.js';
import { makeRobot } from './characters/robot.js';
import { CameraRig } from './camera.js';
import { SCENES, LINES, SFX, DURATION, buildEpisode } from './episode.js';
import { AudioEngine } from './audio.js';
import { Exporter } from './export.js';
import { initEditor } from './editor.js';

const canvas = document.getElementById('view'), status = document.getElementById('status');
function fatal(e) { console.error(e); status.textContent = 'Error: ' + (e && e.message || e); }
window.addEventListener('error', ev => fatal(ev.error || ev.message));

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); }
catch (e) { fatal('WebGL no disponible en este navegador'); throw e; }
const dpr = () => Math.min(window.devicePixelRatio || 1, 1.75);
renderer.setPixelRatio(dpr());
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 9 / 16, .05, 80); scene.add(camera);
const refs = buildWorkshop(scene);
const human = makeHuman(), robot = makeRobot();
scene.add(human.root, robot.root);
human.teleport(-3.4, 0, -1); robot.teleport(7.5, 0, -1.2);
const camRig = new CameraRig(camera, SCENES, () => new THREE.Vector3());
const audio = new AudioEngine();
const ep = buildEpisode({ scene, refs, human, robot, camRig, camera });

const S = { t: 0, playing: false, subs: true, info: {}, lightK: 1, started: false };
const baseLight = { hemi: refs.lights.hemi.intensity, sun: refs.lights.sun.intensity, pl: refs.lights.pl.intensity, pg: refs.lights.pg.intensity };
const subsEl = document.getElementById('subs'), logoEl = document.getElementById('logo');

function resize() {
  if (exporter && exporter.active) return;
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(dpr()); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas); window.addEventListener('resize', resize);

function renderSubs() {
  const l = S.info.line;
  if (!S.subs || !l) { subsEl.innerHTML = ''; return; }
  subsEl.innerHTML = `<span class="${l.who === 'robot' ? 'r' : ''}">${l.who === 'robot' ? 'ROBOT: ' : ''}${l.text}</span>`;
}

let prevT = 0;
function step(dt, jump = false) {
  S.info = ep.apply(S.t, dt, jump);
  const L = refs.lights, k = S.lightK;
  L.hemi.intensity = baseLight.hemi * k; L.sun.intensity = baseLight.sun * k; L.pl.intensity = baseLight.pl * k; L.pg.intensity = baseLight.pg * k;
  audio.levels(S.info.machine, S.info.printer);
  renderSubs(); logoEl.classList.toggle('hidden', !(S.info.logo > 0)); logoEl.style.opacity = S.info.logo;
  renderer.render(scene, camera);
  if (exporter && exporter.active) exporter.afterRender(S.t);
  editor && editor.sync(S.t, S.playing, SCENES.indexOf(S.info.scene));
}

function fireEvents(a, b) {
  for (const [t, type] of SFX) if (t > a && t <= b) audio.sfx(type);
  LINES.forEach(l => { if (l.t0 > a && l.t0 <= b) audio.speak(l); });
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  try {
    if (S.playing) {
      prevT = S.t; S.t = Math.min(DURATION, S.t + dt);
      fireEvents(prevT, S.t);
      if (S.t >= DURATION) { S.playing = false; audio.stopMusic(); audio.pause(); }
      step(dt);
    } else step(0);
  } catch (e) { fatal(e); }
}

const api = {
  begin() { S.started = true; audio.init(); play(); },
  toggle() { if (!S.started) { S.started = true; audio.init(); } S.playing ? pause() : (S.t >= DURATION ? api.restart() : play()); },
  restart(forExport = false) { audio.init(); audio.flush(); S.t = 0; prevT = -1; step(0, true); S.playing = true; audio.resume(); audio.startMusic(0); fireEvents(-1, 0); },
  seek(t) { S.t = Math.max(0, Math.min(DURATION, t)); audio.flush(); step(0, true); if (S.playing) audio.startMusic(S.t); },
  setSubs(v) { S.subs = v; },
  setVolume(v) { audio.setVolume(v); },
  setLight(v) { S.lightK = v; },
  setFree(v) { camRig.free = v; camRig.orbit = { yaw: 0, pitch: 0, dist: 1 }; },
  isFree: () => camRig.free,
  orbit(dy, dp, dz) { const o = camRig.orbit; o.yaw += dy; o.pitch = Math.max(-1, Math.min(1, o.pitch + dp)); o.dist = Math.max(.3, Math.min(3, o.dist * dz)); },
  exportVideo() {
    if (exporter.active) return;
    try { exporter.start(1080, 1920); }
    catch (e) { try { exporter.start(720, 1280); } catch (e2) { fatal(e2); } }
  },
};
function play() { S.playing = true; audio.resume(); audio.startMusic(S.t); if (S.t < .05) fireEvents(-1, .05); }
function pause() { S.playing = false; audio.stopMusic(); audio.pause(); }

const exporter = new Exporter({ renderer, audio, getInfo: () => S.info, restart: api.restart, setStatus: m => { status.textContent = m; } });
exporter.onFinish = () => { S.playing = false; audio.stopMusic(); resize(); };
const editor = initEditor(api);
resize(); step(0, true); requestAnimationFrame(loop);
