// Sonido 100% sintetizado con WebAudio (sin archivos ni servicios) + voces del navegador (speechSynthesis).
export class AudioEngine {
  constructor() { this.ctx = null; this.vol = .8; this.voices = []; this.ttsOn = true; this.exporting = false; }
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(c.destination);
    this.dest = c.createMediaStreamDestination(); // para exportar (sin la voz TTS: el navegador no la expone)
    this.bus = c.createGain(); this.bus.connect(this.master); this.bus.connect(this.dest);
    this.musicG = c.createGain(); this.musicG.gain.value = .28; this.musicG.connect(this.bus);
    this.fx = c.createGain(); this.fx.connect(this.bus);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.hum = this.loopHum(); this.printerSnd = this.loopPrinter();
    const load = () => { this.voices = speechSynthesis.getVoices(); }; if ('speechSynthesis' in window) { load(); speechSynthesis.onvoiceschanged = load; }
    // desbloquear TTS en iOS con gesto del usuario
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {}
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  pause() { this.ctx && this.ctx.suspend(); try { speechSynthesis.pause(); } catch (e) {} }
  resume() { this.ctx && this.ctx.resume(); try { speechSynthesis.resume(); } catch (e) {} }
  // ---- primitivas ----
  tone(f, dur, type = 'sine', vol = .2, slide = null, when = 0, out = this.fx) {
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05);
  }
  noise(dur, freq = 1200, vol = .3, type = 'lowpass', when = 0) {
    const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.fx); s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  loopHum() {
    const c = this.ctx, g = c.createGain(); g.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
    for (const fr of [55, 82.5, 110.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); }
    f.connect(g); g.connect(this.bus); return g;
  }
  loopPrinter() {
    const c = this.ctx, g = c.createGain(); g.gain.value = 0;
    const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 210; const lfo = c.createOscillator(); lfo.frequency.value = 6.5; const lg = c.createGain(); lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 3; o.connect(f); f.connect(g); g.connect(this.bus); o.start(); lfo.start(); return g;
  }
  levels(machine, printer) { if (!this.ctx) return; const t = this.ctx.currentTime; this.hum.gain.setTargetAtTime(machine * .07, t, .1); this.printerSnd.gain.setTargetAtTime(printer * .06, t, .1); }
  // ---- música: patrón tecnológico en La menor, 118 BPM, scheduler con lookahead ----
  startMusic(fromT = 0) {
    if (!this.ctx) return; this.stopMusic(); const step = 60 / 118 / 2; this.step = Math.floor(fromT / step); this.next = this.ctx.currentTime + .05;
    const bass = [55, 55, 65.4, 55, 73.4, 55, 65.4, 49], arp = [220, 261.6, 329.6, 261.6, 392, 329.6, 261.6, 196];
    this.musicTimer = setInterval(() => {
      while (this.next < this.ctx.currentTime + .25) {
        const i = this.step % 16, w = this.next - this.ctx.currentTime;
        this.tone(bass[i % 8] * (i < 8 ? 1 : 1.122), .22, 'sawtooth', .22, null, w, this.musicG);
        if (i % 2 === 0) this.tone(arp[(i >> 1) % 8], .18, 'square', .06, null, w, this.musicG);
        if (i % 4 === 0) this.tone(120, .1, 'sine', .35, 40, w, this.musicG);
        if (i % 4 === 2) this.noise(.05, 7000, .08, 'highpass', w);
        if (i === 0) { this.tone(110, 2, 'triangle', .1, null, w, this.musicG); this.tone(165, 2, 'triangle', .08, null, w, this.musicG); }
        this.next += step; this.step++;
      }
    }, 80);
  }
  stopMusic() { clearInterval(this.musicTimer); }
  // ---- efectos ----
  sfx(type) {
    if (!this.ctx) return;
    switch (type) {
      case 'break': this.noise(.5, 3000, .6); this.tone(90, .5, 'sine', .6, 30); this.tone(900, .3, 'square', .15, 180); this.tone(1500, .1, 'sawtooth', .1, 300, .05); break;
      case 'run': this.tone(180, .7, 'sawtooth', .1, 420); this.tone(900, .08, 'square', .08, null, .1); this.tone(1200, .08, 'square', .08, null, .3); break;
      case 'holo': this.tone(300, .9, 'sine', .25, 1500); this.tone(600, .9, 'triangle', .1, 3000); break;
      case 'scan': for (let i = 0; i < 6; i++) this.tone(900 + i * 120, .07, 'square', .08, null, i * .22); break;
      case 'beep': this.tone(1200, .08, 'square', .1); this.tone(1600, .08, 'square', .1, null, .1); break;
      case 'done': this.tone(880, .25, 'sine', .25); this.tone(1320, .4, 'sine', .25, null, .12); break;
      case 'jump': this.tone(200, .22, 'sine', .3, 650); break;
      case 'land': this.noise(.15, 600, .5); this.tone(110, .15, 'sine', .4, 60); break;
      case 'start': this.tone(60, 1.0, 'sawtooth', .3, 190); this.noise(.1, 2500, .3); this.tone(440, .12, 'square', .1, null, .5); break;
      case 'tada': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .5, 'triangle', .22, null, i * .09)); this.noise(.8, 6000, .12, 'highpass'); break;
      case 'logo': [392, 523, 659, 784].forEach(f => this.tone(f, 1.6, 'sine', .12)); break;
    }
  }
  // Voz: blips sintetizados (se exportan) + TTS del navegador (solo en vivo).
  speak(line) {
    if (!this.ctx) return;
    const dur = line.t1 - line.t0, robot = line.who === 'robot', syl = Math.round(line.text.length * .55);
    for (let i = 0; i < syl; i++) {
      const w = (i / syl) * dur * .95, f = robot ? 140 + (i % 4) * 30 : 210 + ((i * 37) % 5) * 28;
      this.tone(f, .06, robot ? 'sawtooth' : 'triangle', robot ? .05 : .045, null, w);
    }
    if (!this.ttsOn || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(line.text); const es = this.voices.filter(v => /^es/i.test(v.lang));
      const pick = (...tests) => { for (const t of tests) { const v = es.find(t); if (v) return v; } return es[0]; };
      const v = robot ? pick(v => /es[-_]ES/i.test(v.lang), v => true) : pick(v => /es[-_]AR/i.test(v.lang), v => /diego|jorge|juan|carlos|male/i.test(v.name), v => /es[-_](MX|US)/i.test(v.lang));
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-AR';
      u.pitch = robot ? .2 : 1.35; u.rate = Math.min(1.6, Math.max(.8, (line.text.length / 13) / dur)); u.volume = Math.min(1, this.vol);
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  cancelVoices() { try { speechSynthesis.cancel(); } catch (e) {} }
  // al saltar en la línea de tiempo: descarta lo agendado
  flush() {
    if (!this.ctx) return; this.cancelVoices();
    this.fx.disconnect(); this.fx = this.ctx.createGain(); this.fx.connect(this.bus);
  }
}
