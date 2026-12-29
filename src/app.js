/* Wires the page to the machines. The words live in index.html and data.js; this file only makes them move. */
import { Stage } from './stage.js';
import { Gate, GEARS } from './gate.js';
import { Sound } from './sound.js';
import { detail } from './parts.js';
import { LINE, TIPS, CUES } from './data.js';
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
root.classList.remove('early'); // public/start.js has set the layout, from here on it is ours
let gear = null,
  stage = null,
  gate = null;
const minis = $$('article'); // the projects
let cur = 0; // and which of them one is at
/* cards on a pile: every card lies on the one before it, so that only its head can be seen */
class Pile {
  at = 0; // the card that lies open
  /* mark: what the open one is to a screen reader, if not just the open one */
  constructor(list, deal, mark) {
    this.list = list;
    this.mark = mark;
    this.cards = [...list.children];
    this.heads = $$(':scope>li>.head>button', list);
    this.n = this.heads.length;
    this.heads.forEach((b, i) => (b.onclick = () => stage && deal(i)));
    list.addEventListener('transitionend', () => stage && (this.fits ? this.keep() : this.dodge())); // a slow phone is not done when the clock says so
  }
  lay(n) {
    this.at = n;
    /* the focus does not stay behind in a card that closes */
    if (this.cards.some((c, i) => i !== n && body(c).contains(document.activeElement)))
      this.heads[n].focus({ preventScroll: true });
    this.heads.forEach((b, i) => {
      const on = i === n,
        li = this.cards[i];
      b.setAttribute('aria-expanded', on);
      if (this.mark && on) b.setAttribute('aria-current', this.mark);
      else b.removeAttribute('aria-current');
      li.classList.toggle('open', on);
      li.style.setProperty('--deep', Math.max(0, n - i)); // how many cards lie on it
    });
    say();
  }
  get card() {
    return this.cards[this.at];
  }
  /* without its machine all the cards of a pile lie open */
  get flat() {
    return this.list.classList.contains('flat');
  }
  /* how high the open card is as soon as it lies wholly open */
  get tall() {
    const c = this.card;
    return c.offsetHeight - body(c).offsetHeight + body(c).firstElementChild.scrollHeight;
  }
  /* it fits into the window. Then the text is held: no swipe moves it, every one brings the next card */
  get fits() {
    return !this.flat && this.tall - 28 <= $('main').clientHeight; // its last bit is only margin
  }
  /* is the open card in sight, down to its end or up to its head? Then the next movement brings the next card.
     What lies above and below it does not matter: nobody has to scroll the pile first */
  seen(dir) {
    if (this.fits) return true;
    const c = this.card.getBoundingClientRect(),
      m = $('main').getBoundingClientRect();
    return dir > 0 ? c.bottom - 28 <= m.bottom : c.top >= m.top - 4;
  }
  /* on a phone the small stick lies over the lowest heads: a note that it would cut is left out */
  dodge() {
    const g = $('#gate'),
      x = g.offsetLeft + g.offsetWidth * 0.72, // as small as it is there, see .tucked. Its drawing does not fill the box
      y = g.offsetTop + g.offsetHeight * 0.72 + 7,
      end = g.offsetTop + g.offsetHeight - 5;
    for (const b of this.heads) {
      const r = b.lastElementChild.getBoundingClientRect();
      b.classList.toggle('dodge', small() && r.right > x && r.bottom > y && r.top < end);
    }
  }
  /* while the pile moves, the open card stays in sight, and if there is room also the head of the one before it */
  keep() {
    const m = $('main'),
      end = performance.now() + 620,
      id = (this.id = (this.id || 0) + 1),
      run = () => {
        if (id !== this.id || !this.list.offsetParent) return;
        const closing = this.flat ? 0 : this.cards.slice(0, this.at).reduce((h, c) => h + body(c).offsetHeight, 0),
          top = m.scrollTop + this.card.getBoundingClientRect().top - m.getBoundingClientRect().top - closing, // where its head will stand
          tall = this.tall,
          room = m.scrollHeight - m.clientHeight,
          /* everything from the heading of the page down to the end of the open card fits: then nothing moves */
          whole = top + tall - 28 <= m.clientHeight,
          free = m.clientHeight + 24 - tall,
          prior = this.cards[this.at - 1],
          head = prior ? this.card.offsetTop - prior.offsetTop - body(prior).offsetHeight + 2 : 0, // how much of the card before it can be seen
          above = head && free >= head ? head : 4, // a tall card gets all the room, and only an edge of the one before it shows
          want = whole ? Math.min(room, this.at ? 4 : 0) : Math.max(0, Math.min(room, top - above)),
          last = still() || performance.now() > end;
        m.scrollTop = last ? want : m.scrollTop + (want - m.scrollTop) * 0.3;
        m.classList.toggle('held', this.fits);
        this.dodge();
        if (!last) requestAnimationFrame(run);
      };
    run();
  }
}
const body = li => li.querySelector(':scope>div'); // what a card shows when it lies open
const steps = new Pile($('#steps'), i => deal(i), 'step'),
  crafts = new Pile($('#crafts'), i => craft(i));

/* ---------- the blueprints ----------
   A wave of blue takes the paint off the machine, and then the sheets lie over it, at the one with the same machine. On the way back the paint returns.
   They have an address of their own, so the browser's way back leads out of them */
const BLUE = '#1d4fb0',
  PLAN = {
    ground: BLUE,
    white: BLUE,
    a: BLUE,
    b: BLUE,
    c: BLUE,
    dark: BLUE,
    steel: BLUE,
    d: BLUE,
    black: BLUE,
    lcd: BLUE,
    ink: '#ffffff',
  },
  onSheet = () => root.classList.contains('sheet'),
  sheetOf = g => (GEARS[g]?.n && g !== 'original' ? g : 'keven'), // the first sheet holds the first two pages
  tint = c => ($('meta[name=theme-color]').content = c),
  address = g => {
    try {
      history.replaceState(null, '', '#' + g);
    } catch {
      /* a page that may not change its address works without */
    }
  };
/* which sheet is being read */
const reading = () =>
  sheetOf($$('main>section').findLast(s => s.offsetParent && s.getBoundingClientRect().top <= innerHeight * 0.45)?.id);
function follow() {
  if (!onSheet()) return;
  const here = '#' + reading();
  for (const a of $$('#sheets a')) a.hash === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  trip.look();
}
/* a drawing is drawn when its sheet is first seen. The pen waits for the picture, but not for ever */
const pen = new IntersectionObserver(
  list => {
    for (const { isIntersecting, target } of list) {
      if (!isIntersecting) continue;
      pen.unobserve(target);
      const all = $$('img:not(.color)', target).filter(i => i.offsetParent);
      Promise.race([Promise.all(all.map(i => i.decode().catch(() => {}))), wait(4000)]).then(() => target.classList.add('seen'));
    }
  },
  { threshold: 0.12 },
);
let turning = 0;
/* now: without the wave. to: the page of the machine one comes back to */
async function sheets(on, now, to) {
  if (!gl || root.classList.contains('leaving')) return;
  const id = ++turning,
    b = $('#spec');
  $('span', b).textContent = on ? 'Machine' : 'Blueprints';
  b.title = on ? 'Back to the machine' : 'Everything on five sheets';
  if (on) {
    how.close();
    if (!now && !still() && stage?.dress(PLAN, [0.2, -1], 0.75)) {
      tags();
      root.classList.add('leaving'); // for a moment there is only the machine, and then only its drawing
      const end = performance.now() + 1100;
      while (stage.wet && performance.now() < end) await wait(30);
      root.classList.remove('leaving');
      if (id !== turning) return;
    }
    rear.away();
    tags();
  } else to ||= sheetOf(gear) === reading() ? gear || 'keven' : reading();
  root.classList.toggle('sheet', on);
  root.classList.toggle('drive', !on);
  root.classList.toggle('pen', on && !now && !still());
  board.out(!on);
  stage?.rest(on);
  tint(on ? BLUE : PAINTS[to]);
  if (on) {
    const first = sheetOf(gear) === 'keven';
    if (first) scrollTo({ top: 0, behavior: 'instant' });
    else $('#' + gear).scrollIntoView({ behavior: 'instant' });
    for (const s of $$('main>section')) {
      s.classList.remove('seen');
      $$('.s img:not(.color), img.s', s).forEach(i => (i.loading = 'eager'));
      pen.observe(s);
    }
    follow();
    paints();
  } else {
    address(to);
    if (stage && gate) {
      for (const q of [steps, crafts]) q.lay(q.at);
      layout();
      stage.view();
      if (!now && !still()) stage.wear(PLAN); // it comes back as a drawing, and gets its paint again
      if (to !== gear) go(to);
      else {
        if (!now) stage.dress(null, [-0.2, 1]);
        go(gear, true);
      }
    }
  }
  hush();
}
/* the painted robots wait for a pointer: they are only fetched where there is one */
let painted = !matchMedia('(hover: hover)').matches;
async function paints() {
  if (painted) return;
  painted = true;
  await wait(1500);
  for (const c of $$('.color')) {
    await idle();
    new Image().src = c.src;
  }
}
$('#spec').onclick = () => {
  if (onSheet()) return sheets(false);
  try {
    history.pushState(null, '', '#blueprints');
  } catch {
    /* then the way back is the button */
  }
  sheets(true);
};
/* from sheet to sheet: the address stays, and reading goes on at the heading */
document.addEventListener('click', e => {
  const a = e.target.closest('#sheets a, .stamp a');
  if (!a || !onSheet() || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const s = $(a.hash);
  s.id === 'keven' ? scrollTo({ top: 0 }) : s.scrollIntoView();
  $('h1, h2', s).focus({ preventScroll: true });
});
addEventListener('scroll', follow, { passive: true });
addEventListener('resize', follow);
/* without WebGL they are the whole site */
function only() {
  gl = false;
  $('#spec').hidden = true;
  root.classList.remove('drive');
  root.classList.add('sheet');
  tint(BLUE);
  follow();
}
/* ---------- the CV ----------
   Every link to it is a plain link to the PDF, for a click with a key held down and for old browsers. Else it opens right here,
   in a window that comes with the first click (src/cv.js). It has an address of its own, #cv: so it can be sent to somebody,
   and the browser's way back closes it */
const cv = {
  it: null,
  way: false, // the browser's way back leads out of it
  /* one request for all who ask: a second one would not wait for the style that is still on its way */
  load() {
    return (this.ready ||= import('./cv.js').catch(e => {
      this.ready = null; // the next click tries again
      throw e;
    }));
  },
  async show(from, linked, keys) {
    if (this.it?.box.open) return;
    let make;
    try {
      make = (await this.load()).default;
      if (!make) throw 0;
    } catch {
      return location.assign('cv.pdf'); // the file itself needs none of this
    }
    this.it ||= make({ still, click: () => sound.click(), gone: () => this.gone() });
    if (!getComputedStyle(this.it.box).getPropertyValue('--night')) return location.assign('cv.pdf'); // its style got lost on the way
    const here = location.hash === '#cv';
    if (this.it.box.open || (linked && !here)) return; // clicked twice, or gone elsewhere in the meantime
    this.way = here && !!history.state?.cv; // after a reload, or a step forward, there is a page to go back to
    if (!here)
      try {
        history.scrollRestoration = 'manual'; // the way back moves nothing, and leaves the keyboard where it is
        history.pushState({ cv: true }, '', '#cv');
        this.way = true;
      } catch {
        /* then it has no address */
      }
    this.name = document.title;
    document.title = 'CV, Keven Quevedo'; // and what a printer calls it
    this.it.open(from, keys);
    if (this.it.box.offsetWidth >= innerWidth) stage?.rest(true); // it covers all of the machine
  },
  gone() {
    stage?.rest(onSheet());
    if (document.title.startsWith('CV,')) document.title = this.name;
    if (location.hash !== '#cv') return;
    if (this.way) history.back();
    else address(onSheet() && gl ? 'blueprints' : gear || 'keven');
  },
  /* the tab is called after the CV while it is open, and after the page again when it is closed */
  title(t) {
    if (this.it?.box.open) this.name = t;
    else document.title = t;
  },
};
document.addEventListener('click', e => {
  const a = e.target.closest?.('[data-cv]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !window.HTMLDialogElement?.prototype.showModal) return;
  e.preventDefault();
  cv.show($('svg', a) || a, false, !e.detail);
});
addEventListener('hashchange', () => {
  if (location.hash === '#cv') return cv.show(null, true);
  cv.it?.shut();
  history.scrollRestoration = 'auto';
});
/* a hand on its way there: then the window is there before the click */
for (const t of ['pointerover', 'focusin'])
  document.addEventListener(t, e => e.target.closest?.('[data-cv]') && cv.load().catch(() => {}), { passive: true });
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
    blocks = [$('#gate'), $('#info'), $('#apart')].map(e => e.getBoundingClientRect());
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
    /* one that had to give way to a button pushes those above it up */
    for (let i = group.length - 1; i > 0; i--) {
      const [a, b] = [group[i - 1].p, group[i].p];
      a.box[1] = Math.min(a.box[1], b.box[1] - a.h - 9);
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
  if (here === 'skills') return Math.round(Math.min((H < 640 ? 0.4 : 0.44) * H, 0.56 * W + 82)) + 'px'; // a train is long and low
  if (W >= 620) return here === 'experience' ? '44%' : '51%'; // the piles need the room
  if (here === 'projects') return `calc(44% + ${H > 500 && H < 760 ? 14 : 40}px)`; // the bar with all the robots stands above them. In a low window the words need the room
  if (here !== 'keven') return '44%';
  /* on the first page all of them must be in sight and clear of the gear stick; the machine takes the rest */
  const p = $('#keven>p:not(.lead,.further)');
  return Math.round(Math.max(0.36 * H, Math.min(0.48 * H, H - p.offsetTop - p.offsetHeight - 92))) + 'px';
}
/* where the bar with the robots ends, also while it is still on its way down */
const hung = () => $('#belt').offsetTop + $('#belt').offsetHeight;
let narrow = false;
function layout() {
  if (!stage || onSheet()) return;
  if (small() && !narrow) tuckLater(0); // the window has become a small one
  narrow = small();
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
    const over = gear === 'projects' ? hung() + 4 - r.y : 0;
    if (over > 12) r = { ...r, y: r.y + over, h: r.h - over }; // the bar with the robots hangs lower in narrow windows
  } else if (low()) {
    r = { x: 6, y: 68, w: W * 0.46 - 10, h: H - 78 };
    const over = gear === 'projects' && $('#belt').offsetLeft < 20 ? hung() + 4 - r.y : 0; // on small ones the bar has a line of its own
    r.y += over;
    r.h -= over;
    if (gear === 'facts' && r.w / 10.68 > r.h / 9.5) {
      const a = $('.logo').getBoundingClientRect().right + 8, // the aerial stays clear of the name, the hand of the words
        b = $('#facts h2').getBoundingClientRect().left - 7,
        k = Math.min(r.h / 9.5, (b - a) / 8.05);
      r.x = a - 2.62 * k;
      r.w = 10.68 * k;
    }
  } else {
    const t = m.getBoundingClientRect().top;
    r = { x: 10, y: 68, w: W - 20, h: t - 76 - (gear === 'contact' ? 0.045 * t : 0) }; // that machine has long feet
    if (gear === 'projects') {
      const under = hung() + 6;
      r.h -= under - r.y;
      r.y = under;
    }
  }
  if (gear === 'contact' && W < 980) {
    const low = Math.max(0, $('.logo').getBoundingClientRect().bottom - r.y + 5); // its dish stays clear of the name
    r.y += low;
    r.h -= low;
    if (W > H) r.w *= 0.95; // lying on its side: smaller, or its foot would leave the window
  }
  /* room for the card above the machine */
  if (gear === 'keven' && how.box.classList.contains('short') && !how.box.hidden) {
    const tip = Math.max(0, how.box.offsetTop + how.box.offsetHeight + 4 - r.y);
    r.y += tip;
    r.h -= tip;
  }
  stage.rect = r;
  /* where the belt may be seen: everywhere but behind the words */
  if (gear === 'projects') {
    const q = m.getBoundingClientRect();
    stage.room =
      W >= 980 ? { x: q.right, y: 0, w: W - q.right, h: H } : low() ? { x: 0, y: 0, w: q.x, h: H } : { x: 0, y: 0, w: W, h: q.y };
  }
  root.style.setProperty('--above', Math.round(Math.max(r.x, 200)) + 'px'); // where the card and its button stand on a wide screen
  stage.size();
  if (!small()) $('#gate').classList.remove('tucked');
  gate.size();
  const k = Math.min(r.w, r.h) * 0.2;
  for (const h of $$('.hit')) h.style.width = h.style.height = k + 'px';
  for (const p of pins) p.w = p.h = 0;
  if (gear === 'original') rear.place();
  if (gear === 'facts') board.fit();
  STOPS[gear]?.pile?.dodge();
  if (gear === 'projects' && m.scrollTop < Math.max(home, minis[cur].offsetTop - 4) + 3) begin(); // nobody has scrolled into the card yet, and now there is more room, or less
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
let typed = -1e9; // when a key was last used to change gear: then the heading takes the focus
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
  cv.title(GEARS[next].n ? `${GEARS[next].n}, Keven Quevedo` : title);
  $$('main>section').forEach(s => {
    const on = s.id === next;
    s.classList.toggle('on', on);
    if (on) [...s.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 9)));
  });
  root.dataset.gear = next;
  begin();
  $('main').classList.remove('held');
  trip.look();
  if (performance.now() - typed < 2500) $(`#${next} :is(h1,h2)`)?.focus({ preventScroll: true });
  typed = -1e9;
  const near = [prev, next].every(g => g === 'keven' || g === 'facts'); // down the first page and back: the stick stays in neutral
  if (!near) $('#gate').classList.remove('tucked');
  if (!prev && small()) $('#gate').classList.add('tucked'); // on a phone it stays small until it is touched
  tuckLater(1700);
  next === 'contact' ? $('#hello').setAttribute('aria-current', 'page') : $('#hello').removeAttribute('aria-current');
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
    if (gear !== next) return; // the visitor has gone on
    if (gear === 'facts') board.out(false); // no robot, no sign: then the facts stand in the text
    STOPS[gear]?.pile?.list.classList.add('flat'); // no machine: then all the cards lie open
    STOPS[gear]?.pile?.dodge();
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
  if (!onSheet()) tint(c);
  setTimeout(() => root.style.setProperty('--ground', c), still() ? 0 : 400);
  enter[next]?.(rig);
}
const jump = g => {
  if (g === (location.hash.slice(1) || 'keven')) go(g);
  else location.hash = g;
};

/* the paint of every page */
const PAINTS = {
  keven: '#79bfff',
  facts: '#ff5a36',
  projects: '#ffc62e',
  experience: '#ffabc6',
  skills: '#86e3bd',
  contact: '#c5adff',
  original: '#d0f04a',
};
/* a click on my name leads to the first page. Where one is already there, the paint of another page runs over it and back again,
   and nothing else happens */
let shade = 0;
$('.logo').addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (onSheet()) {
    e.preventDefault();
    if (gl) sheets(false, false, 'keven');
    else scrollTo({ top: 0 });
  } else if (driving()) {
    e.preventDefault();
    const others = Object.values(PAINTS).filter(c => c !== PAINTS.keven);
    if (gear === 'facts') way = [-0.3, -1]; // that is the way up
    if (gear !== 'keven') jump('keven');
    else if (stage.wash({ ground: others[shade % others.length] }, [1, -0.62])) shade++;
  }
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
    if (id !== this.id || this.seen || !this.box.hidden || gear !== 'keven' || !stage.on || onSheet()) return;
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
    const [a, b] =
      (gear === 'projects' && TIPS[minis[cur].dataset.mini]) ||
      TIPS[gear === 'skills' && crafts.at ? 'display' : gear] ||
      TIPS.keven;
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
  how.knob.onclick = () => (how.box.hidden || how.box.classList.contains('going') || !how.own ? how.open(true) : how.close());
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
      this.home.insertBefore(this.list, $('.stamp', this.home));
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
  if (!onSheet()) board.out(true);
  board.fit();
  const id = ++board.id;
  await stage.settled();
  await wait(650);
  if (id === board.id && gear === 'facts' && !still()) rig.wave(); // hello
};

/* ---------- scrolling: past the end of a page comes the next one, with the whole change of machine ---------- */
const PAGES = ['keven', 'facts', 'projects', 'experience', 'skills', 'contact', 'original'],
  driving = () => stage && gate && root.classList.contains('drive') && !root.classList.contains('leaving') && $('#leave').hidden,
  edge = dir => {
    if (STOPS[gear]?.pile) return STOPS[gear].pile.seen(dir);
    const m = $('main'),
      few = PAGES.indexOf(gear) < 2 ? 64 : 0, // the first two pages: in a low window only their last button lies below the edge
      cue = innerWidth < 980 && $('section.on .cue', m);
    if (gear === 'projects') {
      const c = minis[cur].getBoundingClientRect(),
        b = m.getBoundingClientRect();
      if (dir > 0 ? c.bottom - (m.scrollTop > home + 1 ? 15 : 28) <= b.bottom : c.top >= b.top - 4 || m.scrollTop <= home) return true; // the card is read, down to its button: what lies around it does not matter
    }
    if (dir < 0) return m.scrollTop <= (few || 1);
    if (cue && cue.getBoundingClientRect().bottom <= innerHeight + 10) return true; // on phones and tablets: as soon as one can read what comes next
    return m.scrollTop + m.clientHeight >= m.scrollHeight - (few || 30); // a last line of margin is not worth a movement of its own
  };
/* Where a text begins: at its top. But if a project does not fit below the heading, down to its lower edge, the heading gives way:
   then one sees the whole card, and one scroll leads on. On a wide screen it stands beside the machine and has room enough */
let home = 0;
const begin = () => {
  const m = $('main'),
    c = gear === 'projects' && innerWidth < 980 && minis[cur],
    free = c ? m.clientHeight - c.offsetHeight : 0, // the room above and below it
    air = Math.max(4, Math.min(10, free - 9)) - (free < -13 && free >= -24 ? -free - 13 : 0); // a little too long: rather its upper edge is cut than its button
  m.scrollTop = c && c.offsetTop + 3 > free ? c.offsetTop - air : 0;
  home = m.scrollTop;
  root.style.setProperty('--start', home + 'px'); // the browser goes there as well, when somebody opens the address or presses the same gear again
};
const zoomed = () => visualViewport?.scale > 1.05, // then a hand moves the picture, not the page
  slid = () => visualViewport?.offsetTop || 0;
let rest = 0, // no second turn before this moment
  soon = 0, // and none back before this one
  went = 0, // which way the last turn went
  way = null; // where the next wave runs to: up when you scroll down, otherwise the way the stick goes
/* pages with more than one place to stop at: the robots on the belt, and the cards on the pile. at: where one is; n: how many there are */
const STOPS = {
  projects: { at: () => cur, n: () => minis.length, go: i => pick(i), set: i => (cur = i) },
  experience: { at: () => steps.at, n: () => steps.n, go: i => deal(i), set: i => steps.lay(i), pile: steps },
  skills: { at: () => crafts.at, n: () => crafts.n, go: i => craft(i), set: i => crafts.lay(i), pile: crafts },
};
const next = (d, s = STOPS[gear]) => (s && s.at() + d >= 0 && s.at() + d < s.n() ? s.at() + d : -1);
/* says whether it has turned. Going back is possible sooner than going on; sure: a button was pressed that says so;
   finger: a swipe; at: when the hand moved, if that is not now */
function turn(dir, sure, finger, at) {
  const now = at ?? performance.now();
  if (now < (sure || dir === -went ? soon : rest) || !driving()) return false;
  if (next(dir) >= 0) {
    /* the next card may come as soon as the hand asks again: a swipe is over when the finger is up, a notch of the wheel when it is silent */
    rest = now + (finger ? 140 : 240);
    soon = sure ? now + 400 : rest; // a key that is held down goes on in steps
    STOPS[gear].go(next(dir));
    if (small()) $('#gate').classList.add('tucked'); // under a thumb that scrolls there should be no stick
    went = dir;
    return true;
  }
  const to = PAGES[PAGES.indexOf(gear) + dir];
  if (!to) return false;
  rest = now + (still() ? 300 : 1150); // the wave gets to its end first
  STOPS[to]?.set(dir > 0 ? 0 : STOPS[to].n() - 1);
  way = [0.3 * dir, dir];
  try {
    history.replaceState(null, '', '#' + to); // scrolling through should not fill the back button
    go(to);
  } catch {
    location.hash = to;
  }
  went = dir;
  soon = now + 400;
  if (small()) $('#gate').classList.add('tucked');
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
    end = 0, // since when a long text has been at its end within this movement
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
    },
    /* after a swipe the next text begins where it should: the last bit of the swing does not count */
    settle = () => {
      if (!thaw || STOPS[gear]?.pile) return;
      m.scrollTop = home;
      requestAnimationFrame(settle);
    };
  /* the machine feels the hand before it lets go: pulled at, it comes loose. Not where it stays, and only the next robot or part comes */
  const pull = (d, much) => {
    stage.pull = PAGES[PAGES.indexOf(gear) + d] && next(d) < 0 ? Math.max(0, Math.min(1, much)) * 0.3 : 0;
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
      const push =
        now > Math.max(rest, since + 480) && (flow > 2 * soft + 0.4 || (spent && now - since > 900 && flow > 0.6 * peak));
      if (pause > 260 || other || push) {
        dir = Math.sign(dy);
        armed = edge(dir);
        if (pause > 900 || other || push || !armed) sum = 0;
        if (thaw) melt();
        spent = false;
        early = gear === 'facts' && dir > 0 && now < rest;
        peak = end = 0;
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
      /* whoever goes on turning at the end of a long text gets on after a moment. A glide that dies away does not */
      if (!armed) {
        end = edge(dir) ? end || now : 0;
        if (end && now - end > 600 && flow > 0.8 * peak) {
          armed = true;
          sum = 0;
        }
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
      if (sum > 45 && (!early || flow > 0.5 * peak) && turn(dir, false, false, now)) {
        armed = false;
        spent = true;
        since = now;
        sum = 0;
        goal = m.scrollTop;
        if (!e.cancelable) freeze();
      } else pull(dir, early ? 0 : sum / 80);
      clearTimeout(calmDown);
      calmDown = setTimeout(() => (stage.pull = 0), 180);
    },
    { passive: false },
  );
  let q = null;
  /* a held pile gives way a little under the finger, and springs back */
  const give = px => {
    const l = STOPS[gear]?.pile?.list;
    if (l) l.style.transform = px ? `translateY(${px.toFixed(1)}px)` : '';
  };
  addEventListener(
    'touchstart',
    e => {
      q = null;
      if (stage) stage.pull = 0;
      if (!driving() || e.touches.length > 1 || gate.drag || e.target.closest?.('#rear,#how')) return; // on the plate of the stick a swipe counts, on its ball it moves the stick
      const a = e.touches[0];
      q = {
        x: a.clientX,
        y: a.clientY,
        up: edge(-1),
        down: edge(1),
        s: m.scrollTop,
        z: slid(),
        over: !m.contains(e.target),
        held: m.classList.contains('held'),
        board: e.target.closest?.('#n')?.value, // a swipe may begin on the slider, and then it moves it, too
      };
    },
    { passive: true },
  );
  addEventListener(
    'touchmove',
    e => {
      if (!q) return;
      const dy = q.y - e.touches[0].clientY;
      if (q.held) still() || give(-20 * Math.tanh(dy / 150));
      else if (q.over) m.scrollTop = q.s + dy;
      pull(Math.sign(dy), (dy > 0 ? q.down : q.up) ? (Math.abs(dy) - 10) / 150 : 0);
    },
    { passive: true },
  );
  addEventListener(
    'touchcancel',
    () => {
      if (q) give(0);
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
      give(0);
      const a = e.changedTouches[0],
        dy = q.y - a.clientY,
        far = Math.abs(dy) > 52 && Math.abs(dy) > 1.4 * Math.abs(q.x - a.clientX);
      /* enlarged, the picture moves first. And what is left of the swing must not move the next text */
      if (far && (dy > 0 ? q.down : q.up) && Math.abs(slid() - q.z) < 4 && turn(Math.sign(dy), false, true)) {
        freeze();
        settle();
        if (q.board) solver.size(+q.board);
      } else if (gear === 'projects' && m.scrollTop > 0 && m.scrollTop < home)
        m.scrollTo({ top: m.scrollTop < home / 2 ? 0 : home, behavior: still() ? 'auto' : 'smooth' }); // never half a heading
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
/* as long as it is not wholly in sight, nobody can read it: see .cut */
const sight = new IntersectionObserver(
  list => list.forEach(e => e.target.classList.toggle('cut', e.intersectionRect.height < e.boundingClientRect.height - 16)),
  { root: $('main'), threshold: [0, 0.2, 0.4, 0.6, 0.75, 0.8, 0.9, 1] },
);
const cues = PAGES.slice(0, -1).map(g => {
  const b = el(
    'button',
    { type: 'button', className: 'cue', onclick: () => ((typed = performance.now()), turn(1, true)) },
    beam(),
    el('span'),
  );
  $('#' + g).append(el('p', { className: 'further m' }, b));
  sight.observe(b);
  return b;
});
function say() {
  cues.forEach((b, i) => {
    const g = PAGES[i],
      name = g === 'projects' ? minis[cur + 1]?.querySelector('h3') : STOPS[g]?.pile.heads[STOPS[g].at() + 1]?.querySelector('b');
    name ? b.lastChild.replaceChildren('Scroll on: ', ...name.cloneNode(true).childNodes) : (b.lastChild.textContent = CUES[g]); // with what must not be torn apart in it
  });
  trip.look();
}

/* ---------- how close the end is: a line at the top of the window ----------
   Every page is a step on the way, and so is every robot and every card. A wheel rolls along and leaves the paints behind it that one has seen */
const stops = g => STOPS[g]?.n() || 1,
  ROAD = PAGES.slice(0, -1),
  sum = list => list.reduce((s, g) => s + stops(g), 0);
const trip = {
  box: $('#way'),
  word: $('#way span'),
  now: 0,
  goal: 0,
  look() {
    const plain = onSheet();
    if (plain) {
      this.goal = Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight - 70)); // the last bit is only margin
    } else if (gear) {
      const i = PAGES.indexOf(gear),
        m = $('main'),
        room = m.scrollHeight - m.clientHeight - home,
        part = room > 40 && PAGES[i + 1] ? (0.8 * Math.max(0, m.scrollTop - home)) / room : 0; // a long text counts, but only the next page makes it whole
      const from = sum(PAGES.slice(0, i));
      this.goal = (from + (STOPS[gear]?.at() || 0) + part) / sum(ROAD);
      this.box.style.setProperty('--from', (from / sum(ROAD)).toFixed(4)); // from here on it is this page, whose paint could not be seen on itself
    }
    this.box.classList.toggle('on', this.goal > 0.004);
    if (still() || !stage || plain) this.draw((this.now = this.goal));
  },
  draw(k) {
    this.box.style.setProperty('--k', k.toFixed(4));
    this.box.classList.toggle('late', k > 0.9);
    const say = Math.round(k * 100) + '%';
    if (this.word.textContent !== say) this.word.textContent = say;
  },
  frame(dt) {
    if (this.now === this.goal) return;
    this.now += (this.goal - this.now) * (1 - Math.exp(-7 * dt));
    if (Math.abs(this.now - this.goal) < 0.0004) this.now = this.goal;
    this.draw(this.now);
  },
};
/* the paints of the pages, each as long as its page */
{
  let x = 0;
  const at = () => `calc(12px + (100% - 24px) * ${(x / sum(ROAD)).toFixed(4)})`,
    bands = ROAD.map(g => {
      const from = at();
      x += stops(g);
      return `${PAINTS[g]} ${from} ${at()}`;
    });
  $('#way i').style.background = `linear-gradient(90deg, ${bands})`;
}
/* on the sheets the number stands over words: there it only shows while somebody scrolls */
let resting = 0;
addEventListener(
  'scroll',
  () => {
    if (!onSheet()) return;
    trip.box.classList.add('moving');
    clearTimeout(resting);
    resting = setTimeout(() => trip.box.classList.remove('moving'), 900);
  },
  { passive: true },
);
steps.lay(0);
crafts.lay(0);

/* ---------- 1: the projects ---------- */
const LABELS = {
  emotion: { eye: 'CNN reads the face', ear: 'LSTM hears the voice', fusion: 'Late fusion', dial: '53% right' },
  queens: { queen: 'One queen in every row', wheels: 'A wheel for each row', cabinet: 'Depth-first search' },
  recorder: { pen: 'Charts with Chart.js', paper: 'Prices from Marketstack', dials: 'Sign-in with Firebase' },
  scraper: { belt: 'Job ads come in', head: 'BeautifulSoup reads them', tray: 'Matches land here' },
  camera: { iris: 'OpenCV sees a face', body: 'App in KivyMD', lock: 'Accounts in MySQL' },
  car: { car: 'You steer', road: 'The track, in pygame', arm: 'Holds the car' },
  tailor: { sheet: 'The CV', needle: 'Fits it to the job', scissors: "Cuts what isn't true" },
  archive: { files: 'Never leave the house', eye: 'Looks it up itself', plug: 'Plugged in nowhere' },
  houses: { beach: 'Beach houses', nature: 'Nature houses', city: 'Apartments' },
};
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
  if (was !== cur) begin();
  say();
  $$('#line button').forEach((b, k) => b.setAttribute('aria-current', k === cur));
  take(false);
  how.tip();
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
$('#belt').addEventListener('click', e => e.detail && document.activeElement.blur()); // pressed by hand it does not keep the space bar to itself
$('#apart').onclick = () => {
  take($('#apart').getAttribute('aria-pressed') !== 'true');
  sound.snap(3);
};
before.projects = () => {
  minis.forEach((m, k) => m.classList.toggle('on', k === cur)); // the words do not wait for the machine
  begin();
};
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

/* ---------- 2: experience. Five cards on a pile, and with each of them the robot gets its next parts ---------- */
/* the machine of a pile. If its file did not come when the page was opened, but is there now, the page starts once more, with it */
async function crew(name, pile) {
  const here = gear,
    rig = await stage?.get(name).catch(() => null);
  if (!rig || gear !== here) return null;
  if (!pile.flat) return rig;
  go(gear, true).catch(console.error);
  return null;
}
const near = () => (steps.at + 1 < steps.n ? 's' + (steps.at + 1) : 'main'); // the camera comes closer while there is little to see
let hello = 0;
async function deal(n) {
  const was = steps.at;
  steps.lay(n);
  steps.keep();
  const rig = await crew('robot', steps);
  if (!rig || steps.at !== n || gear !== 'experience') return;
  rig.step(n + 1);
  stage.view(near());
  if (was !== n) sound.snap(n + 1);
  greet(rig);
}
/* complete, it says hello */
const greet = rig => {
  const done = () => gear === 'experience' && steps.at === steps.n - 1;
  clearTimeout(hello);
  if (done() && !still()) hello = setTimeout(() => done() && rig.wave(), 1500);
};
before.experience = async () => {
  const rig = await stage.get('robot');
  steps.list.classList.remove('flat');
  rig.step(steps.at + 1, true);
};
enter.experience = rig => {
  stage.view(near());
  steps.keep();
  greet(rig);
};
leave.experience = () => clearTimeout(hello);

/* ---------- 3: skills. The same pile: the first card has the train, and with the others the controller changes its subject ---------- */
const WHEELS = $$('#list li').map(li => $$('b, span', li).map(e => e.textContent)), // name, and where it was used
  COG =
    'M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zM12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1',
  wheelBtns = WHEELS.map(([name], i) =>
    el('button', { type: 'button', ariaPressed: 'false', onclick: () => pull(i) }, drawing(COG), name),
  );
$('#wheels').append(...wheelBtns.map(b => el('li', {}, b)));
const fit = (...words) => $('#fitted').replaceChildren(...words);
/* pulling a wheel: the camera steps round to the side, so that it can be seen coming out */
async function pull(i) {
  const [name, where] = WHEELS[i];
  if (crafts.flat) fit(el('b', { textContent: name }), where); // no machine: then at least the words
  const rig = await crew('skills', crafts);
  if (!rig || crafts.at) return; // pressed while its card was already closing
  const out = rig.pulled === i ? -1 : i;
  rig.pull(out);
  stage.view(out < 0 ? 'main' : 'out');
  sound.click();
  wheelBtns.forEach((b, k) => b.setAttribute('aria-pressed', k === out));
  out < 0 ? fit('Back in its place, and the bell rings again.') : fit(el('b', { textContent: name }), where);
  alone(rig);
  $('#fitted').scrollIntoView({ block: 'nearest' }); // the wheels stay where the finger is, if the answer can be read there
}
/* with a wheel out only its own name is left: the others would hang on the wrong wheels */
const alone = rig => pins.forEach((p, i) => p.text && p.e.classList.toggle('away', rig.pulled >= 0 && i !== rig.pulled));
/* every wheel back in its place */
const whole = rig => {
  if (rig.pulled >= 0) rig.pull(-1);
  wheelBtns.forEach(b => b.setAttribute('aria-pressed', false));
  fit('Pick a wheel to see where I have used it.');
};
async function craft(n) {
  const was = crafts.at;
  crafts.lay(n);
  crafts.keep();
  const rig = await crew('skills', crafts);
  if (!rig || crafts.at !== n || gear !== 'skills') return;
  if (was !== n) sound.snap(n + 1);
  subject(rig);
}
function subject(rig) {
  const n = crafts.at;
  if (n) whole(rig);
  rig.tell(n);
  how.tip();
  stage.view(n ? (innerWidth < 980 ? 'desk' : 'turn') : rig.pulled >= 0 ? 'out' : 'main');
  /* the names hang on the wheels while the card about them lies open. On a phone, whichever way it is held, they would lie on each other */
  tags(
    n || innerWidth < 560 || low() || (innerWidth < 980 && innerHeight < 800)
      ? []
      : WHEELS.map(([name], i) => ({ at: rig.anchors['g' + i], text: name, on: true, down: rig.under[i], click: () => pull(i) })),
  );
  alone(rig);
}
before.skills = async () => {
  await stage.get('skills');
  crafts.list.classList.remove('flat');
};
enter.skills = rig => {
  rig.onStrike = () => gear === 'skills' && sound.bell();
  crafts.keep();
  subject(rig);
};
leave.skills = async () => whole(await stage.get('skills'));

/* ---------- 4: contact ---------- */
leave.contact = async () => (await stage.get('keys')).paper(0);
enter.contact = rig => {
  setTimeout(() => gear === 'contact' && rig.paper(0.6), still() ? 0 : 1500);
  const links = $$('.reach a[target], #mail'),
    /* the paper between the tyres is the CV. A hand on it, and they push it a bit further */
    sheet = el('a', { className: 'hit', href: 'cv.pdf', tabIndex: -1, title: 'My CV' }),
    push = on => gear === 'contact' && rig.paper(on ? 0.7 : 0.6);
  sheet.dataset.cv = '';
  for (const a of [sheet, $('.reach [data-cv]')]) {
    a.onpointerenter = () => push(true);
    a.onpointerleave = () => push(false);
  }
  tags([
    ...links.map((a, i) => {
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
    { at: rig.anchors.paper, node: sheet, on: true, down: 0.95 },
    { at: rig.anchors.paper, text: 'My CV', on: true, down: -0.55, click: () => sheet.click() },
  ]);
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
      gone = () => gear !== 'original' || id !== this.id || onSheet();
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
    if (cv.it?.box.open) return;
    if (e.key === 'Escape' && onSheet()) return sheets(false);
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      !root.classList.contains('drive') ||
      root.classList.contains('leaving') ||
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
    const space = e.key === ' ' && gear !== 'keven' && gear !== 'facts' && !e.target.closest?.('button,a');
    if (space || /^(Arrow|Page)(Down|Up)$/.test(e.key)) {
      const dir = (space ? !e.shiftKey : e.key.endsWith('Down')) ? 1 : -1;
      if (!edge(dir))
        $('main').scrollBy({
          top: dir * (space || e.key.startsWith('Page') ? $('main').clientHeight * 0.85 : 80),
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
  if (cv.it?.box.open) return; // it prints itself
  paper = root.classList.contains('drive');
  if (paper) sheets(true, true);
});
addEventListener('afterprint', () => {
  if (paper) sheets(false, true);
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
  const linked = location.hash === '#blueprints'; // somebody was given the link to them
  root.classList.add(linked ? 'sheet' : 'drive');
  board.box.hidden = true;
  if (linked) sheets(true, true);
  else board.out(true);
  const wanted = () => {
    const g = location.hash.slice(1);
    return Object.hasOwn(GEARS, g) ? g : 'keven';
  };
  $('#' + (root.dataset.gear = wanted())).classList.add('on'); // the words are there before the machine is
  const start = async () => {
    stage = new Stage($('#machine'), { still, parts: { glyphs, icons } });
    if (/[?&]fixed/.test(location.search)) stage.fixed = true;
    gate = new Gate($('#gate'), { still, onShift: jump, onTouch: () => tuckLater(4200) });
    stage.beat = () => (sound.on ? (sound.music?.beat() ?? null) : null); // with the band playing the machines move to the beat
    stage.hooks.push(dt => {
      gate.frame(dt, stage.w);
      trip.frame(dt);
      if (pins.length) pinned();
      board.place();
      how.frame();
      if (gear === 'original' && !rear.box.hidden && !rear.box.classList.contains('full')) rear.place();
      sound.drive(stage.w);
    });
    stage.rest(onSheet());
    layout();
    hands();
    scrolling();
    addEventListener('resize', layout);
    /* a phone is turned, or a window pulled: the open card of a pile stays in sight, and camera and names suit the new size */
    let size = [innerWidth, innerHeight],
      pause = 0;
    addEventListener('resize', () => {
      clearTimeout(pause);
      pause = setTimeout(() => {
        if (matchMedia('(pointer: coarse)').matches && innerWidth === size[0] && Math.abs(innerHeight - size[1]) < 120) return; // on a phone: only the bars of the browser came or went
        size = [innerWidth, innerHeight];
        if (onSheet()) return;
        STOPS[gear]?.pile?.keep();
        if (gear === 'skills') stage.get('skills').then(rig => gear === 'skills' && subject(rig));
      }, 160);
    });
    /* reading: the stick shrinks out of the way, and only comes back when it is touched or the gear changes */
    $('main').addEventListener(
      'scroll',
      e => {
        if (small() && e.target.scrollTop > home + 24) $('#gate').classList.add('tucked');
        trip.look();
        STOPS[gear]?.pile?.dodge();
      },
      { passive: true },
    );
    $('#gate').addEventListener('focusin', e => e.target.matches(':focus-visible') && $('#gate').classList.remove('tucked'));
    window.site = { stage, gate, go, sound };
    addEventListener('hashchange', () => {
      const g = location.hash.slice(1) || 'keven';
      if (g === 'cv') return;
      if (g === 'blueprints') onSheet() || sheets(true);
      else if (onSheet())
        stage.r.getContext().isContextLost() || sheets(false, false, Object.hasOwn(GEARS, g) ? g : 'keven'); // the browser's way back, if there is a machine to go back to
      else go(g);
    });
    /* the graphics card has given up. If it does not come back soon, the sheets take over */
    let lost = 0;
    $('#machine').addEventListener('webglcontextlost', () => (lost = setTimeout(() => sheets(true, true), 3000)));
    $('#machine').addEventListener('webglcontextrestored', () => clearTimeout(lost));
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
        if (r === 'robot') $$('.parts img').forEach(i => (i.loading = 'eager')); // so that no card comes without its picture
      }
      await idle();
      if (!navigator.connection?.saveData) cv.load().catch(() => {});
    })();
  };
  /* if a file does not arrive, the plain page takes over */
  const plain = e => {
    console.error(e);
    stage?.rest(true);
    board.out(false);
    only();
  };
  fonts.then(start).catch(plain);
} else only();
if (location.hash === '#cv') cv.show(null, true); // somebody was given the link to it: it does not wait for the machine
