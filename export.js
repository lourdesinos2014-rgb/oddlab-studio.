import { DURATION } from './episode.js';

// Exportación 9:16 en tiempo real: compone WebGL + subtítulos + logo en un canvas 2D, lo graba con MediaRecorder
// junto con el audio sintetizado (música + efectos + "blips" de voz). La voz TTS del navegador NO se puede capturar.
export class Exporter {
  constructor({ renderer, audio, getInfo, restart, setStatus }) { Object.assign(this, { renderer, audio, getInfo, restart, setStatus }); this.active = false; }
  static pickMime() {
    if (typeof MediaRecorder === 'undefined') return null;
    const list = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return list.find(m => MediaRecorder.isTypeSupported(m)) || null;
  }
  start(W = 1080, H = 1920) {
    if (this.active) return;
    const mime = Exporter.pickMime();
    if (!mime) { this.setStatus('Este navegador no soporta MediaRecorder: no se puede exportar.'); return; }
    this.audio.init(); // asegura el contexto de audio
    this.comp = document.createElement('canvas'); this.comp.width = W; this.comp.height = H; this.cx = this.comp.getContext('2d');
    this.size = { W, H };
    this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false);
    const stream = this.comp.captureStream(30);
    if (this.audio.dest) this.audio.dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    this.chunks = [];
    try { this.rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: W >= 1080 ? 9e6 : 5e6 }); }
    catch (e) { this.rec = new MediaRecorder(stream); }
    this.mime = mime; this.rec.ondataavailable = e => e.data.size && this.chunks.push(e.data);
    this.rec.onstop = () => this.finish();
    this.rec.start(250); this.active = true; this.restart(true);
    this.setStatus(`Grabando ${W}×${H} (${mime.split(';')[0]})… no cierres la pestaña.`);
  }
  // se llama después de cada render mientras se graba
  afterRender(t) {
    if (!this.active) return;
    const { W, H } = this.size, x = this.cx, info = this.getInfo();
    x.drawImage(this.renderer.domElement, 0, 0, W, H);
    if (info.line) this.drawSub(x, info.line, W, H);
    if (info.logo > 0) this.drawLogo(x, info.logo, W, H, t);
    this.setStatus(`Grabando… ${t.toFixed(1)} / ${DURATION}s`);
    if (t >= DURATION - .02) setTimeout(() => this.stop(), 400);
  }
  drawSub(x, line, W, H) {
    const fs = Math.round(W * .05); x.font = `700 ${fs}px -apple-system,system-ui,sans-serif`; x.textAlign = 'center';
    const words = (line.who === 'robot' ? 'ROBOT: ' : '') + line.text, max = W * .84, rows = []; let cur = '';
    for (const w of words.split(' ')) { const tryL = cur ? cur + ' ' + w : w; if (x.measureText(tryL).width > max && cur) { rows.push(cur); cur = w; } else cur = tryL; } rows.push(cur);
    const lh = fs * 1.3, y0 = H * .9 - rows.length * lh;
    rows.forEach((r, i) => {
      const w = x.measureText(r).width + fs * .8; x.fillStyle = 'rgba(18,21,28,.8)'; x.beginPath(); x.roundRect ? x.roundRect(W / 2 - w / 2, y0 + i * lh - fs, w, lh, 12) : x.rect(W / 2 - w / 2, y0 + i * lh - fs, w, lh); x.fill();
      x.fillStyle = line.who === 'robot' ? '#39ff14' : '#fff'; x.fillText(r, W / 2, y0 + i * lh);
    });
  }
  drawLogo(x, a, W, H, t) {
    x.save(); x.globalAlpha = a; x.fillStyle = 'rgba(18,21,28,.82)'; x.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * .42, R = W * .13;
    const g = x.createRadialGradient(cx, cy, R * .3, cx, cy, R * 2.4 * (1 + Math.sin(t * 3) * .04)); g.addColorStop(0, 'rgba(57,255,20,.55)'); g.addColorStop(1, 'rgba(57,255,20,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * .42 : R, an = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); } x.closePath(); x.fillStyle = '#39ff14'; x.fill();
    x.fillStyle = '#fff'; x.font = `800 ${W * .13}px -apple-system,system-ui,sans-serif`; x.textAlign = 'center'; x.fillText('ODDLAB®', cx, H * .62);
    x.restore();
  }
  stop() { if (!this.active) return; this.active = false; try { this.rec.stop(); } catch (e) {} }
  finish() {
    const ext = this.mime.includes('mp4') ? 'mp4' : 'webm', blob = new Blob(this.chunks, { type: this.mime.split(';')[0] });
    const name = `ODDLAB_Ep01_La_Pieza_Imposible_9x16.${ext}`, url = URL.createObjectURL(blob);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); window.dispatchEvent(new Event('resize'));
    const st = document.getElementById('status'); st.textContent = `Listo (${(blob.size / 1e6).toFixed(1)} MB). `;
    const a = document.createElement('a'); a.href = url; a.download = name; a.textContent = `Descargar ${ext.toUpperCase()}`; a.style.color = '#39ff14'; st.appendChild(a);
    if (navigator.canShare) { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare({ files: [f] })) { const b = document.createElement('button'); b.textContent = 'Compartir / Guardar'; b.onclick = () => navigator.share({ files: [f] }).catch(() => {}); st.appendChild(b); } }
    this.onFinish && this.onFinish();
  }
}
