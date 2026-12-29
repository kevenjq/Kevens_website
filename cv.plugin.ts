/* The CV lives in one place only: public/cv.pdf. The build reads that file and gives the viewer (src/cv.js) every page as a drawing,
   with its words and its links to lay on top. A new CV is a new file there, and nothing else has to change. */
import { existsSync, readFileSync } from 'node:fs'
import type { Page } from 'mupdf'
import type { Plugin } from 'vite'

type Run = (string | number)[]
type Line = [x: number, y: number, w: number, size: number, kind: 0 | 1 | 2 | 3, text: string, point: 0 | 1]

const FILE = 'public/cv.pdf',
  UNIT = 2000, // a letter is drawn on a grid of so many steps: fine enough for 500 %
  round = (n: number, k = 100) => Math.round(n * k) / k

/* the outline of a letter: where it starts, and the rest as steps from there. So it can be put anywhere by changing two numbers */
function outline(d: string): [number, number, string] {
  const q = d.match(/[MLHVCZ]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []
  let i = 0,
    op = '',
    out = '',
    x = 0,
    y = 0,
    x0 = 0,
    y0 = 0,
    start: [number, number] | null = null
  const n = () => Math.round(+q[i++] * UNIT),
    put = (c: string, ...v: number[]) => (out += c + v.map((k, j) => (j && k >= 0 ? ' ' : '') + k).join(''))
  while (i < q.length) {
    if (/[A-Z]/.test(q[i])) op = q[i++]
    if (op === 'Z') {
      out += 'z'
      ;[x, y] = [x0, y0]
    } else if (op === 'M') {
      const [a, b] = [n(), n()]
      if (start) put('m', a - x, b - y)
      else start = [a, b]
      ;[x, y, x0, y0] = [a, b, a, b]
      op = 'L' // more numbers after it are lines
    } else if (op === 'L') {
      const [a, b] = [n(), n()]
      put('l', a - x, b - y)
      ;[x, y] = [a, b]
    } else if (op === 'H') {
      const a = n()
      put('h', a - x)
      x = a
    } else if (op === 'V') {
      const b = n()
      put('v', b - y)
      y = b
    } else if (op === 'C') {
      const c = [n(), n(), n(), n(), n(), n()]
      put('c', ...c.map((v, j) => v - (j % 2 ? y : x)))
      ;[x, y] = [c[4], c[5]]
    } else throw new Error('a letter is drawn with something new: ' + op)
  }
  return [...(start ?? [0, 0]), out]
}

/* a page as mupdf draws it. Letters of one kind that follow each other on a line become one run: where the line begins and how the
   letters lie on it (level, slanted, stretched), and then for every letter how far it is from the one before. All else stays as it is */
function drawing(svg: string, page: number) {
  const names = new Map<string, number>(),
    glyphs: [number, number, string][] = [],
    body: (string | Run)[] = [],
    shapes = new Map([...svg.matchAll(/<path id="(font_[^"]+)" d="([^"]*)"\/>/g)].map(m => [m[1], m[2]]))
  let run: Run | null = null,
    key = '',
    at = 0
  for (const [tag] of svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>')).matchAll(/<[^>]+>/g)) {
    if (tag.startsWith('<path id="font_')) continue
    const look = Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])),
      { 'xlink:href': name = '', transform = '' } = look
    for (const k of ['xlink:href', 'transform', 'data-text']) delete look[k]
    if (!tag.startsWith('<use') || !name.startsWith('#font_')) {
      body.push(tag.replace(/(\sid="|url\(#|href="#)/g, `$1cv${page}-`)) // two pages may use the same names
      run = null
      continue
    }
    const shape = shapes.get(name.slice(1))
    if (!shape) continue // a space
    const [a, b, c, d, x, y] = transform.slice(7, -1).split(',').map(Number),
      /* the lines round a letter are measured on its grid as well */
      as = Object.entries(look)
        .map(([k, v]) => ` ${k}="${/^stroke-(width|dash)/.test(k) ? v.split(/[ ,]+/).map(n => +n * UNIT || n).join(' ') : v}"`)
        .join(''),
      k = [a, b, c, d, as].join(),
      far = a * a + b * b
    let to = 0
    if (run && k === key) {
      const [dx, dy] = [x - (run[4] as number), y - (run[5] as number)]
      to = Math.round(((dx * a + dy * b) / far) * UNIT)
      if (Math.abs(dx * b - dy * a) > far * 0.002) run = null // another line
    } else run = null
    if (!run) {
      body.push((run = [a, b, c, d, round(x, 1000), round(y, 1000), as]))
      key = k
      at = to = 0
    }
    if (!names.has(name)) {
      names.set(name, glyphs.length)
      glyphs.push(outline(shape))
    }
    run.push(names.get(name)!, to - at)
    at = to
  }
  return { glyphs, body }
}

/* the middle of a small shape. A round one in front of a line is the dot of a point */
function dot(tag: string): [number, number] | null {
  const d = tag.match(/^<path .*? ?d="([^"]{1,400})"/)?.[1].match(/[A-Z]|-?(?:\d+\.?\d*|\.\d+)/g),
    [a, , , b, x, y] = tag.match(/matrix\(([^)]*)\)/)?.[1].split(',').map(Number) ?? [1, 0, 0, 1, 0, 0],
    xs: number[] = [],
    ys: number[] = []
  let op = ''
  for (let i = 0; d && i < d.length; ) {
    if (/[A-Z]/.test(d[i])) {
      op = d[i++]
      continue
    }
    if (op !== 'V') xs.push(+d[i++] * a)
    if (op !== 'H') ys.push(+d[i++] * b)
  }
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    small = x1 - x0 > 0.8 && x1 - x0 < 7 && y1 - y0 > 0.8 && y1 - y0 < 7
  return small ? [(x0 + x1) / 2 + x, (y0 + y1) / 2 + y] : null
}

/* the words where they stand: to select, to search, and to be read out loud. A wide gap ends a piece, or its letters would not lie on the drawn ones */
function words(page: Page, dots: [number, number][]) {
  const blocks: Line[][] = []
  let text = '',
    size = 0,
    bold = true,
    x0 = 0,
    x1 = 0,
    y0 = 0
  const start = () => {
      text = ''
      size = 0
      bold = true
      x0 = Infinity
      x1 = -Infinity
    },
    end = () => {
      const t = text.replace(/\s+/g, ' ').trim(),
        kind = size > 20 ? 1 : bold && t === t.toUpperCase() ? 2 : bold ? 3 : 0, // the name, a heading, a title, or plain words
        point = dots.some(([x, y]) => x < x0 && x > x0 - 22 && Math.abs(y0 - size * 0.3 - y) < size * 0.35) ? 1 : 0
      if (t) blocks.at(-1)!.push([round(x0), round(y0), round(x1 - x0), round(size), kind, t, point])
      start()
    }
  page.toStructuredText('preserve-whitespace').walk({
    beginTextBlock: () => void blocks.push([]),
    beginLine: start,
    onChar: (c, origin, font, s, quad) => {
      if (!c.trim()) return void (text += c)
      const left = Math.min(quad[0], quad[4])
      if (left - x1 > 1.6 * s && text) end()
      text += c
      size = Math.max(size, s)
      bold &&= font.isBold()
      x0 = Math.min(x0, left)
      x1 = Math.max(x1, quad[2], quad[6])
      y0 = origin[1]
    },
    endLine: end,
  })
  return blocks.filter(b => b.length)
}

async function read(path: string, warn: (text: string) => void) {
  if (!existsSync(path)) throw new Error(`${FILE} is missing. The links to the CV would lead nowhere.`)
  const mupdf = await import('mupdf'),
    file = readFileSync(path),
    pages = []
  try {
    const doc = mupdf.Document.openDocument(file, 'application/pdf')
    if (doc.needsPassword()) throw new Error('it asks for a password')
    for (let i = 0; i < doc.countPages(); i++) {
      const page = doc.loadPage(i),
        box = page.getBounds(),
        out = new mupdf.Buffer(),
        writer = new mupdf.DocumentWriter(out, 'svg', 'text=path')
      page.run(writer.beginPage(box), mupdf.Matrix.identity)
      writer.endPage()
      writer.close()
      const svg = out.asString(),
        dots = [...svg.matchAll(/<path transform[^>]+>/g)].map(m => dot(m[0])).filter(d => d !== null)
      pages.push({
        w: round(box[2] - box[0]),
        h: round(box[3] - box[1]),
        ...drawing(svg, i),
        text: words(page, dots),
        links: page
          .getLinks()
          .map(l => ({ to: l.getURI(), at: l.getBounds().map(v => round(v)) }))
          .filter(l => /^(https?|mailto):/.test(l.to)),
      })
    }
  } catch (e) {
    pages.length = 0
    warn(`${FILE} cannot be drawn: ${(e as Error).message}. A click on the CV will open the file itself.`)
  }
  return { size: file.length, pages }
}

export default function cv(): Plugin {
  let path = FILE
  let once: ReturnType<typeof read> | null = null
  return {
    name: 'cv',
    configResolved(c) {
      path = c.root + '/' + FILE
    },
    resolveId: id => (/^virtual:cv(-lines)?$/.test(id) ? '\0' + id : undefined),
    async load(id) {
      if (!id.startsWith('\0virtual:cv')) return
      this.addWatchFile(path)
      const all = await (once ??= read(path, text => this.warn(text)))
      /* the machine on the contact page prints it as well, but from there nobody can read it: strokes are enough */
      if (id.endsWith('-lines')) {
        const { w, h, text } = all.pages[0] ?? { w: 595, h: 842, text: [] }
        return 'export default ' + JSON.stringify({ w, h, lines: text.flat().map(([x, y, l, s, kind]) => [x, y, l, s, kind].map(Math.round)) })
      }
      return 'export default ' + JSON.stringify(all)
    },
    handleHotUpdate({ file, server }) {
      if (file !== path) return
      once = null
      for (const id of ['\0virtual:cv', '\0virtual:cv-lines']) {
        const m = server.moduleGraph.getModuleById(id)
        if (m) server.moduleGraph.invalidateModule(m)
      }
      server.ws.send({ type: 'full-reload' })
    },
  }
}
