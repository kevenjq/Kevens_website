/* The noises of the machine are made here, from the speed of its shaft; the music comes in pieces, see music.js.
   All of it stays silent until somebody switches it on. */
import { Music } from './music.js';
import { SONGS } from './data.js';

export class Sound {
  on = false;
  runs = true; // the motor
  toggle(v = !this.on) {
    this.on = v;
    if (v && !this.c) this.#make();
    this.c?.[v ? 'resume' : 'suspend']();
    if (v) this.music?.[this.runs ? 'start' : 'stop'](); // the motor may have been stopped in the silence
    return this.on;
  }
  /* the motor drives the music too */
  motor(on) {
    this.runs = on;
    if (this.on) this.music?.[on ? 'start' : 'stop']();
  }
  #make() {
    const c = (this.c = new (window.AudioContext || window.webkitAudioContext)()),
      out = (this.out = c.createGain());
    out.gain.value = 0.5;
    out.connect(c.destination);
    if (SONGS.length) this.music = new Music(c, out, { songs: SONGS, file: i => `music/${String(i + 1).padStart(3, '0')}.mp3` });
    if (this.music) this.music.onsong = s => this.onsong?.(s);
    const n = (this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)),
      d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    /* a small motor: hum with a whine on top */
    const f = (this.low = c.createBiquadFilter());
    f.type = 'lowpass';
    f.frequency.value = 420;
    const g = (this.hum = c.createGain());
    g.gain.value = 0;
    f.connect(g).connect(out);
    this.osc = [
      ['sawtooth', 1, 0.5],
      ['square', 2.02, 0.18],
      ['triangle', 5.98, 0.2],
    ].map(([type, k, v]) => {
      const o = c.createOscillator(),
        a = c.createGain();
      o.type = type;
      a.gain.value = v;
      o.connect(a).connect(f);
      o.start();
      o.k = k;
      return o;
    });
    /* gear teeth going by */
    const len = c.sampleRate,
      b = c.createBuffer(1, len, len),
      t = b.getChannelData(0);
    for (let i = 0; i < 9; i++) {
      const at = Math.floor((i / 9) * len),
        v = 0.6 + Math.random() * 0.4;
      for (let k = 0; k < 520; k++) t[at + k] += (Math.random() * 2 - 1) * Math.exp(-k / 90) * v;
    }
    const s = (this.teeth = c.createBufferSource());
    s.buffer = b;
    s.loop = true;
    const h = c.createBiquadFilter();
    h.type = 'bandpass';
    h.frequency.value = 2300;
    h.Q.value = 1.1;
    const a = (this.tick = c.createGain());
    a.gain.value = 0;
    s.connect(h).connect(a).connect(out);
    s.start();
  }
  drive(w) {
    if (!this.on) return;
    const v = Math.abs(w),
      t = this.c.currentTime;
    for (const o of this.osc) o.frequency.setTargetAtTime((34 + v * 30) * o.k, t, 0.04);
    this.low.frequency.setTargetAtTime(300 + v * 260, t, 0.05);
    /* the machine keeps in the background while the band plays */
    const k = this.music?.on ? 0.3 : 1;
    this.hum.gain.setTargetAtTime(v < 0.02 ? 0 : k * (0.035 + Math.min(0.06, v * 0.012)), t, 0.06);
    this.tick.gain.setTargetAtTime(v < 0.02 ? 0 : k * 0.16, t, 0.06);
    this.music?.drive(w);
    this.teeth.playbackRate.setTargetAtTime(Math.max(0.05, v), t, 0.05);
  }
  #hit(freq, q, dur, vol, at = 0, type = 'bandpass') {
    if (!this.on) return;
    const c = this.c,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime + at;
    s.buffer = this.noise;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.5, dur + 0.05);
  }
  #tone(freq, dur, vol, at = 0, type = 'sine', to = freq) {
    if (!this.on) return;
    const c = this.c,
      o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  clunk() {
    this.#hit(1500, 2, 0.05, 0.5);
    this.#tone(150, 0.13, 0.5, 0.01, 'sine', 58);
    this.#hit(420, 1.2, 0.11, 0.5, 0.02);
  }
  click() {
    this.#hit(2600, 3, 0.025, 0.35);
    this.#hit(900, 3, 0.04, 0.25, 0.012);
  }
  snap(i = 0) {
    this.#hit(1800 + i * 130, 5, 0.035, 0.22);
  }
  beep() {
    this.#tone(1046, 0.17, 0.16, 0, 'square');
  }
  bell() {
    [
      [1, 0.32, 1.5],
      [2.01, 0.16, 1.1],
      [2.98, 0.1, 0.8],
      [4.2, 0.06, 0.5],
    ].forEach(([k, v, d]) => this.#tone(784 * k, d, v * 0.6));
    this.#hit(3800, 4, 0.03, 0.2);
  }
  riffle(sec = 1.1) {
    for (let i = 0, t = 0; t < sec; i++) {
      this.#hit(3100, 5, 0.018, 0.13, t);
      t += 0.018 + 0.075 * (t / sec) ** 2;
    }
  }
}
