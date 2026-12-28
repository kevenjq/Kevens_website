/* The gear stick goes anywhere; scrolling goes from page to page. An H gate with a real stick in it, built from the same kit as everything else.
   Drag it, flick it, tap a name, or use the keyboard; underneath it is a list of ordinary links. */
import * as T from 'three';
import { SLOT as S, U, mix, inPaint, print } from './ink.js';
import * as P from './parts.js';
import { Kit } from './kit.js';
import { clamp, damp } from './rig.js';

const CX = 1.62, // columns and ends of the slots
  CZ = 1,
  LOCK = 0.3, // this near the middle the stick may still change column
  H = Math.PI / 2,
  PIVOT = -3.1,
  LEN = 3.5,
  EL = 0.98,
  MOTOR = -1.13, // the middle of the motor switch
  TOP = -2.56, // the plate reaches from here
  LOW = 2.12; // to here
export const GEARS = {
  keven: { k: 'N', x: 0, z: 0 },
  facts: { k: 'N', x: 0, z: 0 }, // further down the first page: still in neutral
  projects: { k: '1', x: -CX, z: -CZ, n: 'Projects' },
  experience: { k: '2', x: -CX, z: CZ, n: 'Experience' },
  skills: { k: '3', x: 0, z: -CZ, n: 'Skills' },
  contact: { k: '4', x: 0, z: CZ, n: 'Contact' },
  original: { k: 'R', x: CX, z: CZ, n: 'Original' },
};
const PAINT = mix({ ground: '#000000' });
const at = (x, z) =>
  Object.keys(GEARS).find(g => GEARS[g].n && Math.abs(GEARS[g].x - x) < 0.3 && Math.sign(GEARS[g].z) === Math.sign(z));
const nameAt = z => (z < 0 ? TOP + 0.36 : LOW - 0.36);

export class Gate {
  constructor(nav, { onShift, onTouch, still }) {
    Object.assign(this, { nav, onShift, onTouch, still });
    this.canvas = nav.querySelector('canvas');
    this.links = [...nav.querySelectorAll('a')];
    this.power = nav.querySelector('button');
    this.r = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.r.setClearColor(0, 0);
    this.sc = new T.Scene();
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
    this.p = { x: 0, z: 0 };
    this.path = [];
    this.gear = 'keven';
    this.dirty = 3;
    this.kick = 0;
    this.used = false;
    this.turned = this.drawn = 0; // how far the hub has turned, and how far it had when it was last drawn
    this.#build();
    this.size();
    this.#listen();
    document.fonts
      ?.load('900 20px Anybody')
      .then(() => document.fonts.load('600 20px "Instrument Sans"'))
      .then(() => {
        this.plate.redraw();
        this.cap.redraw();
        this.dirty = 2;
      });
  }
  #build() {
    const b = new Kit(),
      W = 5.5,
      D = LOW - TOP,
      mid = (LOW + TOP) / 2,
      s = P.roundRect(W, D, 0.36),
      r = 0.27,
      h = new T.Path(),
      [A, B, C] = [-CX, 0, CX],
      y0 = mid; // the outline is drawn round the middle of the plate; up in the outline is away from the viewer
    /* the slots, drawn once round their edge with round ends: two columns that go both ways, one that only comes towards you */
    h.moveTo(A - r, y0);
    h.lineTo(A - r, CZ + y0);
    h.absarc(A, CZ + y0, r, Math.PI, 0, true);
    h.lineTo(A + r, r + y0);
    h.lineTo(B - r, r + y0);
    h.lineTo(B - r, CZ + y0);
    h.absarc(B, CZ + y0, r, Math.PI, 0, true);
    h.lineTo(B + r, r + y0);
    h.lineTo(C, r + y0);
    h.absarc(C, y0, r, H, 0, true);
    h.lineTo(C + r, -CZ + y0);
    h.absarc(C, -CZ + y0, r, 0, -Math.PI, true);
    h.lineTo(C - r, -r + y0);
    h.lineTo(B + r, -r + y0);
    h.lineTo(B + r, -CZ + y0);
    h.absarc(B, -CZ + y0, r, 0, -Math.PI, true);
    h.lineTo(B - r, -r + y0);
    h.lineTo(A + r, -r + y0);
    h.lineTo(A + r, -CZ + y0);
    h.absarc(A, -CZ + y0, r, 0, -Math.PI, true);
    h.closePath();
    s.holes.push(h);
    b.add(P.extrude(s, 0.24, { bevel: 0.035, curve: 16 }), S.white, { at: [0, 0, mid], rot: [-H, 0, 0] });
    b.add(P.slab(W - 0.7, D - 0.7, 0.4, 0.3), S.black, { at: [0, -0.56, mid], rot: [-H, 0, 0] });
    // the plate is pinned on two beams that stick out on both sides
    for (const z of [TOP + 0.36, LOW - 0.36]) {
      b.beam(13, S.steel, [-3, -0.37, z], { face: 'y', full: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] });
      for (const x of [-1, 1]) b.pin([x * 2.48, 0, z], { face: 'y', d: 0.24 });
    }
    /* the motor, where a fifth gear would be: a drum let into the plate, and in it a hub that turns with the shaft of the site */
    b.add(P.cyl(0.6, 0.05, 30), S.black, { at: [CX, 0.13, MOTOR] }).add(
      P.lathe(
        [
          [0.6, 0],
          [0.72, 0],
          [0.75, 0.05],
          [0.75, 0.13],
          [0.69, 0.19],
          [0.6, 0.19],
          [0.6, 0],
        ],
        34,
      ),
      S.white,
      { at: [CX, 0.125, MOTOR] },
    );
    this.sc.add(b.build());
    this.hub = new T.Group();
    this.hub.position.set(CX, 0.14, MOTOR);
    this.hubs = [S.a, S.steel].map(slot => new Kit().hub(slot, [0, -0.36, 0], { face: 'y' }).build());
    this.hub.add(...this.hubs);
    this.sc.add(this.hub);
    this.plate = print(
      W,
      D,
      (c, w) => {
        c.scale(0.01, 0.01);
        c.textBaseline = 'middle';
        for (const g of Object.values(GEARS)) {
          if (!g.n) continue;
          const x = (w / 2 + g.x) * 100,
            y = q => (q - TOP) * 100,
            far = g.z < 0;
          c.textAlign = 'center';
          c.font = '600 29px "Instrument Sans", sans-serif';
          c.fillText(g.n, x + (g.x < 0 ? (g.z > 0 ? 13 : 6) : g.x > 0 ? -5 : 0), y(nameAt(g.z)));
          c.textAlign = 'right';
          c.font = '900 46px Anybody, sans-serif';
          c.fillText(g.k, x - 49, y(g.z + (far ? 0.1 : 0)));
        }
        c.textAlign = 'center';
        c.font = '600 29px "Instrument Sans", sans-serif';
        c.fillText(this.running === false ? 'Motor off' : 'Motor', (w / 2 + CX) * 100, (nameAt(-1) - TOP) * 100);
      },
      { px: 210 },
    );
    this.plate.rotation.x = -H;
    this.plate.position.set(0, 0.126, mid);
    this.sc.add(this.plate);
    const st = (this.stick = new T.Group());
    st.position.y = PIVOT;
    this.sc.add(st);
    st.add(
      new Kit()
        .axle(1.3, [0, LEN - 0.95, 0], { face: 'y', slot: S.black, r: 0.135 })
        .bush([0, -PIVOT + 0.0, 0], { face: 'y', slot: S.steel })
        .add(P.ball(0.46, 30, 20), S.c, { at: [0, LEN, 0], noEdges: true })
        .add(P.cyl(0.31, 0.2, 30), S.white, { at: [0, LEN + 0.41, 0] })
        .build(),
    );
    this.cap = print(
      0.58,
      0.58,
      (c, w) => {
        c.scale(0.01, 0.01);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '900 42px Anybody, sans-serif';
        c.fillText(GEARS[this.gear].k, w * 50, w * 50 + 3);
      },
      { px: 220 },
    );
    this.cap.rotation.x = -H;
    this.cap.position.y = LEN + 0.516;
    st.add(this.cap);
    this.motor(true);
  }
  /* the hub is orange and turns while the motor runs; switched off it is grey, stands still and sits a little deeper */
  motor(on) {
    this.running = on;
    this.hubs[0].visible = on;
    this.hubs[1].visible = !on;
    this.hub.position.y = on ? 0.14 : 0.07;
    this.plate?.redraw();
    this.dirty = 2;
  }
  size() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w) return;
    this.r.setPixelRatio(2); // small and full of fine lines: always drawn at twice the size
    this.r.setSize(w, h, false);
    this.w = w;
    this.h = h;
    const s = (this.s = Math.min(w / 6.6, h / 5.3));
    this.cy = h * 0.5 + 0.26 * s;
    Object.assign(this.cam, { left: -w / 2 / s, right: w / 2 / s, top: this.cy / s, bottom: -(h - this.cy) / s });
    this.cam.position.set(0, Math.sin(EL) * 30, Math.cos(EL) * 30);
    this.cam.lookAt(0, 0, 0);
    this.cam.updateProjectionMatrix();
    for (const a of this.links) {
      const g = GEARS[a.hash.slice(1)];
      if (!g) continue;
      a.style.left = w / 2 + g.x * s + 'px';
      a.style.top = this.#sy(0, g.n ? (nameAt(g.z) + g.z) / 2 : 0) + 'px';
    }
    Object.assign(this.power.style, {
      left: w / 2 + CX * s + 'px',
      top: this.#sy(0.3, MOTOR - 0.2) + 'px',
      width: Math.max(44, 1.75 * s) + 'px',
      height: Math.max(44, 1.7 * s) + 'px',
    });
    this.dirty = 2;
  }
  #sy(y, z) {
    return this.cy - (y * Math.cos(EL) - z * Math.sin(EL)) * this.s;
  }
  knob() {
    const { x, z } = this.p,
      l = Math.hypot(x, PIVOT, z),
      k = LEN / l;
    return { x: this.w / 2 + x * k * this.s, y: this.#sy(PIVOT - PIVOT * k, z * k) };
  }
  /* move the stick through the gate to a gear */
  set(gear, quick) {
    if (!quick) this.used = true;
    this.gear = gear;
    this.cap.redraw();
    const g = GEARS[gear];
    this.dirty = 2;
    if (quick || this.still()) {
      this.p = { x: g.x, z: g.z };
      this.path = [];
      return;
    }
    this.path =
      Math.abs(this.p.x - g.x) < 0.05
        ? [{ x: g.x, z: g.z }]
        : [
            { x: this.p.x, z: 0 },
            { x: g.x, z: 0 },
            { x: g.x, z: g.z },
          ];
  }
  /* where the gate lets the stick be */
  #fit(d) {
    const p = this.p,
      deep = Math.abs(p.z) > LOCK,
      x = deep ? p.x : d.x,
      col = [-CX, 0, CX].reduce((a, c) => (Math.abs(c - x) < Math.abs(a - x) ? c : a)),
      z = clamp(d.z, col === CX ? 0 : -CZ, CZ);
    if (deep) return { x: col, z };
    if (Math.abs(z) > LOCK && Math.abs(d.x - col) < 0.55 && Math.abs(p.x - col) < 0.3) return { x: col, z };
    return { x: clamp(d.x, -CX, CX), z: 0 };
  }
  #listen() {
    let off = null,
      moved = 0,
      eat = false, // this press has already done its work; the click that follows must not do more
      sent = null;
    const n = this.nav,
      pos = e => {
        const r = this.canvas.getBoundingClientRect(),
          k = this.w / r.width;
        return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
      };
    n.addEventListener('pointerdown', e => {
      moved = 0;
      eat = false;
      if (n.classList.contains('tucked')) {
        n.classList.remove('tucked');
        eat = true;
        e.preventDefault();
        this.onTouch?.();
        return;
      }
      const q = pos(e),
        k = this.knob();
      if (Math.hypot(q.x - k.x, q.y - k.y) > Math.max(34, 0.72 * this.s)) return;
      e.preventDefault();
      n.setPointerCapture(e.pointerId);
      eat = true;
      off = { x: q.x - k.x, y: q.y - k.y };
      sent = null;
      this.path = [];
      this.want = { ...this.p };
      this.drag = this.used = true;
      n.classList.add('held');
      this.onTouch?.();
    });
    n.addEventListener('pointermove', e => {
      const q = pos(e);
      if (!this.drag) {
        const k = this.knob();
        n.classList.toggle('near', Math.hypot(q.x - k.x, q.y - k.y) < Math.max(34, 0.72 * this.s));
        return;
      }
      moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      const s = this.s * (LEN / -PIVOT);
      this.want = { x: (q.x - off.x - this.w / 2) / s, z: (q.y - off.y - this.#sy(PIVOT + LEN, 0)) / (s * Math.sin(EL)) };
    });
    const end = () => {
      if (!this.drag) return;
      this.drag = false;
      n.classList.remove('held');
      const c = this.#fit(this.want),
        g = Math.abs(this.p.z) > 0.4 || Math.abs(c.z) > 0.5 ? at(this.p.x, c.z || this.p.z) || 'keven' : 'keven';
      if (moved < 6) {
        this.set(this.gear);
        if (GEARS[this.gear].k !== 'N') this.onShift('keven');
        return;
      }
      if (GEARS[g].k !== GEARS[this.gear].k) this.onShift(g);
      else this.set(this.gear); // the facts are in neutral too
    };
    n.addEventListener('pointerup', end);
    n.addEventListener('pointercancel', end);
    n.addEventListener(
      'click',
      e => {
        if (e.detail && (eat || moved > 6)) {
          e.preventDefault();
          e.stopPropagation();
        }
        moved = 0;
        eat = false;
      },
      true,
    );
    n.addEventListener('dragstart', e => e.preventDefault());
    this.commit = () => {
      const g = Math.abs(this.p.z) > CZ - 0.06 ? at(this.p.x, this.p.z) : null;
      if (g && g !== this.gear && g !== sent) {
        sent = g;
        this.gear = g;
        this.cap.redraw();
        this.kick = 1;
        this.onShift(g);
      }
      if (!g && Math.abs(this.p.z) < 0.3) sent = null;
    };
  }
  /* w: the speed of the shaft */
  frame(dt, w = 0) {
    const p = this.p;
    let live = this.dirty > 0;
    /* while only the hub moves, small steps are saved up: this canvas need not be drawn sixty times a second */
    this.turned += w * dt;
    if (Math.abs(this.turned - this.drawn) > (this.nav.classList.contains('tucked') ? 0.3 : 0.04)) live = true;
    if (this.drag) {
      const c = this.#fit(this.want),
        k = 1 - Math.exp(-32 * dt);
      if (Math.abs(p.z) <= LOCK || Math.abs(c.x - p.x) < 0.4) p.x += (c.x - p.x) * k;
      p.z += (c.z - p.z) * k;
      this.commit();
      live = true;
    } else if (this.path.length) {
      const t = this.path[0],
        d = Math.hypot(t.x - p.x, t.z - p.z),
        m = 19 * dt;
      if (d <= m) {
        p.x = t.x;
        p.z = t.z;
        this.path.shift();
        if (!this.path.length) this.kick = 1;
      } else {
        p.x += ((t.x - p.x) / d) * m;
        p.z += ((t.z - p.z) / d) * m;
      }
      live = true;
    }
    if (this.kick > 0.01) {
      this.kick = damp(this.kick, 0, 9, dt);
      live = true;
    }
    if (!live) return;
    this.dirty--;
    this.drawn = this.turned;
    this.hub.rotation.y = -this.turned;
    const z = p.z + Math.sin(this.kick * 9) * this.kick * 0.07;
    this.stick.rotation.set(Math.atan2(z, -PIVOT), 0, -Math.atan2(p.x, Math.hypot(PIVOT, z)), 'XYZ');
    const k = U.uRes.value.clone(),
      px = U.uPx.value,
      uk = U.uK.value;
    this.r.getDrawingBufferSize(U.uRes.value);
    U.uPx.value = 2;
    U.uK.value = clamp(this.s / 52, 0.7, 1);
    inPaint(PAINT, () => this.r.render(this.sc, this.cam));
    U.uRes.value.copy(k);
    U.uPx.value = px;
    U.uK.value = uk;
  }
}
