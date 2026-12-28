/* Wires the page to the machines. The words live in index.html and data.js; this file only makes them move. */
import { Stage } from './stage.js';
import { Gate, GEARS } from './gate.js';
import { Sound } from './sound.js';
import { detail } from './parts.js';
import { WHEELS, LINE, TIPS, CUES } from './data.js';
import glyphs from './shapes/glyphs.json';
import icons from './shapes/icons.json';

const $ = (s, o = document) => o.querySelector(s),
  $$ = (s, o = document) => [...o.querySelectorAll(s)],
  root = document.documentElement,
  wait = ms => new Promise(r => setTimeout(r, ms)),
  idle = () => new Promise(r => (window.requestIdleCallback || (f => setTimeout(f, 300)))(r, { timeout: 2500 }));
const calm = matchMedia('(prefers-reduced-motion: reduce)'),
  still = () => calm.matches,
  el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  },
  drawing = d => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    e.setAttribute('viewBox', '0 0 24 24');
    e.setAttribute('aria-hidden', 'true');
    e.innerHTML = '<path/>';
    e.firstChild.setAttribute('d', d);
    return e;
  };
const order = Object.keys(GEARS),
  sound = new Sound(),
  leave = {},
  enter = {},
  before = {},
  low = () => innerHeight <= 560 && innerWidth < 980 && innerWidth > innerHeight, // a phone lying on its side
  small = () => innerWidth < 620 || low();
let gl = (() => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
})();
const title = document.title;
if (!gl) $('#spec').hidden = true; // there is no other page to change to
let gear = null,
  stage = null,
  gate = null;

/* ---------- things that work without any machine ---------- */
$('#spec').onclick = () => {
  const on = root.classList.toggle('sheet');
  root.classList.toggle('drive', !on && gl);
  $('#spec').setAttribute('aria-pressed', on);
  $('#spec span').textContent = on ? 'Machine' : 'Blueprints';
  $('#spec').title = on ? 'Back to the machine' : 'Everything on one plain page';
  scrollTo(0, 0);
  board.out(!on && gl);
  if (on) {
    steps.forEach(b => b.setAttribute('aria-expanded', true)); // here all of them are open
    tags();
    how.close();
    rear.away();
  } else if (stage && gate) {
    layout();
    stage.view();
    go(gear, true);
  }
  hush();
};
/* sound belongs to the machine: silence on the plain page and in a tab nobody looks at */
const hush = () => sound.c?.[sound.on && !document.hidden && root.classList.contains('drive') ? 'resume' : 'suspend']();
document.addEventListener('visibilitychange', hush);

/* ---------- names pointed at parts of a machine ---------- */
let pins = [];
function tags(list = []) {
  $('#tags').replaceChildren();
  $('#leaders').replaceChildren();
  pins = list.map(t => {
    const e = t.node || el(t.click ? 'button' : 'div', { className: 'tag' + (t.click ? ' btn' : '') });
    if (!t.node) e.append(...[].concat(t.text));
    if (t.click) {
      e.type = 'button';
      e.tabIndex = -1; // the same choice is in the text column, where the keyboard finds it
      e.onclick = t.click;
    }
    if (!t.host) $('#tags').append(e);
    let line = null;
    if (!t.on) {
      line = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      line.innerHTML = '<path/><circle r="4"/>';
      $('#leaders').append(line);
    }
    return { ...t, e, line };
  });
}
/* callouts of an exploded view: a column on each side of the machine, sorted by height, never on top of each other */
function columns(list, R) {
  const all = list.map(p => ({ p, s: stage.spot(p.at) })).sort((a, b) => a.s.x - b.s.x),
    half = Math.ceil(all.length / 2),
    middle = R.x + R.w / 2,
    reach = 2.7 * stage.now.px,
    blocks = [$('#gate'), $('#info')].map(e => e.getBoundingClientRect());
  for (const [side, group] of [
    [-1, all.slice(0, half)],
    [1, all.slice(half)],
  ]) {
    let y = R.y + 4;
    for (const { p, s } of group.sort((a, b) => a.s.y - b.s.y)) {
      const w = p.w,
        h = p.h,
        x = side < 0 ? Math.max(R.x + 2, middle - reach - w) : Math.min(R.x + R.w - w - 2, middle + reach);
      y = Math.max(y, s.y - h / 2);
      for (const b of blocks)
        if (x + w > b.left && x < b.right && y + h > b.top - 8 && y < b.bottom) y = Math.min(y, b.top - h - 10);
      p.box = [x, y];
      y += h + 9;
    }
  }
}
function pinned() {
  const R = stage.rect,
    v = stage.s < 0.95 ? 'hidden' : '';
  if ($('#tags').style.visibility !== v) $('#tags').style.visibility = $('#leaders').style.visibility = v;
  for (const p of pins) {
    p.w ||= p.e.offsetWidth;
    p.h ||= p.e.offsetHeight;
  }
  columns(
    pins.filter(p => p.column),
    R,
  );
  /* names that sit on their part make room for each other */
  const taken = [];
  for (const p of pins) {
    const s = stage.spot(p.at);
    let { w, h } = p,
      x = s.x - w / 2,
      y = s.y - h / 2 + (p.down || 0) * stage.now.px;
    if (p.on) {
      if (!p.node)
        for (const q of taken)
          if (x < q.x + q.w && x + w > q.x && y < q.y + q.h && y + h > q.y) y = y < q.y ? q.y - h - 4 : q.y + q.h + 4;
      taken.push({ x, y, w, h });
      p.e.style.transform = `translate(${x}px,${y}px)`;
      continue;
    }
    if (p.fixed)
      ({ left: x, top: y, width: w, height: h } = p.e.getBoundingClientRect()); // stands where it is, only its line moves
    else {
      [x, y] = p.box;
      p.e.style.transform = `translate(${x}px,${y}px)`;
    }
    const ex = Math.min(x + w, Math.max(x, s.x)),
      ey = Math.min(y + h, Math.max(y, s.y)),
      [path, dot] = p.line.children;
    path.setAttribute('d', `M${ex} ${ey}L${s.x} ${s.y}`);
    dot.setAttribute('cx', s.x);
    dot.setAttribute('cy', s.y);
  }
}

/* ---------- layout: where the machine may stand ---------- */
const ROOM = { experience: [-46, -8, 1], contact: [-8, 34, 0.93], original: [-48, 0, 1] }; // on wide screens some machines step aside for the gear stick
/* The robot with the sign is as large as the window allows. Either all of it stands between its words and the gear stick,
   or its sign ends above the stick and only the shoes stand beside it. In its own measure the hands reach 5.3 to each side,
   the sign 4.7, the shoes 2.7; the sign ends 9.3 below the top */
function between() {
  const right = e => {
      const r = document.createRange();
      r.selectNodeContents(e);
      return r.getBoundingClientRect().right;
    },
    top = 84,
    [W, H] = [innerWidth, innerHeight],
    a = Math.max(...$$('#facts>h2,#facts>p').map(right)) + 40,
    { offsetLeft: left, offsetTop: over } = $('#gate'), // its place, also while it is small or on the way there
    plate = $('#info').getBoundingClientRect(), // the button beside it: the sign ends above it, the shoes stand to its left
    beside = Math.min((H - top - 22) / 11, (left - 12 - a) / 10, (plate.top - 8 - top) / 9.3, (plate.left - 10 - a) / 8),
    above = Math.min((H - top - 10) / 11, (over - 8 - top) / 9.3, (plate.left - 10 - a) / 8, (W - 10 - a) / 10.6),
    k = Math.max(beside, above),
    end = Math.min(plate.left - 10 - 2.7 * k, beside > above ? left - 12 - 4.7 * k : W - 10 - 5.3 * k),
    x = (a + 5.3 * k + end) / 2;
  /* in a tall window it does not hang from the top */
  return {
    x: x - 5.34 * k,
    y: top + Math.max(0, ((beside > above ? H - 22 : over - 10) - top - 11 * k) / 2),
    w: 10.68 * k,
    h: 11 * k,
  };
}
/* where the words begin when they stand below the machine */
function share(W, H) {
  const here = gear || $('main>section.on')?.id;
  if (here === 'facts') return H < 600 && W < 620 ? '70%' : '66%'; // the sign needs room, its page has few words
  if (W >= 620) return '51%';
  if (here !== 'keven') return '44%';
  /* on the first page all of them must be in sight and clear of the gear stick; the machine takes the rest */
  const p = $('#keven>p:not(.lead,.further)');
  return Math.round(Math.max(0.36 * H, Math.min(0.48 * H, H - p.offsetTop - p.offsetHeight - 92))) + 'px';
}
function layout() {
  if (!stage || root.classList.contains('sheet')) return;
  const W = innerWidth,
    H = innerHeight,
    m = $('main');
  let r;
  root.style.setProperty('--split', share(W, H));
  root.style.setProperty('--side', gear === 'facts' && W < 860 ? '50%' : '46%'); // the same on a phone lying on its side
  if (W >= 980) {
    const t = m.getBoundingClientRect().right,
      [dx, dy, k] = ROOM[gear] || (gear === 'projects' && W < 1420 ? [-14, -12, 0.95] : [0, 0, 1]),
      under = W < 1200 ? 190 : 150;
    r = { x: t + 6 + dx, y: 84 + dy, w: (W - t - 26) * k, h: (H - 84 - under) * k };
    if (gear === 'facts') r = between();
  } else if (low()) {
    r = { x: 6, y: 64, w: W * 0.46 - 10, h: H - 74 };
    if (gear === 'facts' && r.w / 10.68 > r.h / 9.5) {
      const a = $('.logo').getBoundingClientRect().right + 8, // the aerial stays clear of the name, the hand of the words
        b = $('#facts h2').getBoundingClientRect().left - 7,
        k = Math.min(r.h / 9.5, (b - a) / 8.05);
      r.x = a - 2.62 * k;
      r.w = 10.68 * k;
    }
  } else {
    const t = m.getBoundingClientRect().top;
    r = { x: 10, y: 62, w: W - 20, h: t - 70 - (gear === 'contact' ? 0.045 * t : 0) }; // that machine has long feet
  }
  /* room for the card above the machine */
  if (gear === 'keven' && how.box.classList.contains('short') && !how.box.hidden) {
    const tip = Math.max(0, how.box.offsetTop + how.box.offsetHeight + 4 - r.y);
    r.y += tip;
    r.h -= tip;
  }
  stage.rect = r;
  root.style.setProperty('--above', Math.round(Math.max(r.x, 200)) + 'px'); // where the card and its button stand on a wide screen
  stage.size();
  if (!small()) $('#gate').classList.remove('tucked');
  gate.size();
  const k = Math.min(r.w, r.h) * 0.2;
  for (const h of $$('.hit')) h.style.width = h.style.height = k + 'px';
  for (const p of pins) p.w = p.h = 0;
  if (gear === 'original') rear.place();
  if (gear === 'facts') board.fit();
  how.place();
}

/* ---------- changing gear ---------- */
let tuck = 0; // on a phone the gear stick makes room for the text shortly after a shift
const tuckLater = ms => {
  clearTimeout(tuck);
  if (small())
    tuck = setTimeout(
      () =>
        !small() ||
        gate.drag ||
        ($('#gate').contains(document.activeElement) && document.activeElement.matches(':focus-visible')) ||
        $('#gate').classList.add('tucked'),
      ms,
    );
};
let typed = 0; // when a key was last used to change gear: then the heading takes the focus
async function go(next, quick) {
  if (!gl) return; // the plain page has taken over
  if (!Object.hasOwn(GEARS, next)) next = 'keven';
  if (next === gear && !quick) return;
  const prev = gear;
  went = 0;
  if (prev && prev !== next) {
    soon = performance.now() + 600; // a scroll that is still under way must not leave this page again
    rest = way ? Math.max(rest, soon) : soon;
  }
  if (prev !== next) leave[prev]?.();
  gear = next;
  tags();
  how.tip();
  document.title = GEARS[next].n ? `${GEARS[next].n}, Keven Quevedo` : title;
  root.classList.toggle('reverse', next === 'original');
  $$('main>section').forEach(s => {
    const on = s.id === next;
    s.classList.toggle('on', on);
    if (on) [...s.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 9)));
  });
  $('main').scrollTop = 0;
  if (performance.now() - typed < 2500) $(`#${next} :is(h1,h2)`)?.focus({ preventScroll: true });
  typed = 0;
  const near = [prev, next].every(g => g === 'keven' || g === 'facts'); // down the first page and back: the stick stays in neutral
  if (!near) $('#gate').classList.remove('tucked');
  if (!prev && small()) $('#gate').classList.add('tucked'); // on a phone it stays small until it is touched
  tuckLater(1700);
  $$('#gate a').forEach(a =>
    a.hash === '#' + (next === 'facts' ? 'keven' : next)
      ? a.setAttribute('aria-current', 'page')
      : a.removeAttribute('aria-current'),
  );
  if (gate.gear !== next || !prev) gate.set(next, !prev);
  if (prev && !quick) {
    sound.clunk();
    navigator.vibrate?.(12);
    if (!still()) root.classList.add('shifting');
    setTimeout(() => root.classList.remove('shifting'), 230);
  }
  /* the old machine stays where it is until the new one is there */
  const name = $('#' + next).dataset.rig;
  try {
    await Promise.all([stage.get(name), before[next]?.()]);
  } catch (e) {
    if (!stage.rig) throw e; // nothing to drive: the plain page takes over
    console.error(e);
    if (gear === 'facts') board.out(false); // no robot, no sign: then the facts stand in the text
    if (gear === 'experience') steps.forEach(b => b.parentElement.classList.add('open'));
    return;
  }
  if (gear !== next) return;
  if (stage.rect.w > 1) layout();
  /* down the first page and back runs a little slower, to be seen in full */
  const a = GEARS[prev],
    b = GEARS[next],
    to = way || (a && !near ? [b.x - a.x, a.z - b.z] : undefined);
  way = null;
  const rig = await stage.shift(name, { reverse: next === 'original', stretch: near && prev ? 1.55 : 1, way: to });
  if (gear !== next || !rig) return;
  if (prev === 'keven' && next === 'facts' && !still()) rest = performance.now() + 1900; // nobody shall pass the facts before they stand on the sign
  const c = rig.paint.ground;
  $('meta[name=theme-color]').content = c;
  setTimeout(() => root.style.setProperty('--ground', c), still() ? 0 : 400);
  enter[next]?.(rig);
}
const jump = g => {
  if (g === (location.hash.slice(1) || 'keven')) go(g);
  else location.hash = g;
};

/* a click on my name, where it already stands: the paint of another page runs over this one and back again */
const GROUNDS = ['#ffc62e', '#ffabc6', '#86e3bd', '#c5adff', '#d0f04a', '#ff5a36']; // of the other pages, in their order
let shade = 0;
$('.logo').addEventListener('click', e => {
  if (gear !== 'keven' || !driving()) return;
  e.preventDefault();
  if (!stage.again({ ground: GROUNDS[shade % GROUNDS.length] }, [1, -0.62])) return;
  shade++;
  sound.clunk();
  navigator.vibrate?.(12);
  root.classList.add('shifting');
  setTimeout(() => root.classList.remove('shifting'), 230);
});

/* ---------- neutral ---------- */
enter.keven = rig => {
  how.greet(rig);
  rig.power(stage.on);
  rig.onLand = i => gear === 'keven' && sound.snap(i);
};
leave.keven = () => {
  how.id++;
  if (!how.own) how.close();
};

/* ---------- how it works: a yellow card, and the button it folds into ----------
   It opens by itself once, on the first page. After that the button brings it back, on every page */
const brief = () => innerWidth < 1200 || innerHeight < 760; // no room for the long card beside the name and the headline
const how = {
  box: $('#how'),
  knob: $('#info'),
  bars: $$('#how .bars i'),
  seen: false,
  own: false, // the visitor asked for it
  held: 0, // since when
  good: false, // long enough to have seen what it does
  free: 0, // when it was last held
  lit: -1,
  async greet(rig) {
    if (this.seen || (still() && brief())) return; // the short one would only be about speed
    const id = (this.id = (this.id || 0) + 1);
    await stage.settled();
    await wait(650);
    if (id !== this.id || this.seen || !this.box.hidden || gear !== 'keven' || !stage.on || root.classList.contains('sheet'))
      return;
    this.open(false, rig);
  },
  open(own, rig) {
    clearTimeout(this.end);
    this.seen = true;
    this.own = own;
    this.held = 0;
    this.good = false;
    const c = this.box;
    c.className = 'how' + (own ? ' all' : brief() ? ' short' : '');
    c.hidden = false;
    this.tip();
    this.place();
    this.knob.setAttribute('aria-expanded', true);
    root.classList.toggle('helped', own);
    if (!own) layout();
    /* a line from the card to the motor it speaks of */
    if (!own && !still()) {
      tags([{ at: rig.anchors.hint, node: c, host: true, fixed: true }]);
      pinned();
    }
    if (own) $('#enough').focus({ preventScroll: true });
  },
  close(back) {
    const c = this.box;
    if (c.hidden || c.classList.contains('going')) return;
    const line = pins.some(p => p.fixed),
      here = c.contains(document.activeElement);
    if ($('#faster').classList.contains('down')) stage?.hold(false);
    this.place();
    c.classList.add('going');
    this.end = setTimeout(
      () => {
        c.hidden = true;
        root.classList.remove('helped');
        if (back || here) this.knob.focus({ preventScroll: true });
        layout();
      },
      still() ? 0 : 210,
    );
    this.knob.setAttribute('aria-expanded', false);
    if (line) tags();
  },
  /* it grows out of the button and folds back into it. The one that opens by itself keeps clear of the letters of the name,
     and of the words beside them where the window is low */
  place() {
    const c = this.box,
      s = c.style;
    if (c.hidden || c.classList.contains('going')) return;
    s.left = '';
    if (!this.own && innerWidth >= 980) {
      const t = $('#keven .lead').getBoundingClientRect(),
        x = Math.max(200, stage.rect.x + 84 - c.offsetWidth);
      s.left = (c.offsetTop + c.offsetHeight + 6 > t.top ? Math.max(x, t.left + t.width * 0.5) : x) + 'px';
    }
    const k = this.knob.getBoundingClientRect();
    s.setProperty('--ox', k.left + k.width / 2 - c.offsetLeft + 'px');
    s.setProperty('--oy', k.top + k.height / 2 - c.offsetTop + 'px');
  },
  tip() {
    const [a, b] = TIPS[gear] || TIPS.keven;
    $('#poke').replaceChildren(el('b', { textContent: a }), ' ' + b);
  },
  tune() {
    const s = sound.on && sound.music?.on && sound.music.song();
    if ($('#skip')) $('#skip').hidden = !s;
    $('#tune')?.replaceChildren(
      ...(s
        ? [el('b', { textContent: 'Playing' }), ` ${s.name}`]
        : [el('b', { textContent: 'Music' }), ' plays for an hour without a break']),
    );
  },
  frame() {
    if (this.box.hidden) return;
    const n = Math.round(Math.max(0, Math.min(1, (Math.abs(stage.w) - 1.1) / 4.4)) * this.bars.length);
    if (n !== this.lit) this.bars.forEach((b, i) => b.classList.toggle('on', i < (this.lit = n)));
    const now = performance.now();
    if (stage.held) {
      this.held ||= now;
      this.good ||= now - this.held > 900;
      this.free = now;
    } else {
      this.held = 0;
      if (this.good && !this.own && now - this.free > 1500) this.close(); // understood, and the hand has let go for good
    }
  },
};
{
  const k = $('#faster'),
    press = on => {
      k.classList.toggle('down', on);
      stage?.hold(on);
    };
  k.onpointerdown = e => {
    try {
      k.setPointerCapture(e.pointerId);
    } catch {
      /* the finger is already gone */
    }
    press(true);
  };
  k.onpointerup = k.onpointercancel = k.onlostpointercapture = k.onblur = () => press(false);
  k.addEventListener('keydown', e => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    press(true);
  });
  k.addEventListener('keyup', e => (e.key === ' ' || e.key === 'Enter') && press(false));
  k.oncontextmenu = e => e.preventDefault();
  $('#enough').onclick = () => how.close(true);
  how.knob.onclick = () => (how.box.hidden || how.box.classList.contains('going') ? how.open(true) : how.close());
}

/* ---------- further down the first page: the facts, on a sign that a robot holds ---------- */
const board = {
  box: $('#board'),
  list: $('#facts dl'),
  home: $('#facts'),
  rig: null,
  id: 0,
  w: 1,
  h: 1,
  /* driving, the list lies over the sign; on the plain page it is back in its section */
  out(on) {
    if (on) this.box.append(this.list);
    else {
      this.home.insertBefore(this.list, $('.further', this.home));
      this.list.removeAttribute('style');
    }
  },
  up() {
    return this.rig && this.list.parentNode === this.box;
  },
  /* the letters are as large as the sign allows */
  fit() {
    if (!this.up()) return;
    stage.view(low() ? 'low' : 'main'); // on a flat screen the robot stands with its shoes below the edge
    const { tl, br } = this.rig.anchors,
      v = this.rig.views[stage.shot],
      px = stage.fit(v).px,
      w = (this.w = (br.position.x - tl.position.x) * px),
      h = (this.h = (tl.position.y - br.position.y) * px * Math.cos(v.el)),
      s = this.list.style,
      was = this.box.hidden;
    this.box.hidden = false;
    Object.assign(s, { width: w + 'px', height: 'auto' });
    let [yes, no] = [17, 2 * Math.max(46, Math.round(h / 12)) + 1]; // in half pixels
    const fits = () => this.list.offsetHeight <= h && $$('dd', this.list).every(d => d.offsetHeight < 1.5 * f); // and no fact in three lines
    let f = 0;
    while (no - yes > 1) {
      f = (yes + no) >> 1;
      s.fontSize = f / 2 + 'px';
      fits() ? (yes = f) : (no = f);
    }
    s.fontSize = yes / 2 + 'px';
    s.height = h + 'px';
    this.box.hidden = was;
  },
  /* written on the sign as soon as that stands still, wiped off when the gear changes */
  place() {
    const r = this.rig;
    /* they stand there as soon as the sign does, and leave with it */
    let on = !!this.up() && (stage.rig === r ? stage.s > 0.92 || still() : stage.old === r && !this.box.hidden);
    for (let o = r?.anchors.tl; o && on; o = o.parent) on = o.visible;
    /* three corners of the sign: with them the words lie on it however it leans or is turned */
    const [a, b, c] = on ? ['tl', 'tr', 'br'].map(k => stage.spot(r.anchors[k])) : [],
      m = on && [(b.x - a.x) / this.w, (b.y - a.y) / this.w, (c.x - b.x) / this.h, (c.y - b.y) / this.h, a.x, a.y];
    on &&= m[0] * m[3] - m[1] * m[2] > 0.8; // turned further than this, the hand that holds the sign comes in front of the words
    if (this.box.hidden === on) this.box.hidden = !on;
    if (on) this.list.style.transform = `matrix(${m.map(q => +q.toFixed(4))})`;
  },
};
$('a', board.list).onpointerenter = () => gear === 'facts' && !still() && board.rig?.wave(); // yes, please write
enter.facts = async rig => {
  board.rig = rig;
  if (!root.classList.contains('sheet')) board.out(true);
  board.fit();
  const id = ++board.id;
  await stage.settled();
  await wait(650);
  if (id === board.id && gear === 'facts' && !still()) rig.wave(); // hello
};

/* ---------- scrolling: past the end of a page comes the next one, with the whole change of machine ---------- */
const PAGES = ['keven', 'facts', 'projects', 'experience', 'skills', 'contact', 'original'],
  driving = () => stage && gate && root.classList.contains('drive') && !root.classList.contains('sheet') && $('#leave').hidden,
  edge = dir => {
    const m = $('main'),
      few = PAGES.indexOf(gear) < 2 ? 64 : 0, // the first two pages: in a low window only their last button lies below the edge
      cue = small() && $('section.on .cue', m);
    if (dir < 0) return m.scrollTop <= (few || 1);
    if (cue && cue.getBoundingClientRect().bottom <= innerHeight + 10) return true; // on a phone: as soon as one can read what comes next
    return m.scrollTop + m.clientHeight >= m.scrollHeight - (few || 30); // a last line of margin is not worth a movement of its own
  };
const zoomed = () => visualViewport?.scale > 1.05, // then a hand moves the picture, not the page
  slid = () => visualViewport?.offsetTop || 0;
let rest = 0, // no second turn before this moment
  soon = 0, // and none back before this one
  went = 0, // which way the last turn went
  way = null; // where the next wave runs to: up when you scroll down, otherwise the way the stick goes
/* says whether it has turned. Going back is possible sooner than going on; sure: a button was pressed that says so */
function turn(dir, sure) {
  const now = performance.now();
  if (now < (sure || dir === -went ? soon : rest) || !driving()) return false;
  if (gear === 'projects' && minis[cur + dir]) {
    rest = now + 620;
    soon = now + 400;
    pick(cur + dir);
    $('main').scrollTop = 0;
    went = dir;
    return true;
  }
  const next = PAGES[PAGES.indexOf(gear) + dir];
  if (!next) return false;
  rest = now + (still() ? 300 : 1150); // the wave gets to its end first
  if (next === 'projects') cur = dir > 0 ? 0 : minis.length - 1;
  way = [0.3 * dir, dir];
  try {
    history.replaceState(null, '', '#' + next); // scrolling through should not fill the back button
    go(next);
  } catch {
    location.hash = next;
  }
  went = dir;
  soon = now + 400;
  if (small()) $('#gate').classList.add('tucked'); // under a thumb that scrolls there should be no stick
  return true;
}
function scrolling() {
  const m = $('main');
  let t = 0,
    dir = 0,
    sum = 0,
    armed = false,
    early = false, // this movement began while the facts were still being written
    spent = false, // this movement has turned a page: what is left of it must not move the next text
    flow = 0, // how fast the hand moves, in pixels per millisecond
    peak = 0, // the strongest moment of this movement
    soft = 9, // and the gentlest one after that
    since = 0, // when this movement turned the page
    goal = 0, // where the text glides to
    thaw = 0,
    calmDown = 0;
  /* a movement that began while the old text was still rolling cannot be cancelled any more: then the new text stands still until it is over */
  const melt = () => {
      clearTimeout(thaw);
      thaw = 0;
      m.style.overflowY = m.style.paddingRight = '';
    },
    freeze = () => {
      if (!thaw) Object.assign(m.style, { paddingRight: m.offsetWidth - m.clientWidth + 'px', overflowY: 'hidden' }); // as wide as with its bar
      clearTimeout(thaw);
      thaw = setTimeout(melt, 260);
    };
  /* the machine feels the hand before it lets go: pulled at, it comes loose. Not where the next robot simply rolls in */
  const pull = (d, much) => {
    stage.pull =
      PAGES[PAGES.indexOf(gear) + d] && !(gear === 'projects' && minis[cur + d]) ? Math.max(0, Math.min(1, much)) * 0.3 : 0;
  };
  addEventListener(
    'wheel',
    e => {
      if (!driving() || e.ctrlKey || zoomed() || e.target.closest?.('#rear')) return;
      const card = e.target.closest?.('#how');
      if (card?.scrollHeight > card?.clientHeight) return; // a card that is longer than the window scrolls itself
      const dy = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1),
        now = e.timeStamp; // when the hand moved, not when this computer found time for it
      if (!dy || Math.abs(e.deltaX) > Math.abs(dy)) return;
      /* a page only turns if it was already at its end when this movement of the hand began; small steps add up */
      const pause = now - t,
        other = Math.sign(dy) !== dir;
      flow = flow * Math.exp(-pause / 90) + Math.abs(dy) / 90;
      /* the glide of a trackpad only dies away: if it grows again, or does not die, the hand has pushed again */
      const push = now > rest && (flow > 2 * soft + 0.4 || (spent && now - since > 900 && flow > 0.6 * peak));
      if (pause > 260 || other || push) {
        dir = Math.sign(dy);
        armed = edge(dir);
        if (pause > 900 || other || push || !armed) sum = 0;
        if (thaw) melt();
        spent = false;
        early = gear === 'facts' && dir > 0 && now < rest;
        peak = 0;
        soft = 9;
      }
      t = now;
      peak = Math.max(peak, flow);
      if (flow < peak / 2) soft = Math.min(soft, flow);
      if ((armed || spent) && e.cancelable) e.preventDefault();
      if (spent) {
        if (!e.cancelable) freeze();
        return;
      }
      if (!armed) {
        /* over the machine the text glides as it does under the hand */
        if (!m.contains(e.target)) {
          goal = Math.max(0, Math.min(m.scrollHeight - m.clientHeight, (pause < 260 && !other ? goal : m.scrollTop) + dy));
          m.scrollTo({ top: goal, behavior: pause < 60 || still() ? 'auto' : 'smooth' }); // a trackpad says every step itself
        }
        return;
      }
      sum += Math.abs(dy);
      /* a hand that still pushes when the facts stand there may go on, the last breath of a flick may not */
      if (sum > 45 && (!early || flow > 0.5 * peak) && turn(dir)) {
        armed = false;
        spent = true;
        since = now;
        goal = sum = 0;
        if (!e.cancelable) freeze();
      } else pull(dir, early ? 0 : sum / 80);
      clearTimeout(calmDown);
      calmDown = setTimeout(() => (stage.pull = 0), 180);
    },
    { passive: false },
  );
  let q = null;
  addEventListener(
    'touchstart',
    e => {
      q = null;
      if (stage) stage.pull = 0;
      if (!driving() || e.touches.length > 1 || gate.drag || e.target.closest?.('#rear,#how,input')) return; // on the plate of the stick a swipe counts, on its ball it moves the stick
      const a = e.touches[0];
      q = { x: a.clientX, y: a.clientY, up: edge(-1), down: edge(1), s: m.scrollTop, z: slid(), over: !m.contains(e.target) };
    },
    { passive: true },
  );
  addEventListener(
    'touchmove',
    e => {
      if (!q) return;
      const dy = q.y - e.touches[0].clientY;
      if (q.over) m.scrollTop = q.s + dy;
      pull(Math.sign(dy), (dy > 0 ? q.down : q.up) ? (Math.abs(dy) - 10) / 150 : 0);
    },
    { passive: true },
  );
  addEventListener(
    'touchcancel',
    () => {
      q = null;
      if (stage) stage.pull = 0;
    },
    { passive: true },
  );
  addEventListener(
    'touchend',
    e => {
      if (!q) return;
      stage.pull = 0;
      const a = e.changedTouches[0],
        dy = q.y - a.clientY,
        far = Math.abs(dy) > 52 && Math.abs(dy) > 1.4 * Math.abs(q.x - a.clientX);
      if (far && (dy > 0 ? q.down : q.up) && Math.abs(slid() - q.z) < 4) turn(Math.sign(dy)); // enlarged, the picture moves first
      q = null;
    },
    { passive: true },
  );
}
/* what comes when you scroll on, said at the end of every page: a short beam with a pin that travels down it */
const beam = () => {
  const e = drawing('M12 2.5a5 5 0 0 1 5 5v9a5 5 0 0 1-10 0v-9a5 5 0 0 1 5-5z');
  e.insertAdjacentHTML(
    'beforeend',
    '<path d="M12 5.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM12 14.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z"/><circle cx="12" cy="7.5" r="2.7"/>',
  );
  return e;
};
const cues = PAGES.slice(0, -1).map(g => {
  const b = el(
    'button',
    { type: 'button', className: 'cue', onclick: () => ((typed = performance.now()), turn(1, true)) },
    beam(),
    el('span'),
  );
  $('#' + g).append(el('p', { className: 'further m' }, b));
  return b;
});
function say() {
  const next = minis[cur + 1];
  cues.forEach((b, i) => {
    const g = PAGES[i];
    b.lastChild.textContent = g === 'projects' && next ? 'Scroll on: ' + $('h3', next).textContent : CUES[g];
  });
}

/* ---------- 1: the projects ---------- */
const minis = $$('article'),
  LABELS = {
    emotion: { eye: 'CNN reads the face', ear: 'LSTM hears the voice', fusion: 'Late fusion', dial: '53% right' },
    queens: { queen: 'One queen in every row', wheels: 'A wheel for each row', cabinet: 'Depth-first search' },
    recorder: { pen: 'Charts with Chart.js', paper: 'Prices from Marketstack', dials: 'Sign-in with Firebase' },
    scraper: { belt: 'Job ads come in', head: 'BeautifulSoup reads them', tray: 'Matches land here' },
    camera: { iris: 'OpenCV sees a face', body: 'App in KivyMD', lock: 'Accounts in MySQL' },
    car: { car: 'You steer', road: 'The track, in pygame', arm: 'Holds the car' },
    tailor: { sheet: 'The CV', needle: 'Takes in what is too wide', scissors: 'Cut off what does not belong' },
    archive: { files: 'Never leave the house', eye: 'Looks it up itself', plug: 'Plugged in nowhere' },
    houses: { beach: 'Beach houses', nature: 'Nature houses', city: 'Apartments' },
  };
let cur = 0;
say();
$('#line').append(
  ...minis.map((m, i) => {
    const name = $('h3', m).textContent;
    return el(
      'li',
      {},
      el('button', { type: 'button', title: name, ariaLabel: name, onclick: () => pick(i) }, drawing(LINE[m.dataset.mini])),
    );
  }),
);
const straight = () => stage?.rig?.minis?.forEach(m => m.steer?.(null)); // nobody holds the wheel any more
async function pick(i) {
  straight();
  const was = cur;
  cur = (i + minis.length) % minis.length;
  if (solver.busy) solver.size(solver.n);
  solver.stop();
  minis.forEach((m, k) => m.classList.toggle('on', k === cur));
  say();
  $$('#line button').forEach((b, k) => b.setAttribute('aria-current', k === cur));
  take(false);
  const rig = await stage.get('projects');
  if (gear !== 'projects') return;
  if (was !== cur) sound.click();
  const mine = cur;
  await rig.go(mine);
  if (mine !== cur || gear !== 'projects') return; // somebody was quicker
  if (minis[mine].dataset.mini === 'queens') solver.ready(rig.minis[mine]);
  stock(rig);
}
/* put the other robots on the belt, nearest first, whenever the browser has a moment */
let stocked = false;
async function stock(rig) {
  if (stocked) return;
  stocked = true;
  await stage.settled();
  const near = minis.map((_, k) => k).sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur));
  for (const k of near) {
    await idle();
    await rig.fetch(k).catch(() => {});
  }
}
async function take(on) {
  const b = $('#apart'),
    rig = await stage.get('projects');
  b.setAttribute('aria-pressed', on);
  b.textContent = on ? 'Put it back together' : 'Take it apart';
  rig.take(on);
  if (gear !== 'projects') return;
  if (!on) {
    tags();
    return;
  }
  const L = LABELS[minis[cur].dataset.mini],
    a = rig.anchorsOf(cur);
  tags(
    Object.entries(L)
      .filter(([k]) => a[k])
      .map(([k, text]) => ({ at: a[k], text, column: true })),
  );
}
$('#prev').onclick = () => pick(cur - 1);
$('#next').onclick = () => pick(cur + 1);
$('#apart').onclick = () => {
  take($('#apart').getAttribute('aria-pressed') !== 'true');
  sound.snap(3);
};
before.projects = () => minis.forEach((m, k) => m.classList.toggle('on', k === cur)); // the words do not wait for the machine
let wall = 0;
enter.projects = () => {
  wall = setTimeout(() => root.classList.add('walled'), still() ? 0 : 420);
  pick(cur);
};
leave.projects = () => {
  clearTimeout(wall);
  root.classList.remove('walled');
  straight();
  if (solver.busy) solver.size(solver.n);
  solver.stop();
};
const solver = {
  run: 0,
  busy: false,
  stop() {
    this.run++;
    this.busy = false;
  },
  async ready(m) {
    this.m = m;
    if (!this.set) {
      this.set = true;
      this.size(8);
    }
  },
  size(n) {
    this.stop();
    $('#nout').textContent = $('#n').value = n;
    this.n = n;
    this.m?.size(n);
    this.m?.clash([]);
    $('#moves').textContent = '';
  },
  async go(kind) {
    const { depthFirst, hillClimb, clashes } = await import('./solver.js');
    const id = ++this.run,
      n = this.n || 8,
      m = this.m,
      out = $('#moves');
    if (!m) return;
    this.busy = true;
    const g = kind === 'dfs' ? depthFirst(n) : hillClimb(n),
      calmly = still(),
      /* hill climbing starts over many times on small boards, so it gets quicker with every fresh start */
      paceOf = s => (calmly ? 0 : kind === 'dfs' ? Math.max(34, 150 - n * 9) : Math.max(45, 260 - (s.restarts || 0) * 24));
    let last = null;
    for (const s of g) {
      if (id !== this.run) return;
      last = s;
      const pace = paceOf(s);
      if (pace || s.done) {
        m.place(s.cols, (pace / 1000) * 0.9);
        m.clash(clashes(s.cols));
        out.textContent =
          kind === 'dfs'
            ? `${s.tried} squares tried, ${s.backs} times backed out.`
            : `${s.moves} moves, ${s.restarts} fresh start${s.restarts === 1 ? '' : 's'}, ${s.left ?? 0} attack${s.left === 1 ? '' : 's'} left.`;
        if (s.move) sound.snap(s.row || 0);
        await wait(s.move === 'start' ? pace * 2 : pace);
      }
    }
    if (id !== this.run) return;
    this.busy = false;
    if (last?.found) {
      m.clash([]);
      m.win?.();
      sound.bell();
      out.textContent += ' Solved.';
    } else out.textContent += ' No solution exists at this size.';
  },
};
$('#n').oninput = e => solver.size(+e.target.value);
$('#dfs').onclick = () => solver.go('dfs');
$('#hill').onclick = () => solver.go('hill');

/* ---------- 2: experience ---------- */
const steps = $$('#steps>li>button'),
  LAST = steps.length;
let build = 0;
const step = (rig, n) => {
  steps.forEach((b, i) => {
    const on = i === n - 1;
    on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
    b.setAttribute('aria-expanded', on);
    b.parentElement.classList.toggle('open', on);
  });
  rig.step(n);
  stage.view(n < LAST ? 's' + n : 'main');
  sound.snap(n);
};
const show = n => steps[n - 1].parentElement.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
steps.forEach(
  (b, i) =>
    (b.onclick = async () => {
      if (!stage) return;
      build++;
      step(await stage.get('robot'), i + 1);
      setTimeout(() => show(i + 1), 380);
    }),
);
before.experience = async () => (await stage.get('robot')).step(still() ? LAST : 1, true);
enter.experience = async rig => {
  const id = ++build;
  if (still()) return step(rig, LAST);
  await stage.settled(0.92);
  for (let n = 1; n <= LAST; n++) {
    if (id !== build || gear !== 'experience') return;
    step(rig, n);
    await wait(n < LAST ? 1050 : 1500);
  }
  if (id === build) rig.wave();
};
leave.experience = () => {
  build++;
};

/* ---------- 3: skills ---------- */
const wheelBtns = WHEELS.map(([name], i) =>
  el('button', { type: 'button', textContent: name, ariaPressed: 'false', onclick: () => pull(i) }),
);
$('#wheels').append(...wheelBtns.map(b => el('li', {}, b)));
/* pulling a wheel: the camera steps round to the side, so that it can be seen coming out */
async function pull(i) {
  const rig = await stage.get('skills'),
    out = rig.pulled === i ? -1 : i;
  rig.pull(out);
  stage.view(out < 0 ? 'main' : 'out');
  sound.click();
  wheelBtns.forEach((b, k) => b.setAttribute('aria-pressed', k === out));
  const [name, where] = WHEELS[i];
  $('#fitted').replaceChildren(
    ...(out < 0 ? ['Back in its place, and the bell rings again.'] : [el('b', { textContent: name }), where]),
  );
  $('#fitted').scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
}
enter.skills = rig => {
  rig.onStrike = () => gear === 'skills' && sound.bell();
  /* on a phone, whichever way it is held, the labels would lie on each other */
  if (innerWidth >= 560 && !low())
    tags(
      WHEELS.map(([name], i) => ({ at: rig.anchors['g' + i], text: name, on: true, down: rig.under[i], click: () => pull(i) })),
    );
};
leave.skills = async () => {
  const rig = await stage.get('skills');
  if (rig.pulled >= 0) rig.pull(-1);
  wheelBtns.forEach(b => b.setAttribute('aria-pressed', false));
  $('#fitted').textContent = 'Pick a wheel to see where I have used it.';
};

/* ---------- 4: contact ---------- */
leave.contact = async () => (await stage.get('keys')).paper(0);
enter.contact = rig => {
  setTimeout(() => gear === 'contact' && rig.paper(0.6), still() ? 0 : 1500);
  const links = $$('.reach a');
  tags(
    links.map((a, i) => {
      const h = el('a', { className: 'hit', href: a.href, tabIndex: -1 });
      if (i) Object.assign(h, { target: '_blank', rel: 'noopener' });
      h.onpointerenter = () => rig.hover?.(i);
      h.onpointerleave = () => {
        rig.hover?.(-1);
        rig.press(i, false);
      };
      h.onpointerdown = () => {
        rig.press(i, true);
        sound.click();
      };
      h.onclick = () => {
        rig.press(i, true);
        setTimeout(() => rig.press(i, false), 160);
        if (!i) copyMail();
      };
      return { at: rig.anchors['k' + i], node: h, on: true };
    }),
  );
  layout();
  links.forEach((a, i) => {
    a.onpointerenter = () => rig.hover?.(i);
    a.onpointerdown = () => rig.press(i, true);
    a.onpointerup = () => rig.press(i, false);
    a.onpointerleave = () => {
      rig.hover?.(-1);
      rig.press(i, false);
    };
  });
};
async function copyMail() {
  const b = $('#copy');
  try {
    await navigator.clipboard.writeText('kevenjq07@gmail.com');
    b.textContent = 'Copied';
  } catch {
    const r = document.createRange();
    r.selectNodeContents($('#mail'));
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
    b.textContent = 'Selected';
  }
  setTimeout(() => (b.textContent = 'Copy'), 1800);
}
$('#copy').onclick = () => {
  copyMail();
  sound.click();
};

/* ---------- R: my first homepage ---------- */
const rear = {
  box: $('#rear'),
  frame: $('#old'),
  k: 0,
  /* the page lies on the screen of the robot and turns with it. The camera knows no vanishing point, so three corners say everything,
     and what the beams in front of the screen hide is a straight strip on each side */
  place() {
    const { rig, k, box } = this;
    if (!rig || gear !== 'original') return;
    const at = rig.anchors.tl.position, // the left top corner, from the middle of the robot
      { x, y, w, h, deep, gap } = rig.screen,
      [cx, cy, cz] = stage.cam.matrixWorld.elements.slice(8, 11); // towards the camera
    box.style.visibility = cz > 0.03 ? '' : 'hidden'; // from behind there is only the back of the screen
    if (cz <= 0.03) return;
    const [a, b, c] = [
        [x, y],
        [x + w, y],
        [x, y - h],
      ].map(q => stage.spot([...q, at.z])),
      m = stage.now.px,
      W = w * m,
      H = h * m,
      z = W / 1280,
      q = 0.16 + 0.84 * k,
      side = (deep * cx) / cz,
      up = (deep * cy) / cz,
      cut = v => Math.max(0, v * m) + 'px';
    Object.assign(box.style, {
      width: W + 'px',
      height: H + 'px',
      transform: `matrix(${[(b.x - a.x) / W, (b.y - a.y) / W, (c.x - a.x) / H, (c.y - a.y) / H, a.x, a.y]})`,
      clipPath: `inset(${[cut(up - gap.top), cut(side - gap.side), cut(-up - gap.low), cut(-side - gap.side)].join(' ')} round 6px)`,
    });
    this.frame.style.height = H / z + 'px';
    this.frame.style.transform = `translate(${(W * (1 - q)) / 2}px,${H * (1 - q) * 0.46}px) scale(${z * q})`;
  },
  away() {
    this.id = (this.id || 0) + 1;
    this.frame.blur(); // or the keys would go on into the hidden page
    this.box.hidden = true;
    if (!$('#leave').hidden) full(false);
  },
  async back(rig) {
    this.rig = rig;
    const id = (this.id = (this.id || 0) + 1),
      f = this.frame,
      gone = () => gear !== 'original' || id !== this.id || root.classList.contains('sheet');
    if (!f.src) {
      f.onload = () => {
        try {
          const w = f.contentWindow;
          w.addEventListener('keydown', e => e.key === 'Escape' && ($('#leave').hidden ? $('#full').focus() : full(false)));
          /* at its top the wheel leads back to the page before */
          let t = 0,
            top = false;
          w.addEventListener(
            'wheel',
            e => {
              if (e.timeStamp - t > 260) top = w.scrollY < 1; // a new movement
              t = e.timeStamp;
              const { deltaX, deltaY, deltaMode } = e;
              if (top && deltaY < 0 && $('#leave').hidden)
                $('main').dispatchEvent(new WheelEvent('wheel', { deltaX, deltaY, deltaMode, bubbles: true, cancelable: true }));
            },
            { passive: true },
          );
        } catch {
          /* a frame that may not be looked into still shows its page */
        }
      };
      f.src = 'original/index.html';
    }
    this.box.className = '';
    this.k = still() ? 1 : 0;
    await stage.settled();
    if (gone()) return;
    this.place();
    this.box.hidden = false;
    if (still()) {
      this.box.className = 'in';
      return;
    }
    const t0 = performance.now(),
      D = 3400;
    let beep = 0;
    const run = () => {
      if (gone()) return;
      const t = Math.min(1, (performance.now() - t0) / D);
      this.k = 1 - (1 - t) ** 2.4;
      if (t0 + beep < performance.now() && t < 1) {
        sound.beep();
        beep += 620 - 470 * t;
      }
      this.place();
      if (t < 1) requestAnimationFrame(run);
      else {
        this.box.className = 'stop';
        sound.clunk();
        setTimeout(() => {
          if (id === this.id) this.box.classList.add('in');
        }, 900);
      }
    };
    run();
  },
};
enter.original = rig => rear.back(rig);
leave.original = () => rear.away();
function full(on) {
  rear.box.classList.toggle('full', on);
  $('#leave').hidden = !on;
  $('#old').tabIndex = on ? 0 : -1;
  for (const e of [$('.top'), $('main'), $('#gate'), $('#tags')]) e.inert = on;
  if (on) $('#leave').focus();
  else {
    rear.place();
    if (gear === 'original') $('#full').focus();
  }
}
$('#full').onclick = () => {
  rear.id++;
  rear.k = 1;
  rear.box.hidden = false;
  rear.box.classList.add('in');
  full(true);
};
$('#leave').onclick = () => full(false);

/* ---------- hands on the machine ---------- */
function hands() {
  const c = $('#machine'),
    at = e => {
      const R = stage.rect;
      stage.ptr.x = Math.max(-1, Math.min(1, ((e.clientX - R.x) / R.w) * 2 - 1));
      stage.ptr.y = Math.max(-1, Math.min(1, ((e.clientY - R.y) / R.h) * 2 - 1));
    };
  let d = null,
    grip = 0;
  addEventListener('pointermove', at, { passive: true });
  const car = () => gear === 'projects' && minis[cur].dataset.mini === 'car' && stage.rig.minis?.[cur],
    /* a hand on the car steers it, a hand beside it does what it does to every machine */
    grab = e => {
      const k = car(),
        s = k && stage.spot(k.anchors.car);
      return s && Math.hypot(s.x - e.clientX, s.y - e.clientY) < stage.now.px * 1.3 ? k : null;
    },
    /* right is where the visitor sees it, also when the machine has been turned round */
    drive = (k, v) => k.steer(stage.cam.matrixWorld.elements[8] > 0 ? -v : v);
  c.addEventListener('pointerdown', e => {
    if (e.button || e.ctrlKey || !e.isPrimary || !stage.rig) return; // a menu opens, or a second finger enlarges the picture
    at(e);
    const loose = e.pointerType === 'touch' ? 13 : 5; // a finger is not as still as a mouse
    d = {
      x: e.clientX,
      x0: e.clientX,
      y0: e.clientY,
      t: performance.now(),
      far: 0,
      side: 0,
      loose,
      id: e.pointerId,
      car: grab(e),
    };
    if (d.car) drive(d.car, stage.ptr.x * 1.5);
    try {
      c.setPointerCapture(e.pointerId);
    } catch {
      /* the finger is already gone */
    }
    /* every machine runs faster while it is held; moving the hand turns it instead */
    clearTimeout(grip);
    grip = setTimeout(() => d && d.side <= d.loose && !d.car && stage.hold(true), 240);
    if (gear === 'keven' && stage.rig.letters) {
      stage.hold(true);
      const L = stage.rig.letters
        .map((o, i) => ({ i, s: stage.spot(o) }))
        .map(({ i, s }) => ({ i, d: Math.hypot(s.x - e.clientX, (s.y - stage.now.px - e.clientY) * 0.7) }))
        .sort((a, b) => a.d - b.d)[0];
      if (L.d < stage.now.px * 1.25) {
        stage.rig.hop(L.i);
        sound.click();
      }
    }
  });
  c.addEventListener('pointermove', e => {
    if (e.pointerId !== d?.id) return;
    const dx = e.clientX - d.x;
    d.x = e.clientX;
    d.side = Math.max(d.side, Math.abs(e.clientX - d.x0));
    d.far = Math.max(d.far, Math.hypot(e.clientX - d.x0, e.clientY - d.y0));
    if (d.car) {
      drive(d.car, stage.ptr.x * 1.5);
      return;
    }
    const steep = e.pointerType === 'touch' && !stage.turn.drag && Math.abs(e.clientY - d.y0) > Math.abs(e.clientX - d.x0); // a swipe, not a twist
    if (d.side > d.loose && !steep) {
      if (gear !== 'keven') stage.hold(false);
      stage.turn.drag = true;
      stage.turn.x -= dx * 0.0055;
      stage.turn.v = -dx * 0.3;
    }
  });
  const POKE = {
    emotion: m => m.feel((m.mood = ((m.mood ?? 1) + 1) % 5)),
    queens: m => m.win(),
    recorder: m => m.jolt(),
    scraper: m => m.want((m.wish = ((m.wish ?? 0) + 1) % 3)),
    camera: m => m.look(),
    tailor: m => m.tap(),
    archive: m => m.tap(),
    houses: m => m.tap(),
  };
  const up = e => {
    if (e.pointerId !== d?.id) return;
    clearTimeout(grip);
    const tap = e.type === 'pointerup' && d.far <= d.loose && performance.now() - d.t < 500; // a swipe is no tap
    if (gear === 'projects' && tap) {
      const m = stage.rig?.minis?.[cur],
        f = POKE[minis[cur].dataset.mini];
      if (m && f) {
        f(m);
        sound.click();
      }
    }
    if ((gear === 'experience' || gear === 'facts') && tap && stage.rig) {
      const { rig } = stage,
        head = gear === 'facts' && rig.duck && d.y0 < stage.spot(rig.anchors.tl).y - 0.3 * stage.now.px;
      if (head) rig.duck();
      else {
        rig.blink?.();
        rig.wave?.();
      }
    }
    stage.turn.drag = false;
    stage.hold(false);
    const k = car();
    if (k) k.steer(null);
    d = null;
  };
  c.addEventListener('contextmenu', e => /touch|pen/.test(e.pointerType) && e.preventDefault()); // a long press holds the machine
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  c.addEventListener('lostpointercapture', up);
  addEventListener('keydown', e => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      !root.classList.contains('drive') ||
      root.classList.contains('sheet') ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
    )
      return;
    if (e.key === 'Escape' && !$('#leave').hidden) return full(false);
    if (e.key === 'Escape' && !how.box.hidden) return how.close(true);
    if (!$('#leave').hidden) return;
    const g = order.find(g => GEARS[g].k.toLowerCase() === e.key.toLowerCase()) || (e.key === '0' ? 'keven' : null);
    if (g) {
      typed = performance.now();
      jump(g);
      return;
    }
    if (e.key === 'Enter' && e.target.closest?.('#gate')) typed = performance.now();
    const k = car();
    if (k && /^Arrow(Left|Right)$/.test(e.key) && !e.target.closest('#gate')) {
      drive(k, e.key === 'ArrowLeft' ? -1 : 1);
      e.preventDefault();
      return;
    }
    if (e.target.closest?.('#gate') && e.key.startsWith('Arrow')) {
      const G = GEARS[gear],
        want = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      const pickd = order
        .filter(x => x !== gear && GEARS[x].n)
        .map(x => ({
          x,
          a: (GEARS[x].x - G.x) * want[0] + (GEARS[x].z - G.z) * want[1],
          o: Math.abs((GEARS[x].x - G.x) * want[1]) + Math.abs((GEARS[x].z - G.z) * want[0]),
        }))
        .filter(q => q.a > 0.1)
        .sort((a, b) => a.a + a.o * 2 - b.a - b.o * 2)[0];
      if (pickd) {
        jump(pickd.x);
        $(`#gate a[href="#${pickd.x}"]`).focus();
      }
      e.preventDefault();
      return;
    }
    if (/^(Arrow|Page)(Down|Up)$/.test(e.key)) {
      const dir = e.key.endsWith('Down') ? 1 : -1;
      if (!edge(dir))
        $('main').scrollBy({
          top: dir * (e.key.startsWith('Page') ? $('main').clientHeight * 0.85 : 80),
          behavior: still() ? 'auto' : 'smooth',
        });
      else if (!e.repeat) {
        typed = performance.now();
        turn(dir, true);
      }
      e.preventDefault();
      return;
    }
    if (e.key === ' ' && (gear === 'keven' || gear === 'facts') && !e.target.closest?.('button,a')) {
      stage.hold(true);
      e.preventDefault();
    }
  });
  addEventListener('keyup', e => {
    if (e.key === ' ') stage.hold(false);
    const k = car();
    if (k && /^Arrow/.test(e.key)) k.steer(null);
  });
  addEventListener('blur', () => {
    clearTimeout(grip);
    stage.hold(false);
    straight();
  });
}
$('#power').onclick = async () => {
  if (!stage) return;
  stage.on = !stage.on;
  $('#power').setAttribute('aria-pressed', stage.on);
  gate.motor(stage.on);
  sound.click();
  sound.motor(stage.on);
  how.tune();
  (await stage.get('letters')).power(stage.on);
};
$('#sound').onclick = () => {
  const on = sound.toggle();
  $('#sound').setAttribute('aria-pressed', on);
  how.tune();
};
sound.onsong = () => how.tune();
$('#skip').onclick = () => {
  sound.click();
  sound.music?.skip();
};

/* ---------- paper gets the plain page ---------- */
let paper = false;
addEventListener('beforeprint', () => {
  paper = root.classList.contains('drive');
  if (paper) $('#spec').click();
});
addEventListener('afterprint', () => {
  if (paper) $('#spec').click();
  paper = false;
});

/* ---------- start ---------- */
/* a new version is online: its files have other names, and the old ones are gone. Then the page is fetched again */
addEventListener('vite:preloadError', async () => {
  const page = await fetch(location.pathname, { cache: 'no-store' })
    .then(r => r.text())
    .catch(() => '');
  if (page.includes('assets/index-') && !page.includes(import.meta.url.split('/').pop())) location.reload();
});
if (gl) {
  detail.k = Math.min(innerWidth, innerHeight) < 560 ? 0.7 : 1;
  const fonts = Promise.race([
    Promise.all(
      ['900 20px Anybody', '600 20px "Instrument Sans"', '500 20px "Instrument Sans"'].map(f => document.fonts.load(f)),
    ),
    wait(2500),
  ]).catch(() => {});
  root.classList.add('drive');
  board.box.hidden = true;
  board.out(true);
  const wanted = () => {
    const g = location.hash.slice(1);
    return Object.hasOwn(GEARS, g) ? g : 'keven';
  };
  $('#' + wanted()).classList.add('on'); // the words are there before the machine is
  const start = async () => {
    stage = new Stage($('#machine'), { still, parts: { glyphs, icons } });
    if (/[?&]fixed/.test(location.search)) stage.fixed = true;
    gate = new Gate($('#gate'), { still, onShift: jump, onTouch: () => tuckLater(4200) });
    stage.beat = () => (sound.on ? (sound.music?.beat() ?? null) : null); // with the band playing the machines move to the beat
    stage.hooks.push(dt => {
      gate.frame(dt, stage.w);
      if (pins.length) pinned();
      board.place();
      how.frame();
      if (gear === 'original' && !rear.box.hidden && !rear.box.classList.contains('full')) rear.place();
      sound.drive(stage.w);
    });
    layout();
    hands();
    scrolling();
    addEventListener('resize', layout);
    /* reading: the stick shrinks out of the way, and only comes back when it is touched or the gear changes */
    $('main').addEventListener(
      'scroll',
      e => {
        if (small() && e.target.scrollTop > 24) $('#gate').classList.add('tucked');
      },
      { passive: true },
    );
    $('#gate').addEventListener('focusin', e => e.target.matches(':focus-visible') && $('#gate').classList.remove('tucked'));
    window.site = { stage, gate, go, sound };
    addEventListener('hashchange', () => go(location.hash.slice(1) || 'keven'));
    const here = go(wanted(), true);
    /* if nobody has touched the gear stick after a while, it gives a small shake, three times at most */
    let shakes = 0;
    const shake = setInterval(() => {
      if (gate.used || shakes++ > 2) return clearInterval(shake);
      if (!still() && !document.hidden) gate.kick = 1.6;
    }, 6500);
    await here;
    /* build the other machines one by one while nothing else is happening, so that every shift is instant */
    (async () => {
      await stage.settled(); // but not while the first machine puts itself together
      for (const r of ['herald', 'projects', 'robot', 'skills', 'keys', 'monitor', 'letters']) {
        await idle();
        await stage.get(r).catch(() => {});
      }
    })();
  };
  /* if a file does not arrive, the plain page takes over */
  const plain = e => {
    console.error(e);
    gl = false;
    $('#spec').hidden = true;
    stage?.r.setAnimationLoop(null);
    root.classList.remove('drive');
    board.out(false);
  };
  fonts.then(start).catch(plain);
}
