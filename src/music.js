/* One hour of music in small pieces of 16 bars. Only the piece that plays and the next one are in memory; the next one is fetched
   as soon as the one before it begins, so there are more than twenty seconds for it to arrive. Every file starts a little before its
   first beat, with the sound the piece before it ends with: there the two are faded into each other, and nobody hears a seam.
   If a piece is late all the same, the present one simply goes round once more, in time. The music never stops to load. */
export const PIECE = (16 * 4 * 60) / 168; // seconds: 16 bars of 4 beats at 168 beats a minute
const LEAD = 0.35, // how much earlier a file starts
  FADE = [0.22, 0.12], // the fade, in seconds before the first beat
  SLOW = 0.9, // seconds the motor takes to run down, and to come up again
  QUICK = 0.55;

export class Music {
  /* songs: [{ name, pieces }], file: number of a piece -> address */
  constructor(context, out, { songs, file }) {
    Object.assign(this, { c: context, file, songs });
    this.n = songs.reduce((s, x) => s + x.pieces, 0);
    this.store = new Map();
    this.live = new Set(); // what sounds now, or is about to
    this.at = 0; // the piece that is next to be put on, and how far into it
    this.into = 0;
    this.on = false;
    /* a little darker while the machine idles, bright when it is held */
    const tone = (this.tone = context.createBiquadFilter());
    tone.type = 'highshelf';
    tone.frequency.value = 3800;
    tone.gain.value = -2.5;
    this.gain = context.createGain();
    this.gain.gain.value = 0;
    tone.connect(this.gain).connect(out);
  }
  /* a piece, decoded. Tried again when the line drops; forgotten again when it cannot be had */
  get(i) {
    if (!this.store.has(i)) {
      const load = async (tries = 0) => {
        try {
          const r = await fetch(this.file(i));
          if (!r.ok) throw new Error(r.status + ' ' + this.file(i));
          const b = await r.arrayBuffer();
          return await new Promise((yes, no) => this.c.decodeAudioData(b, yes, no)); // the old form, which every browser knows
        } catch (e) {
          if (tries > 3) throw e;
          await new Promise(r => setTimeout(r, 700 * 2 ** tries));
          return load(tries + 1);
        }
      };
      const p = load();
      p.then(
        b => (p.done = b),
        () => this.store.delete(i),
      );
      this.store.set(i, p);
    }
    return this.store.get(i);
  }
  /* only two pieces are worth their room: about eight megabytes each once they are decoded */
  #tidy(...keep) {
    for (const i of this.store.keys()) if (!keep.includes(i)) this.store.delete(i);
  }
  /* offset: begins here, that far into the piece; run: from standstill, like a tape that gets up to speed. Without them it is faded in before the beat */
  #put(b, when, offset, run) {
    const c = this.c,
      s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = b;
    s.connect(g).connect(this.tone);
    if (offset !== undefined) {
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(1, when + (run ? 0.12 : 0.02));
      if (run) {
        s.playbackRate.setValueAtTime(0.3, when);
        s.playbackRate.linearRampToValueAtTime(1, when + QUICK);
      }
      s.start(when, LEAD + offset);
    } else {
      g.gain.setValueAtTime(0, Math.max(0, when - LEAD));
      g.gain.setValueAtTime(0, when - FADE[0]);
      g.gain.linearRampToValueAtTime(1, when - FADE[1]);
      s.start(when - LEAD);
    }
    const v = { s, g };
    this.live.add(v);
    s.onended = () => this.live.delete(v);
    return v;
  }
  /* go on from where it stopped */
  async start() {
    if (this.on) return;
    this.on = true;
    const id = (this.id = (this.id || 0) + 1);
    let b;
    try {
      b = await this.get(this.at);
    } catch {
      if (id === this.id) {
        this.on = false;
        this.onsong?.();
      }
      return;
    }
    if (id !== this.id) return;
    const t = this.c.currentTime + 0.06;
    const run = this.into > 0;
    this.now = this.#put(b, t, this.into, run);
    this.playing = this.at;
    /* the first beat of the next piece. Getting up to speed costs time, and the speed only changes every 128 samples */
    this.end = t + PIECE - this.into + (run ? 0.7 * (QUICK + 128 / this.c.sampleRate) * 0.5 : 0);
    this.next = null;
    this.gain.gain.cancelScheduledValues(t);
    this.gain.gain.setTargetAtTime(1, t, 0.05);
    this.onsong?.(this.song());
    clearInterval(this.clock);
    this.clock = setInterval(() => this.#tick(), 250);
    this.#tick();
  }
  #tick() {
    if (!this.on) return;
    const t = this.c.currentTime,
      i = (this.playing + 1) % this.n;
    this.#tidy(this.playing, i);
    const p = this.get(i);
    p.catch(() => {}); // it is asked for again on the next tick
    /* put on early, because in a hidden tab the clock only ticks once a second. A piece that is late may come until the last moment */
    if (!this.next && t > this.end - (p.done ? 5 : 1.6)) {
      const b = p.done,
        here = this.store.get(this.playing)?.done || this.now.s.buffer;
      this.next = this.#put(b || here, this.end);
      this.next.i = b ? i : this.playing;
      this.#over();
    }
    if (this.next && t >= this.end) {
      const was = this.song();
      this.now = this.next;
      this.playing = this.next.i;
      this.next = null;
      this.end += PIECE;
      if (was !== this.song()) this.onsong?.(this.song());
    }
  }
  /* on to the next song. All of them run at the same speed, so it comes in on the next bar and the beat goes on */
  async skip() {
    if (!this.on || this.hop || !this.now || this.c.state !== 'running') return;
    let j = 0;
    for (const s of this.songs) if ((j += s.pieces) > this.playing) break;
    j %= this.n;
    const id = this.id;
    this.hop = true;
    const b = await this.get(j).catch(() => null);
    this.hop = false;
    const t = this.c.currentTime,
      first = this.end - PIECE,
      bar = PIECE / 16,
      when = first + Math.ceil((t + LEAD + 0.1 - first) / bar) * bar;
    if (!b || !this.on || id !== this.id) return;
    if (when > this.end + 0.01) {
      /* the pieces are just changing over: either to the next song anyway, or once more when that is done */
      if (this.next && this.song(this.next.i) === this.song()) setTimeout(() => this.skip(), 600);
      return;
    }
    if (this.next) {
      /* what was already put on is taken off again */
      this.next.s.stop();
      this.now.g.gain.cancelScheduledValues(t);
      this.now.g.gain.setValueAtTime(1, t);
    }
    this.end = when;
    this.next = Object.assign(this.#put(b, when), { i: j, leap: true });
    this.#over();
  }
  /* what sounds now is faded out just before the beat on which the next one comes in */
  #over() {
    this.now.g.gain.setValueAtTime(1, this.end - FADE[0]);
    this.now.g.gain.linearRampToValueAtTime(0, this.end - FADE[1]);
    this.now.s.stop(this.end);
  }
  /* the motor runs down, and the music with it. It goes on from here when it is started again */
  stop() {
    if (!this.on) return;
    this.on = false;
    this.id = (this.id || 0) + 1;
    clearInterval(this.clock);
    const t = this.c.currentTime;
    if (!this.now) return;
    const past = PIECE - (this.end - t) + SLOW / 2; // running down it still covers half the way
    this.at = past >= PIECE ? (this.playing + 1) % this.n : this.playing;
    this.into = Math.max(0, past % PIECE);
    if (this.next?.leap) [this.at, this.into] = [this.next.i, 0]; // stopped on the way to another song
    for (const { s, g } of this.live) {
      s.playbackRate.cancelScheduledValues(t);
      s.playbackRate.setValueAtTime(s.playbackRate.value, t);
      s.playbackRate.linearRampToValueAtTime(0.02, t + SLOW);
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.setValueAtTime(g.gain.value, t + SLOW * 0.55);
      g.gain.linearRampToValueAtTime(0, t + SLOW);
      s.stop(t + SLOW + 0.05);
    }
    this.now = this.next = null;
  }
  /* where the beat is, counted in the slow beats of a nodding head, 84 a minute. Null while nothing plays */
  beat() {
    if (!this.on || !this.now || this.c.state !== 'running') return null;
    const t = this.c.currentTime - (this.c.outputLatency || this.c.baseLatency || 0); // what is heard now, not what is worked out now
    return ((t - this.end + PIECE) / PIECE) * 32;
  }
  /* w: the speed of the shaft */
  drive(w) {
    this.tone.gain.setTargetAtTime(Math.min(1.5, -2.5 + 1.1 * Math.max(0, Math.abs(w) - 1)), this.c.currentTime, 0.12);
  }
  song(i = this.playing ?? this.at) {
    for (const s of this.songs) {
      if (i < s.pieces) return s;
      i -= s.pieces;
    }
  }
}
