/* A Rig is one machine. Parts that move together are Bodies; every part knows where it flies in from,
   so any machine can put itself together and take itself apart. */
import * as T from 'three';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);
export const back = t => {
  const c = 1.25,
    u = t - 1;
  return 1 + (c + 1) * u ** 3 + c * u ** 2;
}; // goes a little too far, like a snap fit
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

const SPREAD = 0.62; // how much of the time is spent on the stagger between parts
export class Rig {
  /* view: { az, el, span:[w,h], at:[x,y,z] } or several named views; paint: the palette */
  constructor({ views, paint }) {
    this.root = new T.Group();
    this.slots = [];
    this.views = views;
    this.paint = paint;
    this.anchors = {};
    this.land = Math.abs; // whatever goes too far bounces off what it lands on, instead of going into it
    this.k = 1;
    this.o = 0;
  }
  /* from: where the part arrives from; at: 0..1, its turn in the sequence; out: where it goes in the exploded view;
     stay: it stands still as soon as it is there, because axles are pushed into it right away */
  add(o, { from = [0, 4, 0], at = 0, out = [0, 0, 0], stay = false } = {}) {
    const g = new T.Group();
    g.add(o);
    Object.assign(g.userData, { from, at, out, stay });
    this.root.add(g);
    this.slots.push(g);
    return o;
  }
  /* k: 0 taken apart and gone, 1 together */
  assemble(k) {
    this.k = k;
    this.#lay();
  }
  /* o: 0 closed, 1 exploded */
  open(o) {
    this.o = o;
    this.#lay();
  }
  #lay() {
    for (const g of this.slots) {
      const { from, at, out, stay } = g.userData,
        t = clamp((this.k - at * SPREAD) / (1 - SPREAD)),
        far = 1 - back(t), // below 0: too far
        e = far < 0 ? (stay ? 0 : this.land(far)) : far,
        o = this.o;
      g.visible = t > 0;
      g.position.set(from[0] * e + out[0] * o, from[1] * e + out[1] * o, from[2] * e + out[2] * o);
    }
  }
  /* a point on the machine that page text can point at */
  anchor(name, parent, xyz = [0, 0, 0]) {
    const o = new T.Object3D();
    o.position.set(...xyz);
    parent.add(o);
    this.anchors[name] = o;
    return o;
  }
  update() {}
}
