/* The stage: one canvas behind the whole page, one drive shaft, one machine at a time.
   Changing gear takes the old machine apart, repaints the world, swings the camera and puts the next machine together. */
import * as T from 'three';
import { U, Trace, paint, ground, wave, flow } from './ink.js';
import { clamp, lerp, smooth, damp } from './rig.js';

const IDLE = 0.95,
  RAYS = 30,
  WASH = 1.15; // seconds: a wave that brings nothing but paint
export class Stage {
  constructor(canvas, { still, parts }) {
    Object.assign(this, {
      canvas,
      still,
      parts,
      rigs: new Map(),
      th: 0.6,
      w: 0,
      rev: 0,
      on: true,
      dir: 1,
      ptr: { x: 0, y: 0 },
      look: { x: 0, y: 0 },
      turn: { x: 0, v: 0 },
      rect: { x: 0, y: 0, w: 1, h: 1 },
      t: 0,
      pull: 0, // how hard somebody pulls at the machine: its last parts come loose, and snap back when the pull ends
      loose: 0,
      groove: 0, // how much it dances, 0 to 1
      phase: 0,
      dip: 0,
      hooks: [],
      waits: [], // who wants to know when a machine is together
    });
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.sc = new T.Scene();
    ground(this.sc);
    paint({ ground: '#79bfff' }, true); // until the first machine is there; without it these frames are black
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 160);
    this.slow = 0;
    this.size();
    this.last = performance.now();
    this.step = () => this.#tick();
    this.r.setAnimationLoop(this.step);
    document.addEventListener('visibilitychange', () => {
      this.last = performance.now();
    });
  }
  size() {
    const w = innerWidth,
      h = innerHeight;
    if (this.fine !== devicePixelRatio) this.ratio = Math.min(2, (this.fine = devicePixelRatio) || 1); // another screen, or the page was enlarged
    this.r.setPixelRatio(this.ratio);
    this.r.setSize(w, h, false);
    this.r.getDrawingBufferSize(U.uRes.value);
    U.uPx.value = this.ratio;
    this.W = w;
    this.H = h;
  }
  /* modules are fetched and built once, then kept */
  get(name) {
    if (!this.rigs.has(name))
      this.rigs.set(
        name,
        import(`./rigs/${name}.js`)
          .then(m => m.default(this.parts))
          .then(rig => {
            rig.root.visible = false;
            this.sc.add(rig.root);
            this.r.compile(rig.root, this.cam, this.sc); // now, not in the first frame it is seen
            return rig;
          })
          .catch(e => {
            this.rigs.delete(name); // so that the next shift tries again
            throw e;
          }),
      );
    return this.rigs.get(name);
  }
  view(name = 'main') {
    this.shot = name;
  }
  /* stretch: how much slower than usual the machines go apart and together; way: where the wave of new paint runs to */
  async shift(name, { reverse = false, stretch = 1, way } = {}) {
    const call = (this.call = (this.call || 0) + 1),
      first = !this.rig,
      rig = await this.get(name);
    if (call !== this.call) return;
    const old = this.rig;
    if (old === rig) return rig;
    if (this.old && this.old !== rig) this.old.root.visible = false; // a second shift while the last machine was still leaving
    this.old = old;
    this.part = old ? old.k : 1; // a machine that was not finished, or has come loose, leaves as far as it got
    this.go = old ? 0.34 : 0.2; // the next one waits until it is gone, and is finished at the same moment as without it
    this.pull = this.loose = 0;
    this.rig = rig;
    this.shot = 'main';
    this.stretch = stretch;
    this.dir = reverse ? -1 : 1;
    this.from = this.now && { ...this.now, at: [...this.now.at] };
    this.turn = { x: 0, v: 0 };
    this.wet = null;
    this.s = first && !this.still() ? 0.22 : 0;
    paint(rig.paint, first || this.still());
    wave(way);
    if (this.still()) {
      if (old) old.root.visible = false;
      this.s = 9;
      rig.root.visible = true;
      rig.assemble(1);
    }
    return rig;
  }
  /* only paint: another colour runs over the page, and its own runs back over that one. The machine does not notice */
  wash(other, [x, y]) {
    if (this.still() || !this.rig || this.old || this.wet || this.s < 1.2) return false;
    this.wet = { s: 0, long: WASH, back: [-x, -y] };
    paint({ ...this.rig.paint, ...other });
    wave([x, y]);
    return true;
  }
  /* another set of paints that stays, until the machine gets its own back (null). long: how many seconds the wave takes */
  dress(paints, way, long = WASH) {
    if (this.still() || !this.rig || (paints && this.s < 0.6)) return false;
    this.wet = { s: 0, long, back: null };
    paint(paints || this.rig.paint);
    wave(way);
    return true;
  }
  /* the same without a wave, while nobody sees it */
  wear(paints) {
    paint(paints, true);
  }
  /* nobody looks: then nothing needs to be drawn */
  rest(on) {
    this.last = performance.now();
    this.r.setAnimationLoop(on ? null : this.step);
  }
  hold(on) {
    this.held = on;
  }
  /* resolves when the machine on stage is together. at: earlier, for somebody who wants to go on at once */
  settled(at = 1.15) {
    return new Promise(done => this.waits.push({ at, done }));
  }
  #tick() {
    const n = performance.now();
    let dt = (n - this.last) / 1e3;
    this.last = n;
    if (document.hidden) return;
    this.#pace(dt);
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const still = this.still(),
      rig = this.rig;
    if (!rig) {
      this.r.render(this.sc, this.cam);
      return;
    }
    this.s = Math.min(9, this.s + dt / (this.s < 1.25 ? this.stretch || 1 : 1));
    const { wet } = this;
    if (wet && (wet.s += dt) > wet.long) {
      if (wet.back) {
        paint(rig.paint);
        wave(wet.back);
        wet.back = null;
        wet.s = 0;
      } else this.wet = null;
    }
    /* the drive */
    const { s } = this,
      clutch = s < 0.5,
      kick = s > 0.45 && s < 1.5 ? 3.4 * (1 - (s - 0.45) / 1.05) : 0;
    this.rev = damp(this.rev, this.held ? 5.2 : 0, this.held ? 3 : 2, dt);
    const want = !this.on || still ? 0 : this.dir * (clutch ? 0.15 : IDLE + kick + this.rev);
    this.w = damp(this.w, want, clutch ? 9 : this.on ? 5 : 2.2, dt);
    if (Math.abs(this.w) < 0.004) this.w = 0;
    this.th += this.w * dt;
    /* apart and together */
    if (this.old) {
      const k = this.part * (1 - clamp(s / 0.34));
      this.old.assemble(k);
      this.#run(this.old, dt, still);
      if (k <= 0) {
        this.old.root.visible = false;
        this.old = null;
      }
    }
    this.loose = damp(this.loose, this.pull, this.pull ? 16 : 9, dt);
    if (this.loose < 0.002) this.loose = 0;
    const k = still ? 1 : clamp((s - this.go) / (1.2 - this.go)) * (1 - this.loose);
    rig.root.visible = k > 0;
    if (this.k !== k || rig !== this.kr) {
      rig.assemble(k);
      this.k = k;
      this.kr = rig;
    }
    flow(this.t * 0.8, still ? 1 : smooth(clamp(this.wet ? this.wet.s / this.wet.long : (s - 0.03) / 1.1))); // the wave takes its time, and its curves with it
    this.#listen(dt, still || s < 1);
    this.#run(rig, dt, still);
    this.#camera(dt, s);
    this.#flash(still ? 9 : s);
    for (const h of this.hooks) h(dt);
    if (this.waits.length) this.waits = this.waits.filter(q => this.s <= q.at || q.done());
    const seen = this.old ? [rig, this.old] : [rig];
    for (const m of seen) this.#dance(m.root, m.groove ?? 1);
    this.#draw(seen.find(m => m.cut)?.root);
    for (const { root } of seen)
      if (!root.matrixAutoUpdate) {
        root.matrixAutoUpdate = true;
        root.updateMatrix();
      }
  }
  /* the belt would run on behind the words. There it is cut off, and only it: the paint under the words is the same as everywhere */
  #draw(belt) {
    const { r, sc, cam, room } = this;
    if (!belt?.visible || !room) return r.render(sc, cam);
    const rest = sc.children.filter(o => o !== belt && o.visible);
    belt.visible = false;
    r.render(sc, cam);
    belt.visible = true;
    for (const o of rest) o.visible = false;
    r.autoClear = false;
    r.setScissorTest(true);
    r.setScissor(room.x, this.H - room.y - room.h, room.w, room.h);
    r.render(sc, cam);
    r.setScissorTest(false);
    r.autoClear = true;
    for (const o of rest) o.visible = true;
  }
  /* beat: a function somebody else gives, it says where in the music we are */
  #listen(dt, busy) {
    const b = busy ? null : (this.beat?.() ?? null);
    this.groove = damp(this.groove, b === null ? 0 : 1, b === null ? 6 : 3, dt);
    if (this.groove < 0.01) this.groove = 0;
    if (b !== null) this.phase = b;
    const p = this.phase - Math.floor(this.phase);
    this.dip = this.groove * (p > 0.86 ? smooth((p - 0.86) / 0.14) : (1 - p / 0.86) ** 2); // lowest on the beat
  }
  /* down on the beat and up again, leaning from side to side with its feet on the ground. Only in the drawing:
     whoever asks where a part is gets the place where it rests, so the labels stay readable */
  #dance(root, much) {
    if (!this.groove || !much) return;
    const d = this.dip * much,
      lean = this.groove * much * 0.011 * Math.sin(Math.PI * this.phase),
      wide = 1 + 0.007 * d;
    root.matrixAutoUpdate = false;
    root.matrix.set(wide, lean, 0, 0, 0, 1 - 0.02 * d, 0, 0, 0, 0, wide, 0, 0, 0, 0, 1);
    root.matrixWorldNeedsUpdate = true;
  }
  #run(rig, dt, still) {
    rig.update({
      th: this.th,
      w: this.w,
      dt,
      t: this.t,
      ptr: this.look,
      still,
      dip: this.dip,
      az: (this.now?.az || 0) + this.turn.x - 0.07 * this.look.x,
      reach: this.now
        ? Math.max(this.rect.x + this.rect.w / 2, this.W - this.rect.x - this.rect.w / 2) / this.now.px / Math.cos(this.now.az) +
          2
        : 12,
    });
  }
  #camera(dt, s) {
    const still = this.still(),
      l = this.look;
    l.x = damp(l.x, this.ptr.x, 5, dt);
    l.y = damp(l.y, this.ptr.y, 5, dt);
    const o = this.turn;
    if (!o.drag) {
      o.x += o.v * dt;
      o.v = damp(o.v, 0, 3, dt);
      o.x = damp(o.x, 0, 0.8, dt);
    }
    const v = typeof this.rig.views === 'function' ? this.rig.views(this.shot) : this.rig.views[this.shot] || this.rig.views.main,
      b = this.fit(v),
      e = still ? 1 : smooth(clamp((s - 0.1) / 0.75)),
      a = s < 0.9 ? this.from : null;
    if (a)
      this.now = {
        az: lerp(a.az, b.az, e),
        el: lerp(a.el, b.el, e),
        px: Math.exp(lerp(Math.log(a.px), Math.log(b.px), e)),
        cx: lerp(a.cx, b.cx, e),
        cy: lerp(a.cy, b.cy, e),
        at: a.at.map((q, i) => lerp(q, b.at[i], e)),
      };
    else if (!this.now || still) this.now = b;
    else {
      const m = this.now,
        f = 5;
      this.now = {
        az: damp(m.az, b.az, f, dt),
        el: damp(m.el, b.el, f, dt),
        px: damp(m.px, b.px, f, dt),
        cx: damp(m.cx, b.cx, f, dt),
        cy: damp(m.cy, b.cy, f, dt),
        at: m.at.map((q, i) => damp(q, b.at[i], f, dt)),
      };
    }
    const m = this.now,
      { cx, cy, px: p } = m,
      c = this.cam;
    U.uK.value = clamp(p / 92, 0.42, 1.12);
    c.left = -cx / p;
    c.right = (this.W - cx) / p;
    c.top = cy / p;
    c.bottom = -(this.H - cy) / p;
    c.updateProjectionMatrix();
    const az = m.az + (still ? 0 : l.x * -0.07) + o.x,
      el = m.el + (still ? 0 : l.y * 0.035),
      t = new T.Vector3(...m.at);
    c.position
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(60)
      .add(t);
    c.lookAt(t);
    c.updateMatrixWorld();
  }
  /* strokes of ink that burst from the middle when a machine comes apart */
  #flash(s) {
    if (!this.burst) {
      this.burst = new Trace(RAYS, -1, 7);
      this.sc.add(this.burst.o);
    }
    const e = clamp((s - 0.02) / 0.4),
      on = !!this.from && e > 0 && e < 0.88; // shorter than that they would only be dots
    this.burst.o.visible = on;
    if (!on) return;
    const m = this.cam.matrixWorld.elements,
      c = this.now.at,
      far = (0.62 * Math.max(this.rect.w, this.rect.h)) / this.now.px,
      out = 1 - (1 - e) ** 2.2,
      pts = [];
    for (let i = 0; i < RAYS; i++) {
      const a = ((i + 0.37 * (i % 3)) / RAYS) * Math.PI * 2,
        r0 = far * (0.3 + 0.62 * out) * (1 + 0.1 * (i % 2)),
        r1 = r0 + far * (0.05 + 0.3 * (i % 2 ? 0.6 : 1)) * (1 - e);
      for (const r of [r0, r1]) {
        const x = r * Math.cos(a),
          y = r * Math.sin(a);
        pts.push([0, 1, 2].map(k => c[k] + m[k] * x + m[4 + k] * y + m[8 + k] * 24));
      }
    }
    this.burst.set(pts, true);
  }
  fit(v) {
    const { x, y, w, h } = this.rect;
    return {
      az: v.az,
      el: v.el,
      at: v.at,
      cx: x + w / 2,
      cy: y + h / 2,
      px: Math.max(1, Math.min(w / v.span[0], h / v.span[1])),
    };
  }
  /* where a point of a machine is on the page, in CSS pixels. o: an anchor, or a place in the world */
  spot(o) {
    const p = (o.isObject3D ? o.getWorldPosition(new T.Vector3()) : new T.Vector3(...o)).project(this.cam);
    return { x: ((p.x + 1) / 2) * this.W, y: ((1 - p.y) / 2) * this.H };
  }
  /* keep the pace: if frames are slow for a while, draw fewer pixels. If that changes nothing, the screen itself is slow
     (a phone that saves its battery): then all of them again */
  #pace(dt) {
    if (this.fixed || dt > 0.5) return;
    this.mean = lerp(this.mean || dt, dt, 0.1);
    this.slow = lerp(this.slow, dt > 0.03 ? 1 : 0, 0.03);
    if (this.slow < 0.8) return;
    this.slow = 0;
    if (this.ratio > 1) {
      this.first ||= [this.ratio, this.mean];
      this.ratio = Math.max(1, this.ratio - 0.35);
    } else if (this.first && this.mean > 0.9 * this.first[1]) {
      this.ratio = this.first[0];
      this.fixed = true;
    } else return;
    this.size();
  }
}
