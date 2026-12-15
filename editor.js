import { SCENES, DURATION } from './episode.js';

// Interfaz del estudio: reproducción, línea de tiempo, escenas, cámara libre, luz, volumen, subtítulos y exportación.
export function initEditor(api) {
  const $ = id => document.getElementById(id);
  const scenes = $('scenes');
  SCENES.forEach((s, i) => { const b = document.createElement('button'); b.textContent = i + 1; b.title = s.name; b.onclick = () => api.seek(s.t0 + .01); scenes.appendChild(b); });
  $('play').onclick = () => api.toggle();
  $('restart').onclick = () => api.restart();
  $('start').onclick = () => { $('start').remove(); api.begin(); };
  const seek = $('seek');
  let dragging = false;
  seek.addEventListener('input', () => { dragging = true; api.seek(seek.value / 1000 * DURATION); });
  seek.addEventListener('change', () => { dragging = false; });
  $('sub').onclick = e => { e.currentTarget.classList.toggle('on'); api.setSubs(e.currentTarget.classList.contains('on')); };
  $('vol').oninput = e => api.setVolume(+e.target.value);
  $('light').oninput = e => api.setLight(+e.target.value);
  $('camfree').onclick = e => { e.currentTarget.classList.toggle('on'); api.setFree(e.currentTarget.classList.contains('on')); };
  $('export').onclick = () => api.exportVideo();
  // gestos de cámara libre: un dedo orbita, dos dedos hacen zoom
  const cv = $('view'), ptr = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { if (!api.isFree()) return; cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); });
  cv.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return; const p = ptr.get(e.pointerId); const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) api.orbit(-dx * .006, -dy * .006, 1);
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) api.orbit(0, 0, pinch / d); pinch = d; }
  });
  const up = e => { ptr.delete(e.pointerId); pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return {
    sync(t, playing, sceneIdx) {
      if (!dragging) seek.value = Math.round(t / DURATION * 1000);
      const m = Math.floor(t / 60), s = Math.floor(t % 60);
      $('tc').textContent = `${m}:${String(s).padStart(2, '0')} / 0:${DURATION}`;
      $('play').textContent = playing ? '❚❚' : '▶';
      [...scenes.children].forEach((b, i) => b.classList.toggle('on', i === sceneIdx));
    },
  };
}
