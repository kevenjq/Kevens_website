/* The CV, to be read right here: a sheet that two hands hold up, and around it what a PDF viewer has. Previews, size, turning, a pen,
   a step back, saving, printing. The sheet is drawn from public/cv.pdf when the site is built (cv.plugin.ts), so it stays sharp at any size.
   This file comes with the first click on the CV. It needs neither the machines nor the gear stick. */
import cv from 'virtual:cv';
import './cv.css';

const INCH = 96 / 72, // at 100 % a point is as large as on paper
  UNIT = 2000, // the grid the letters are drawn on, see cv.plugin.ts
  STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5],
  FILE = 'cv.pdf',
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  safe = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`),
  wait = ms => new Promise(r => setTimeout(r, ms));

const ICON = {
  out: 'M5 12h14',
  in: 'M12 5v14M5 12h14',
  page: 'M5.5 3h13v18h-13zM12 7v10M9.3 9.5 12 6.8l2.7 2.7M9.3 14.5l2.7 2.7 2.7-2.7',
  width: 'M3 5.5h18v13H3zM7 12h10M9.5 9.3 6.8 12l2.7 2.7M14.5 9.3l2.7 2.7-2.7 2.7',
  turn: 'M4 4.4v5.2h5.2M4.5 9.3a8.4 8.4 0 1 1-.7 4.8M9.5 9.2h5.4v6.6H9.5z',
  pen: 'm4 20 1.1-4.7L15.9 4.5a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.7 18.9zM13.8 6.7l3.5 3.5M13 20.3c2.6-2.4 3.2 1.3 7-.6',
  undo: 'M8.6 5 4 9.6l4.6 4.6M4.4 9.6h9.3a5.4 5.4 0 0 1 0 10.8H10',
  redo: 'M15.4 5 20 9.6l-4.6 4.6M19.6 9.6h-9.3a5.4 5.4 0 0 0 0 10.8H14',
  save: 'M12 3.5v11.3M7.4 10.6 12 15.2l4.6-4.6M4 17.5v3h16v-3',
  print: 'M7 8V3.5h10V8M7 17H3.5V8h17v9H17M7 13.5h10v7H7z',
  tab: 'M13.5 4H20v6.5M19.6 4.4l-9.1 9.1M17 13.5V20H4V7h6.5',
  close: 'm5 5 14 14M19 5 5 19',
};
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[d]}"/></svg>`,
  key = (what, name, more = '') => `<button type="button" data-do="${what}" title="${name}" aria-label="${name}"${more}>${icon(what)}</button>`;

/* the display that shows the size, as on the robots: five by seven dots for every sign */
const DOTS = {
  0: '0e11131519110e',
  1: '040c040404040e',
  2: '0e11010204081f',
  3: '1f02040201110e',
  4: '02060a121f0202',
  5: '1f101e0101110e',
  6: '0608101e11110e',
  7: '1f010204080808',
  8: '0e11110e11110e',
  9: '0e11110f01020c',
  '%': '18190204081303',
};
const dots = text => {
  let d = '';
  [...text].forEach((c, i) => {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 5; x++)
        if ((parseInt(DOTS[c].slice(y * 2, y * 2 + 2), 16) >> (4 - x)) & 1) d += `M${i * 6 + x} ${y}h.86v.86h-.86z`;
  });
  return `<svg viewBox="-1.5 -1.5 ${text.length * 6 + 2} 10" aria-hidden="true"><path d="${d}"/></svg>`;
};

/* a hand of a robot: three fingers with a pin in each, and behind the sheet the beam they sit on */
const HAND = `<svg viewBox="0 0 46 66" aria-hidden="true"><rect x="21" y="1.5" width="17" height="63" rx="8.5" fill="#c2cad2"/><circle class="k" cx="29.5" cy="10" r="3.4"/><circle class="k" cx="29.5" cy="56" r="3.4"/>${[
  3, 23.5, 44,
]
  .map(
    y =>
      `<rect x="2" y="${y}" width="33" height="18.5" rx="9" fill="#ffc62e"/><circle cx="11.6" cy="${y + 9.25}" r="4.6" fill="#2a2a30"/><circle cx="11.6" cy="${y + 9.25}" r="1.5" fill="#ffc62e" stroke="none"/>`,
  )
  .join('')}</svg>`;

/* the little one from the second page. It keeps an eye on the hand of the reader */
const HELPER = `<svg class="helper" viewBox="0 0 132 140" aria-hidden="true">
  <path class="p" d="M66 8v14"/><circle cx="66" cy="8" r="5.6" fill="#ff7a1a"/>
  <g class="arm"><rect x="100" y="38" width="13" height="36" rx="6.5" fill="#5a616b" transform="rotate(24 106 72)"/><circle cx="118" cy="36" r="9" fill="#79bfff"/>
    <g class="pencil"><path d="m113 44 22-34 7 4.6-22 34-8.8 4.6z" fill="#2c4bff"/><path d="m113 44-1.8 9.2 8.8-4.6z" fill="#fffaf0"/></g></g>
  <rect x="17" y="70" width="13" height="34" rx="6.5" fill="#5a616b" transform="rotate(20 24 74)"/><circle cx="13" cy="104" r="9" fill="#79bfff"/>
  <rect x="45" y="98" width="13" height="26" rx="4" fill="#c2cad2"/><rect x="74" y="98" width="13" height="26" rx="4" fill="#c2cad2"/>
  <path d="M34 137v-6a12 12 0 0 1 12-12h11a7 7 0 0 1 7 7v11z" fill="#79bfff"/><path d="M98 137v-6a12 12 0 0 0-12-12H75a7 7 0 0 0-7 7v11z" fill="#79bfff"/>
  <circle cx="66" cy="66" r="43" fill="#79bfff"/><path d="M99.6 39.2A43 43 0 0 1 39.2 99.6 47 47 0 0 0 99.6 39.2z" fill="#4f9ee8" stroke="none"/>
  <circle cx="66" cy="62" r="28" fill="#ffc62e"/><circle cx="66" cy="62" r="20.5" fill="#fffaf0"/>
  <g class="eye"><circle cx="66" cy="62" r="10.5" fill="#14110f"/><circle cx="62" cy="58" r="3.4" fill="#fffaf0" stroke="none"/></g>
  <path class="lid" d="M45.5 62a20.5 20.5 0 0 1 41 0 20.5 20.5 0 0 1-41 0z" fill="#79bfff"/>
  <circle class="k" cx="66" cy="27.5" r="2.6"/><circle class="k" cx="31" cy="66" r="2.6"/><circle class="k" cx="101" cy="66" r="2.6"/></svg>`;

/* a page: runs of letters, each letter an outline that is put behind the one before it. All else is drawn as it came, see cv.plugin.ts */
const drawing = p =>
  p.body
    .map(e => {
      if (typeof e === 'string') return e;
      const [a, b, c, d, x, y, look, ...q] = e;
      let line = '',
        at = 0;
      for (let i = 0; i < q.length; i += 2) {
        const [m, n, rest] = p.glyphs[q[i]];
        at += q[i + 1];
        line += `M${m + at} ${n}${rest}`;
      }
      return `<path transform="matrix(${[a, b, c, d].map(v => v / UNIT).join(' ')} ${x} ${y})"${look} d="${line}"/>`;
    })
    .join('');
const TAG = ['p', 'h2', 'h3', 'p'],
  /* how much white follows a piece of text. It belongs to it: a hand that selects does not have to stay on the letters */
  white = ([x, y, w, s], p) =>
    Math.max(
      0,
      Math.min(p.w, ...p.text.flat().flatMap(([a, b]) => (a > x + w && Math.abs(b - y) < s ? [a - 2] : []))) - x - w,
    ).toFixed(1),
  bare = s => s.replace(/^mailto:|^https?:\/\/|^www\./g, '').replace(/^www\.|\/$/g, ''),
  /* a piece of text, and the link that lies on it. Where the words are nothing but the address, only the link is read out */
  piece = (l, p) => {
    const over = p.links.filter(({ at: [a, b, c, d] }) => l[1] > b && l[1] < d + 3 && a < l[0] + l[2] - 1 && c > l[0] + 1);
    return `<span${l[4] ? ' class="b"' : ''}${over.some(({ to }) => bare(to) === bare(l[5])) ? ' aria-hidden="true"' : ''} data-w="${l[2]}" data-r="${white(l, p)}" style="--x:${l[0]};--y:${l[1]};--s:${l[3]}">${safe(l[5])}</span>${over
      .map(
        ({ to, at: [a, b, c, d] }) =>
          `<a href="${safe(to)}"${to.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'} aria-label="${safe(bare(to))}" title="${safe(bare(to))}" style="--x:${a};--y:${b};--l:${c - a};--t:${d - b}"></a>`,
      )
      .join('')}`;
  },
  lines = (q, p) => q.map(l => piece(l, p)).join('<br>'),
  /* lines with a dot in front of them are points of a list, and what follows such a line belongs to it */
  block = (b, p) => {
    const tag = TAG[b[0][4]],
      first = b.findIndex(l => l[6]);
    if (first < 0) return `<${tag}>${lines(b, p)}</${tag}>`;
    const points = [];
    for (const l of b.slice(first)) l[6] ? points.push([l]) : points.at(-1).push(l);
    return `${first ? `<${tag}>${lines(b.slice(0, first), p)}</${tag}>` : ''}<ul>${points.map(q => `<li>${lines(q, p)}</li>`).join('')}</ul>`;
  },
  leaf = (p, i) =>
    `<div class="slot" style="--w:${p.w};--h:${p.h}"><div class="leaf"><svg viewBox="0 0 ${p.w} ${p.h}" aria-hidden="true"><g id="cv-page-${i}">${drawing(p)}</g></svg><div class="words">${p.text.map(b => block(b, p)).join('')}</div><svg class="ink" viewBox="0 0 ${p.w} ${p.h}" aria-hidden="true"></svg></div></div>`,
  mini = (p, i) =>
    `<button type="button" class="thumb" data-page="${i}" aria-label="Page ${i + 1}"><span class="map" style="--w:${p.w};--h:${p.h}"><svg viewBox="0 0 ${p.w} ${p.h}" aria-hidden="true"><use href="#cv-page-${i}"/></svg><i></i></span><b>${i + 1}</b></button>`;

/* still: whether nothing may move. click: the sound of a key. gone: called when it has been closed */
function viewer({ still, click, gone }) {
  const box = document.createElement('dialog'),
    n = cv.pages.length,
    paper = `Keven-Quevedo-CV.pdf`;
  box.id = 'cv';
  box.className = 'cv';
  box.setAttribute('aria-label', 'CV of Keven Quevedo');
  box.innerHTML = `
    <div class="bar">
      <p class="who"><i aria-hidden="true"></i><b>Keven Quevedo, CV</b><span class="count" aria-label="Page 1 of ${n}"><b>1</b> / ${n}</span></p>
      <div class="tray" role="toolbar" aria-label="The sheet">
        ${key('out', 'Smaller')}<button type="button" class="lcd" data-do="full" title="Back to 100 %"></button>${key('in', 'Larger')}<hr>
        ${key('page', 'Whole page')}${key('turn', 'Turn it')}<hr>
        ${key('pen', 'Draw on it. Only you see that', ' aria-pressed="false"')}${key('undo', 'Take back', ' disabled')}${key('redo', 'Draw it again', ' disabled')}
      </div>
      <div class="ends">
        <a class="save" href="${FILE}" download="${paper}" title="Save the PDF, ${Math.round(cv.size / 1000)} KB">${icon('save')}<span>Download</span></a>
        ${key('print', 'Print it')}<a class="tab" href="${FILE}" target="_blank" rel="noopener" title="The PDF in a tab of its own" aria-label="The PDF in a tab of its own">${icon('tab')}</a>${key('close', 'Close')}
      </div>
    </div>
    <div class="rail">${cv.pages.map(mini).join('')}${HELPER}</div>
    <div class="desk" tabindex="0" autofocus role="document" aria-label="The CV"><div class="stack">${cv.pages.map(leaf).join('')}<span class="hand l">${HAND}</span><span class="hand r">${HAND}</span></div></div>`;
  document.body.append(box);

  const $ = s => box.querySelector(s),
    $$ = s => [...box.querySelectorAll(s)],
    desk = $('.desk'),
    stack = $('.stack'),
    lcd = $('.lcd'),
    leaves = $$('.leaf'),
    thumbs = $$('.thumb'),
    button = what => $(`[data-do="${what}"]`),
    /* a key that goes to sleep under the finger would take the keyboard with it: the sheet gets it */
    sleep = (what, on) => {
      const b = button(what);
      if (on && b === document.activeElement) desk.focus({ preventScroll: true });
      b.disabled = on;
    };
  let z = 1, // 1 is 100 %
    fit = 'auto', // 'width', 'page', or 'auto' for 100 % at most: it follows the window
    want = 1, // or the size somebody has chosen. In a narrow window, or lying on its side, the sheet may have to be smaller
    over = false, // whether it was chosen wider than the window
    spin = 0, // quarters of a turn, to the left
    pen = false,
    from = null, // what it came out of, and goes back to
    busy = false;

  let room = '';
  const measure = () => (room = desk.clientWidth + 'x' + desk.clientHeight);

  /* ---------- size ---------- */
  const lying = () => spin % 2 === 1,
    widest = () => {
      const p = cv.pages.reduce((a, b) => (b.w > a.w ? b : a));
      return lying() ? [p.h, p.w] : [p.w, p.h];
    },
    /* how large it is when it just fits */
    goal = kind => {
      const [w, h] = widest(),
        s = getComputedStyle(desk),
        W = desk.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight),
        H = desk.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom),
        k = W / (w * INCH);
      return clamp(Math.min(k, { page: H / (h * INCH), auto: 1 }[kind] ?? k), 0.1, 5);
    };
  /* at: the point in the window that stays on its word, to: where that word goes. soft: one can see it grow, from where the eye has seen it */
  function size(next, { at, to = at, soft = false, seen = stack.getBoundingClientRect() } = {}) {
    const d = desk.getBoundingClientRect();
    for (const m of stack.getAnimations()) m.cancel();
    const a = stack.getBoundingClientRect(),
      p = at || [d.left + d.width / 2, d.top + d.height / 2],
      q = to || p,
      u = clamp((p[0] - a.left) / a.width, 0, 1),
      v = clamp((p[1] - a.top) / a.height, 0, 1);
    const set = k => stack.style.setProperty('--z', (z = k) * INCH);
    set(clamp(next, Math.min(0.25, goal('page')), 5));
    /* a scrollbar may have come or gone with it, and then there is less room or more. If the larger sheet calls it back, the smaller one stays */
    if (fit && Math.abs(goal(fit) - z) > 0.001) {
      const small = z;
      set(goal(fit));
      if (goal(fit) < z - 0.001) set(Math.min(small, goal(fit)));
    }
    const b = stack.getBoundingClientRect();
    desk.scrollLeft += b.left + u * b.width - q[0];
    desk.scrollTop += b.top + v * b.height - q[1];
    const text = Math.round(z * 100) + '%';
    if (lcd.dataset.text !== text) {
      lcd.innerHTML = dots((lcd.dataset.text = text));
      lcd.setAttribute('aria-label', `Size ${text}. Back to 100 %`);
    }
    sleep('out', z <= Math.min(0.251, goal('page') + 0.001));
    sleep('in', z >= 4.99);
    const f = $('[data-do="page"],[data-do="width"]').dataset.do;
    sleep(f, Math.abs(goal(f) - z) < 0.004); // on an upright phone the whole width is the whole page
    box.classList.toggle('tiny', z < 0.7);
    measure(); // a scrollbar that came or went by this is no new window
    look();
    if (!soft || still()) return;
    const c = stack.getBoundingClientRect();
    stack.animate(
      [{ transform: `translate(${seen.left - c.left}px,${seen.top - c.top}px) scale(${seen.width / c.width})` }, { transform: 'none' }],
      { duration: 210, easing: 'cubic-bezier(0.2,0.9,0.3,1)' },
    ).onfinish = look;
  }
  const pick = (next, how) => {
      hold(null);
      size(next, how);
      want = z;
      over = z > goal('width') + 0.005;
    },
    hold = kind => {
      fit = kind;
      /* the key shows what it will do next */
      const b = $('[data-do="page"],[data-do="width"]'),
        next = kind === 'page' ? 'width' : 'page',
        name = next === 'page' ? 'Whole page' : 'Whole width';
      b.dataset.do = next;
      b.innerHTML = icon(next);
      b.title = name;
      b.setAttribute('aria-label', name);
    },
    step = (dir, how) => {
      const next = dir > 0 ? STEPS.find(s => s > z + 0.005) : STEPS.findLast(s => s < z - 0.005);
      if (next) pick(next, { soft: true, ...how });
    };

  /* ---------- which part of it is in sight ---------- */
  let now = 0;
  function look() {
    if (box.classList.contains('flying') || stack.getAnimations().length) return; // it is not on the desk yet, or still moving there
    const d = desk.getBoundingClientRect();
    let most = 0,
      best = 0;
    const seen = leaves.map((l, i) => {
      const r = l.getBoundingClientRect(),
        x0 = clamp((d.left - r.left) / r.width, 0, 1),
        x1 = clamp((d.right - r.left) / r.width, 0, 1),
        y0 = clamp((d.top - r.top) / r.height, 0, 1),
        y1 = clamp((d.bottom - r.top) / r.height, 0, 1),
        area = (x1 - x0) * (y1 - y0) * r.width * r.height;
      if (area > most) [most, best] = [area, i];
      return [x0, y0, x1, y1];
    });
    now = best;
    thumbs.forEach((t, i) => {
      const [x0, y0, x1, y1] = seen[i],
        f = t.querySelector('i').style;
      [f.left, f.top, f.width, f.height] = [x0, y0, x1 - x0, y1 - y0].map(v => (v * 100).toFixed(2) + '%');
      f.display = x1 > x0 && y1 > y0 ? '' : 'none';
      i === now ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current');
    });
    $('.count b').textContent = now + 1;
    $('.count').setAttribute('aria-label', `Page ${now + 1} of ${n}`);
  }
  desk.addEventListener('scroll', look, { passive: true });
  /* the small picture is a map: where one presses is where one reads */
  thumbs.forEach((t, i) => {
    const m = t.querySelector('.map'),
      go = (e, soft) => {
        const r = m.getBoundingClientRect(),
          l = leaves[i].getBoundingClientRect(),
          d = desk.getBoundingClientRect();
        desk.scrollBy({
          left: l.left + ((e.clientX - r.left) / r.width) * l.width - (d.left + d.width / 2),
          top: l.top + ((e.clientY - r.top) / r.height) * l.height - (d.top + d.height / 2),
          behavior: soft && !still() ? 'smooth' : 'instant',
        });
      };
    let held = false;
    t.onpointerdown = e => {
      if (e.button) return;
      held = true;
      t.setPointerCapture(e.pointerId);
      go(e, true);
    };
    t.onpointermove = e => held && e.buttons && go(e);
    t.onpointerup = t.onpointercancel = () => (held = false);
    t.onclick = e => !e.detail && leaves[i].scrollIntoView({ block: 'start', behavior: still() ? 'instant' : 'smooth' }); // from the keyboard
  });

  /* ---------- turning ---------- */
  function turn() {
    spin = (spin + 1) % 4;
    box.dataset.spin = spin;
    size(fit ? goal(fit) : over && !lying() ? want : Math.min(want, goal('width')));
    desk.scrollTo({ top: 0, left: (desk.scrollWidth - desk.clientWidth) / 2, behavior: 'instant' });
    look();
    if (!still())
      stack.animate([{ transform: 'rotate(90deg) scale(0.8)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(0.25,1.35,0.45,1)' }).onfinish = look;
  }

  /* ---------- the pen: lines on the sheet that nobody else sees ---------- */
  const lines = [],
    back = [];
  let line = null;
  const marks = () => {
      sleep('undo', !lines.length);
      sleep('redo', !back.length);
      box.classList.toggle('drawn', lines.length + back.length > 0);
    },
    draw = on => {
      pen = on;
      box.classList.toggle('pen', on);
      button('pen').setAttribute('aria-pressed', on);
    },
    undo = () => {
      const e = lines.pop();
      if (e) (back.push(e), e.remove());
      marks();
    },
    redo = () => {
      const e = back.pop();
      if (e) (lines.push(e), e.host.append(e));
      marks();
    },
    path = q => {
      if (q.length < 2) return `M${q[0]}h.01`;
      let d = `M${q[0]}`;
      for (let i = 1; i < q.length - 1; i++) d += `Q${q[i]} ${[0, 1].map(k => ((q[i][k] + q[i + 1][k]) / 2).toFixed(1))}`;
      return d + `L${q.at(-1)}`;
    };
  leaves.forEach(l => {
    const ink = l.querySelector('.ink'),
      spot = e => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ink.getScreenCTM().inverse());
        return [+p.x.toFixed(1), +p.y.toFixed(1)];
      };
    ink.addEventListener('pointerdown', e => {
      if (!pen || e.button || !e.isPrimary) return;
      e.preventDefault();
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.host = ink;
      ink.append(p);
      ink.setPointerCapture(e.pointerId);
      line = { p, q: [spot(e)], id: e.pointerId };
      p.setAttribute('d', path(line.q));
    });
    ink.addEventListener('pointermove', e => {
      if (e.pointerId !== line?.id) return;
      for (const c of e.getCoalescedEvents?.() ?? [e]) {
        const s = spot(c),
          o = line.q.at(-1);
        if (Math.hypot(s[0] - o[0], s[1] - o[1]) > 0.7) line.q.push(s);
      }
      line.p.setAttribute('d', path(line.q));
    });
    const end = e => {
      if (e.pointerId !== line?.id) return;
      lines.push(line.p);
      back.length = 0;
      line = null;
      marks();
    };
    ink.addEventListener('pointerup', end);
    ink.addEventListener('pointercancel', e => {
      if (e.pointerId !== line?.id) return;
      line.p.remove(); // it was a second finger, or a scroll
      line = null;
    });
  });

  /* ---------- two fingers, two taps, and a wheel with a key held down ---------- */
  let two = null, // a pinch
    rest = null, // the finger that stays down after it
    tap = null;
  /* fingers are counted by hand: not every phone lets their list be taken apart */
  const pair = ({ 0: a, 1: b }) => ({ d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), m: [(a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2] }),
    /* somebody has enlarged the whole page: then all the fingers belong to the browser, or nobody finds the way out again */
    lens = () => box.classList.toggle('lens', (window.visualViewport?.scale ?? 1) > 1.05),
    grip = touches => {
      if (line) {
        line.p.remove();
        line = null;
      }
      tap = rest = null;
      desk.style.overflow = 'hidden'; // a scroll that is still under way would pull against the fingers
      const r = stack.getBoundingClientRect();
      two = { ...pair(touches), z, k: 1, to: null };
      stack.style.transformOrigin = `${two.m[0] - r.left}px ${two.m[1] - r.top}px`;
    },
    loose = () => {
      const { m: at, to, k } = two,
        next = two.z * k,
        seen = stack.getBoundingClientRect(),
        [auto, page] = [goal('auto'), goal('page')];
      two = null;
      stack.style.transform = stack.style.transformOrigin = desk.style.overflow = '';
      if (!to) return;
      /* it stays where it was let go, between the whole page and any size. From smaller it springs back */
      if (next > auto * 1.02 || (page < auto * 0.9 && next > page * 1.02)) return pick(next, { at, to });
      hold(page < auto * 0.9 ? 'page' : 'auto');
      size(goal(fit), { at, to, seen, soft: true });
    };
  window.visualViewport?.addEventListener('resize', lens);
  desk.addEventListener(
    'touchstart',
    e => {
      const t = e.touches[0];
      if (box.classList.contains('lens')) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        grip(e.touches);
      } else if (e.touches.length === 1 && !(tap?.up && performance.now() - tap.t < 420)) tap = { x: t.clientX, y: t.clientY, t: performance.now() };
    },
    { passive: false },
  );
  desk.addEventListener(
    'touchmove',
    e => {
      const t = e.touches[0];
      if (tap && Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 10) tap = null;
      if (rest && e.touches.length === 1) {
        e.preventDefault();
        desk.scrollBy(rest.x - t.clientX, rest.y - t.clientY);
        rest = { x: t.clientX, y: t.clientY };
      }
      if (!two || e.touches.length < 2) return;
      e.preventDefault();
      const q = pair(e.touches);
      two.k = clamp((two.z * q.d) / two.d, Math.min(0.2, goal('page') * 0.8), 5.4) / two.z;
      two.to = q.m;
      stack.style.transform = `translate(${q.m[0] - two.m[0]}px,${q.m[1] - two.m[1]}px) scale(${two.k})`;
    },
    { passive: false },
  );
  const lift = e => {
    const t = e.touches[0];
    if (two) {
      loose();
      if (e.touches.length > 1)
        grip(e.touches); // there was a third finger
      else if (t) rest = { x: t.clientX, y: t.clientY };
      return;
    }
    if (rest) {
      if (!t) rest = null;
      return;
    }
    if (e.type !== 'touchend' || pen || !tap) return;
    const c = e.changedTouches[0],
      at = [c.clientX, c.clientY];
    if (tap.up && performance.now() - tap.t < 520 && Math.hypot(at[0] - tap.x, at[1] - tap.y) < 34) {
      e.preventDefault();
      tap = null;
      const least = goal('auto');
      if (z <= least * 1.15) return pick(Math.max(1, least * 1.9), { at, soft: true });
      hold('auto');
      size(least, { at, soft: true });
    } else tap = { ...tap, up: true };
  };
  desk.addEventListener('touchend', lift, { passive: false });
  desk.addEventListener('touchcancel', lift, { passive: false });
  desk.addEventListener('gesturestart', e => box.classList.contains('lens') || e.preventDefault()); // Safari would enlarge the whole page
  desk.addEventListener(
    'wheel',
    e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      pick(z * Math.exp(-clamp(e.deltaY, -60, 60) * 0.0095), { at: [e.clientX, e.clientY] });
    },
    { passive: false },
  );

  /* ---------- the keys ---------- */
  const head = () => fit === 'page' && { at: [desk.getBoundingClientRect().left + desk.clientWidth / 2, stack.getBoundingClientRect().top] },
    DO = {
    in: () => step(1),
    out: () => step(-1),
    full: () => pick(1, { soft: true, ...head() }),
    page: () => {
      hold('page');
      size(goal('page'), { soft: true });
    },
    width: () => {
      const how = { soft: true, ...head() };
      hold('width');
      size(goal('width'), how);
    },
    turn,
    pen: () => draw(!pen),
    undo,
    redo,
    print: () => window.print(),
    close: () => shut(),
  };
  let beside = false,
    since = 0;
  /* whoever clicks twice on the way in would else hit what comes to lie under the hand */
  box.addEventListener(
    'click',
    e => {
      if (performance.now() - since > 420 || !e.detail) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  box.addEventListener('pointerdown', e => {
    beside = e.target === box;
    box.classList.remove('keys');
    if (!e.target.closest('.words span')) getSelection().removeAllRanges();
  });
  box.addEventListener('click', e => {
    spot = e.detail ? [e.clientX, e.clientY] : null;
    const b = e.target.closest('[data-do]');
    if (b) {
      click?.();
      DO[b.dataset.do]();
      if (e.detail && box.open) desk.focus({ preventScroll: true }); // so that the arrows go on scrolling
    } else if (beside && e.target === box) shut();
  });
  box.addEventListener('copy', e => {
    e.clipboardData.setData('text/plain', getSelection().toString());
    e.preventDefault();
  });
  box.addEventListener('keydown', e => {
    e.stopPropagation(); // the machines behind it do not listen
    if (e.key === 'Tab') box.classList.add('keys'); // whoever goes by keys is shown where they are
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'z' || k === 'y') && (lines.length || back.length)) {
      k === 'y' || e.shiftKey ? redo() : undo();
      return e.preventDefault();
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const what = { '+': 'in', '=': 'in', '-': 'out', 0: 'full' }[k];
    if (what) (DO[what](), e.preventDefault());
    else if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key) && !desk.contains(e.target)) desk.focus({ preventScroll: true }); // and this very press scrolls it
  });
  for (const t of ['keyup', 'wheel', 'touchstart', 'touchmove', 'touchend', 'touchcancel']) box.addEventListener(t, e => e.stopPropagation());
  new ResizeObserver(() => {
    const old = room;
    if (!box.open || busy || two || box.classList.contains('flying') || old === measure()) return;
    const top = desk.scrollTop < 2;
    size(fit ? goal(fit) : over ? z : Math.min(want, goal('width')), { soft: stack.getAnimations().length > 0 });
    if (top) desk.scrollTop = 0; // a phone that is turned still shows the name
  }).observe(desk);

  /* the little one looks where the hand is, and without a hand at what is being read */
  const eye = $('.helper'),
    see = (x, y) => {
      const r = eye.getBoundingClientRect();
      if (!r.width) return;
      const dx = x - (r.left + r.width / 2),
        dy = y - (r.top + r.height * 0.45),
        d = Math.hypot(dx, dy) || 1,
        k = Math.min(1, d / 120);
      eye.style.setProperty('--ex', ((dx / d) * 8.4 * k).toFixed(1) + 'px');
      eye.style.setProperty('--ey', ((dy / d) * 8.4 * k).toFixed(1) + 'px');
    };
  box.addEventListener('pointermove', e => see(e.clientX, e.clientY), { passive: true });

  /* ---------- on paper: the sheets alone, with the lines of the pen ---------- */
  let out = null;
  addEventListener('beforeprint', () => {
    if (!box.open || out) return;
    out = document.createElement('div');
    out.id = 'cv-print';
    for (const l of leaves) {
      const s = document.createElement('div');
      s.append(l.querySelector('.words').cloneNode(true), l.firstChild.cloneNode(true), l.querySelector('.ink').cloneNode(true));
      s.innerHTML = s.innerHTML.replace(/( id="|href="#|url\((?:&quot;)?#)/g, '$1print-'); // names of its own, those in the window do not count
      out.append(s);
    }
    const page = document.createElement('style');
    page.textContent = `@page{size:${cv.pages[0].w}pt ${cv.pages[0].h}pt;margin:0}`;
    out.append(page);
    document.body.append(out);
    document.documentElement.classList.add('cv-print');
  });
  addEventListener('afterprint', () => {
    out?.remove();
    out = null;
    document.documentElement.classList.remove('cv-print');
  });

  /* ---------- coming and going: the sheet flies out of what was pressed, and back into it ---------- */
  const fly = (away, ms) => {
    const { transform, opacity } = getComputedStyle(stack), // it may still be on its way in
      seen = { transform, opacity };
    for (const m of stack.getAnimations()) m.cancel();
    const r = from?.isConnected && from.getBoundingClientRect(),
      s = stack.getBoundingClientRect(),
      there = r?.width
        ? `translate(${r.left - s.left}px,${r.top - s.top}px) scale(${r.width / s.width}) rotate(-7deg)`
        : 'translateY(60px) rotate(-2deg)',
      steps = [
        { transform: there, opacity: r?.width ? 0.55 : 0 },
        away ? seen : { transform: 'none', opacity: 1 },
      ];
    return stack.animate(away ? steps.reverse() : steps, {
      duration: ms,
      easing: away ? 'cubic-bezier(0.5,0,0.8,0.6)' : 'cubic-bezier(0.22,1.22,0.4,1)',
      fill: away ? 'forwards' : 'none',
    });
  };
  /* the words lie exactly on the drawn ones: every piece is pulled to the width it has on the sheet */
  let laid = false;
  const lay = () => {
    if (laid) return;
    laid = true;
    const all = $$('.words span').map(e => [e, e.getBoundingClientRect().width]);
    for (const [e, w] of all) {
      if (w) e.style.setProperty('--k', ((e.dataset.w * z * INCH) / w).toFixed(4));
      e.style.setProperty('--r', e.dataset.r);
    }
  };
  /* in the air the sheet needs no scrollbar, but its place is kept, or the sheet would step aside */
  const air = on => {
    if (on) desk.style.setProperty('--bar-w', desk.offsetWidth - desk.clientWidth + 'px');
    box.classList.toggle('flying', on);
  };
  function open(opener = null, keys = false) {
    if (box.open) return;
    from = opener;
    box.classList.toggle('keys', keys);
    busy = true;
    since = performance.now();
    box.showModal();
    lens();
    spin = 0;
    box.dataset.spin = 0;
    draw(false);
    hold('auto');
    size(goal('auto'));
    want = 1;
    over = false;
    lay();
    desk.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    look();
    see(innerWidth / 2, innerHeight / 2);
    busy = false;
    if (still()) return;
    air(true);
    const a = fly(false, 460),
      end = () => {
        if (busy) return; // it is already on its way out
        air(false);
        look();
      };
    a.onfinish = a.oncancel = end;
  }
  /* what lies under the x must not hear a second tap on it */
  let spot = null; // where the hand has shut it
  const deaf = e => {
    if (!e.detail || Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) > 40) return;
    e.preventDefault();
    e.stopPropagation();
  };
  async function shut() {
    if (!box.open || busy) return;
    busy = true;
    draw(false);
    if (!still()) {
      if (stack.getBoundingClientRect().width > desk.clientWidth) size(goal('width')); // a very large sheet would flash over the whole page
      stack.style.translate = `${-desk.scrollLeft}px ${-desk.scrollTop}px`;
      air(true);
      box.classList.add('going');
      const a = fly(true, 230);
      await Promise.race([a.finished.catch(() => {}), wait(330)]);
      box.close();
      a.cancel();
      air(false);
      box.classList.remove('going');
      stack.style.translate = '';
    } else box.close();
    busy = false;
    if (!spot) return;
    addEventListener('click', deaf, true);
    setTimeout(() => removeEventListener('click', deaf, true), 420);
  }
  box.addEventListener('cancel', e => {
    e.preventDefault(); // it is not gone at once, it flies back
    spot = null;
    shut();
  });
  box.addEventListener('close', () => gone?.());
  return { box, open, shut };
}
/* a file that could not be drawn has no pages. Then there is no window, and a click opens the file itself */
export default cv.pages.length > 0 && viewer;
