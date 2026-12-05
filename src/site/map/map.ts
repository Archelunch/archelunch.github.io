/**
 * The map in the browser.
 *  - engraves the field (field.ts) on a canvas behind the markers, at 2px per bit, with the
 *    year rings, the threads (dotted, bent by the field), the bridges (dashed, toward a work's
 *    second realm) and the leaders to titles that stand off; it re-engraves while the pointer
 *    moves, the pointer being a small test mass the contours lean toward (one rAF at a time,
 *    only while something moves; never under reduced motion or on touch)
 *  - prints each marker in 1-bit (Atkinson for a picture, the kind's hatching otherwise), one
 *    per idle slice, and dissolves it to true colour under the pointer or focus
 *  - stands every title clear of everything else (layout.ts placeTitles), on a leader if need
 *    be; on a phone only the newest two of each realm carry their titles
 *  - a hovered, focused or once-tapped work shows its caption and lights its thread and partner;
 *    a click, Enter or a second tap follows the link
 */
import { atkinson, hatch, ramp, INK_RGB, PAPER_RGB } from '../shared/plates';
import { Engraving, INK, RUB, type Mass, type Cut, type Ring } from './field';
import { placeTitles, owns, LAND_QUERY, type LBox } from './layout';

type Realm = 'art' | 'games' | 'code' | 'models' | 'writing';
type FrameId = 'land' | 'port';
interface Pt { x: number; y: number }
interface FrameData {
  W: number;
  H: number;
  R0: number;
  S: number;
  cores: Record<Realm, Pt>;
  rings: Record<Realm, number>;
  /** rings drawn double, where a run of empty years was folded out */
  folds: Record<Realm, number[]>;
  /** how far each realm's rings reach: a ring is drawn only in its realm's own ground */
  outer: Record<Realm, number>;
}
interface WorkData {
  slug: string;
  realm: Realm;
  title: string;
  kindOne: string;
  date: string;
  iso: string;
  summary: string;
  bridge?: { name: string; why: string; toward: Realm };
  threads: { slug: string; title: string; why: string }[];
  land: Pt;
  port: Pt;
  lab: Record<FrameId, [number, number, number, number]>;
}
interface Data {
  frames: Record<FrameId, FrameData>;
  mass: Record<Realm, number>;
  works: WorkData[];
  threads: { a: string; b: string }[];
}

/** the field's constants, in chart units: contour steps, softening, and the pointer's mass */
const TUNE: Record<FrameId, { levels: number; core: number; work: number; workE: number; test: number; testE: number; mark: number }> = {
  land: { levels: 9, core: 0.8, work: 0.25, workE: 31, test: 1.1, testE: 54, mark: 31 },
  port: { levels: 8, core: 0.8, work: 0.25, workE: 22, test: 0, testE: 20, mark: 22 },
};

const pack = ([r, g, b]: number[]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const INK_PX = pack(INK_RGB);
const PAPER_PX = pack(PAPER_RGB);
const RUB_PX = pack([0xbf, 0x35, 0x13]);

const idle = (cb: () => void) =>
  'requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 300 }) : setTimeout(cb, 16);

type Box = LBox;
const grow = (b: Box, p: number): Box => ({ x0: b.x0 - p, y0: b.y0 - p, x1: b.x1 + p, y1: b.y1 + p });

/* ———————————————————— medallions ———————————————————— */

const COLOUR_MS = 300;
const LEVELS = 12;

function loaded(im: HTMLImageElement): Promise<HTMLImageElement> {
  if (im.complete) return im.naturalWidth ? Promise.resolve(im) : Promise.reject();
  return new Promise((res, rej) => {
    im.addEventListener('load', () => res(im), { once: true });
    im.addEventListener('error', rej, { once: true });
  });
}

/**
 * Where a small plate is struck from its picture: of the windows with the plate's proportions,
 * the one with the most contrast and the fullest mid tone (a little in favour of the middle). A pale centre with its
 * subject at the edge then still prints as something. Returns a canvas cut to that window.
 */
function strongest(im: HTMLImageElement, aspect: number): { src: HTMLImageElement; at: string } {
  const W = im.naturalWidth, H = im.naturalHeight;
  let cw = W, ch = H;
  if (W / H > aspect) cw = H * aspect;
  else ch = W / aspect;
  const freeX = W - cw, freeY = H - ch;
  if (freeX < 4 && freeY < 4) return { src: im, at: '50% 50%' };
  const sw = 96, sh = Math.max(8, Math.round((96 * H) / W));
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(im, 0, 0, sw, sh);
  const p = g.getImageData(0, 0, sw, sh).data;
  const L = new Float32Array(sw * sh);
  for (let i = 0; i < L.length; i++) L[i] = 0.2126 * p[i * 4] + 0.7152 * p[i * 4 + 1] + 0.0722 * p[i * 4 + 2];
  const ww = Math.round((cw / W) * sw), wh = Math.round((ch / H) * sh);
  let best = 0.5, bestScore = -Infinity;
  for (let k = 0; k <= 10; k++) {
    const u = k / 10;
    const x0 = Math.round(u * (sw - ww) * (freeX > 4 ? 1 : 0)), y0 = Math.round(u * (sh - wh) * (freeY > 4 ? 1 : 0));
    let sum = 0, sq = 0, n = 0;
    for (let y = y0; y < y0 + wh; y++)
      for (let x = x0; x < x0 + ww; x++) {
        const v = L[y * sw + x];
        sum += v;
        sq += v * v;
        n++;
      }
    const mean = sum / n;
    const sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
    // contrast, a body of mid tone rather than bare paper, and a little in favour of the middle
    const score = sd - Math.abs(mean - 128) * 0.35 - Math.abs(u - 0.5) * 10;
    if (score > bestScore) { bestScore = score; best = u; }
  }
  const out = document.createElement('canvas');
  const scale = Math.min(1, 320 / Math.max(cw, ch));
  out.width = Math.round(cw * scale);
  out.height = Math.round(ch * scale);
  out.getContext('2d')!.drawImage(im, best * freeX, best * freeY, cw, ch, 0, 0, out.width, out.height);
  Object.defineProperty(out, 'naturalWidth', { value: out.width });
  Object.defineProperty(out, 'naturalHeight', { value: out.height });
  const pc = `${Math.round(best * 100)}%`;
  return { src: out as unknown as HTMLImageElement, at: freeX >= 4 ? `${pc} 50%` : `50% ${pc}` };
}

/**
 * A small plate printed in ink: a round medallion (rim, a bit of bare paper, the picture) or a
 * square. Its level runs 0 (the print) to 1 (true colour beneath); the rim never leaves.
 */
class Coin {
  bits: ImageData | null = null;
  frame: ImageData | null = null;
  zone: Uint8Array | null = null;
  lift: Uint8Array | null = null;
  w = 0;
  h = 0;
  level = 0;
  target = 0;
  drawn = -1;
  raf = 0;
  last = 0;
  readonly round: boolean;
  readonly img: HTMLImageElement | null;
  readonly canvas: HTMLCanvasElement;

  constructor(public box: HTMLElement, private reduce: MediaQueryList) {
    this.round = !!box.closest('.mk-coin');
    this.img = box.querySelector('img');
    this.canvas = box.querySelector('canvas')!;
  }

  size(): [number, number] {
    return [Math.round(this.box.clientWidth / 2), Math.round(this.box.clientHeight / 2)];
  }

  stale() {
    const [bw, bh] = this.size();
    return !this.bits || bw !== this.w || bh !== this.h;
  }

  async print() {
    const [bw, bh] = this.size();
    if (bw < 6 || bh < 6) return;
    const b = this.box.dataset;
    let id: ImageData;
    try {
      const fit = (b.fit as 'cover' | 'contain') ?? 'cover';
      if (this.img) {
        const im = await loaded(this.img);
        if (fit === 'cover') {
          const { src, at } = strongest(im, bw / bh);
          // the colour beneath shows through the same window the print was struck from
          im.style.objectPosition = at;
          id = atkinson(src, bw, bh, fit);
        } else id = atkinson(im, bw, bh, fit);
      } else id = hatch(b.kind!, b.slug!, bw, bh);
    } catch {
      id = hatch(b.kind!, b.slug!, bw, bh);
    }
    const zone = new Uint8Array(bw * bh).fill(3);
    if (this.round) {
      // a coin: a rim one bit wide, one bit of bare paper, the picture inside; nothing beyond
      const px = new Uint32Array(id.data.buffer);
      const cx = (bw - 1) / 2, cy = (bh - 1) / 2, R = Math.min(bw, bh) / 2;
      for (let y = 0; y < bh; y++)
        for (let x = 0; x < bw; x++) {
          const i = y * bw + x;
          const d = Math.hypot(x - cx, y - cy);
          if (d > R - 0.15) { zone[i] = 0; px[i] = 0; }
          else if (d > R - 1.15) { zone[i] = 1; px[i] = INK_PX; }
          else if (d > R - 2.15) { zone[i] = 2; px[i] = PAPER_PX; }
        }
    }
    const c = this.canvas;
    c.width = bw;
    c.height = bh;
    c.style.width = `${bw * 2}px`;
    c.style.height = `${bh * 2}px`;
    this.bits = id;
    this.frame = new ImageData(new Uint8ClampedArray(id.data), bw, bh);
    this.zone = zone;
    this.lift = null;
    this.w = bw;
    this.h = bh;
    this.drawn = -1;
    this.draw();
    this.box.classList.add('has-bits');
  }

  draw() {
    if (!this.bits) return;
    const q = Math.round(this.level * LEVELS) / LEVELS;
    if (q === this.drawn) return;
    this.drawn = q;
    const g = this.canvas.getContext('2d')!;
    if (q <= 0) return g.putImageData(this.bits, 0, 0);
    // the ink leaves the picture from the bottom up, bit by bit; the rim stays
    this.lift ??= ramp(this.w, this.h, 'up');
    const t = this.lift, z = this.zone!, src = this.bits.data, a = this.frame!.data;
    const thr = q * 66;
    for (let i = 0; i < t.length; i++) a[i * 4 + 3] = z[i] === 3 ? (t[i] < thr ? 0 : 255) : src[i * 4 + 3];
    g.putImageData(this.frame!, 0, 0);
  }

  to(target: number) {
    this.target = target;
    if (this.reduce.matches || !this.bits) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.level = target;
      this.draw();
      return;
    }
    if (this.raf) return;
    this.last = performance.now();
    const tick = (now: number) => {
      const d = (now - this.last) / COLOUR_MS;
      this.last = now;
      this.level = this.target > this.level ? Math.min(this.target, this.level + d) : Math.max(this.target, this.level - d);
      this.draw();
      this.raf = this.level === this.target ? 0 : requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}

/* ———————————————————— the map ———————————————————— */

export function mountMap() {
  const root = document.querySelector<HTMLElement>('[data-map]');
  const dataEl = document.getElementById('map-data');
  if (!root || !dataEl) return;
  const data: Data = JSON.parse(dataEl.textContent || '{}');
  const plot = root.querySelector<HTMLElement>('[data-plot]')!;
  const frameEl = root.querySelector<HTMLElement>('[data-frame]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-field]')!;
  const cap = root.querySelector<HTMLElement>('[data-cap]')!;
  const legend = root.querySelector<HTMLElement>('.legend');
  const ctx = canvas.getContext('2d')!;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia(LAND_QUERY);
  const html = document.documentElement;

  const marks = new Map<string, HTMLAnchorElement>();
  root.querySelectorAll<HTMLAnchorElement>('.mk').forEach((a) => marks.set(a.dataset.slug!, a));
  const workOf = new Map(data.works.map((w) => [w.slug, w]));
  const partnersOf = (slug: string) => workOf.get(slug)?.threads.map((t) => t.slug) ?? [];
  const faceOf = (a: HTMLElement) => a.querySelector<HTMLElement>('.mk-face')!;
  const labelOf = (a: HTMLElement) => a.querySelector<HTMLElement>('.mk-label')!;

  /* the masthead's height, so the map fills what is left of the first screen */
  const mast = document.querySelector<HTMLElement>('.mast');
  if (mast) {
    const setMast = () => html.style.setProperty('--mast-h', `${mast.offsetHeight}px`);
    setMast();
    new ResizeObserver(setMast).observe(mast);
  }

  /* ——— geometry ——— */
  let id: FrameId = 'land';
  let f: FrameData = data.frames.land;
  let s = 1; // css px per chart unit
  let fx = 0, fy = 0; // the frame's corner in the plot, css px
  let pw = 0, ph = 0;
  let masses: Mass[] = [];
  const eng = new Engraving(INK_PX, RUB_PX);

  const plotBox = () => plot.getBoundingClientRect();
  const rel = (r: DOMRect, pr: DOMRect): Box => ({ x0: r.left - pr.left, y0: r.top - pr.top, x1: r.right - pr.left, y1: r.bottom - pr.top });
  const boxOf = (el: Element, pr = plotBox()) => rel(el.getBoundingClientRect(), pr);

  function measure() {
    id = wide.matches ? 'land' : 'port';
    f = data.frames[id];
    const pr = plotBox();
    const fr = frameEl.getBoundingClientRect();
    pw = pr.width;
    ph = pr.height;
    s = fr.width / f.W;
    fx = fr.left - pr.left;
    fy = fr.top - pr.top;
    const T = TUNE[id];
    masses = [
      ...(Object.keys(f.cores) as Realm[]).map((r) => ({ x: f.cores[r].x, y: f.cores[r].y, m: data.mass[r], e: f.R0 * T.core })),
      ...data.works.map((w) => ({ x: w[id].x, y: w[id].y, m: T.work, e: T.workE })),
    ];
    const rings: Ring[] = (Object.keys(f.cores) as Realm[]).flatMap((r) =>
      Array.from({ length: f.rings[r] }, (_, i) => {
        const keep = (x: number, y: number) => owns(f.cores, f.outer, r, { x, y });
        const ring = { x: f.cores[r].x, y: f.cores[r].y, r: f.R0 + f.S * (i + 1), keep };
        // a fold: a second ring three bits outside the first
        return f.folds?.[r]?.includes(i + 1) ? [ring, { ...ring, r: ring.r + 6 / s }] : [ring];
      }).flat(),
    );
    const bw = Math.ceil(pw / 2), bh = Math.ceil(ph / 2);
    canvas.width = bw;
    canvas.height = bh;
    canvas.style.width = `${bw * 2}px`;
    canvas.style.height = `${bh * 2}px`;
    eng.levels = T.levels;
    eng.resize({ bw, bh, ox: fx / 2, oy: fy / 2, k: s / 2 }, masses, rings, Object.values(f.cores));
  }

  /* ——— threads bent by the field, bridges straight to their second realm, leaders ——— */
  let leaders: [number, number, number, number][] = [];
  const sampled = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
    const pts = new Float32Array((n + 1) * 2);
    for (let i = 0; i <= n; i++) {
      pts[i * 2] = (x0 + ((x1 - x0) * i) / n) / 2;
      pts[i * 2 + 1] = (y0 + ((y1 - y0) * i) / n) / 2;
    }
    return pts;
  };

  function lines(test: Mass | null): Cut[] {
    const all = test && test.m > 0 ? [...masses, test] : masses;
    const out: Cut[] = data.threads.map((t) => {
      const A = workOf.get(t.a)![id], B = workOf.get(t.b)![id];
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      // the pull at the middle of the thread: it bows toward the masses, as light would
      let gx = 0, gy = 0;
      for (const m of all) {
        const dx = m.x - mx, dy = m.y - my;
        const d2 = dx * dx + dy * dy + m.e * m.e;
        const inv = m.m / (d2 * Math.sqrt(d2));
        gx += dx * inv;
        gy += dy * inv;
      }
      const L = Math.hypot(B.x - A.x, B.y - A.y);
      const g = Math.hypot(gx, gy) || 1;
      const rho = TUNE[id].mark;
      let bow = Math.min(0.28 * L, g * (id === 'land' ? 4e5 : 3e4));
      if (L < rho * 4) bow = Math.max(bow, rho * 2.4);
      const cx = mx + (gx / g) * bow * 2, cy = my + (gy / g) * bow * 2;
      const n = Math.max(8, Math.ceil(L * s * 0.75));
      const pts = new Float32Array((n + 1) * 2);
      for (let i = 0; i <= n; i++) {
        const u = i / n, v = 1 - u;
        const x = v * v * A.x + 2 * v * u * cx + u * u * B.x;
        const y = v * v * A.y + 2 * v * u * cy + u * u * B.y;
        pts[i * 2] = (fx + x * s) / 2;
        pts[i * 2 + 1] = (fy + y * s) / 2;
      }
      const lit = hot !== null && (t.a === hot || t.b === hot);
      return { pts, tone: lit ? RUB : INK, style: 'thread' as const };
    });
    // a bridge: dashed from the work toward its second realm's core, stopping at its first ring
    for (const w of data.works) {
      if (!w.bridge) continue;
      const A = w[id], C = f.cores[w.bridge.toward];
      const L = Math.hypot(C.x - A.x, C.y - A.y);
      const stop = (L - f.R0) / L;
      const lit = hot === w.slug;
      out.push({ pts: sampled(fx + A.x * s, fy + A.y * s, fx + (A.x + (C.x - A.x) * stop) * s, fy + (A.y + (C.y - A.y) * stop) * s), tone: lit ? RUB : INK, style: 'bridge' });
    }
    for (const [x0, y0, x1, y1] of leaders) out.push({ pts: sampled(x0, y0, x1, y1), tone: INK, style: 'leader' });
    return out;
  }

  /* ——— titles, every one placed clear of the rest ——— */
  function signBoxes(pr: DOMRect): Box[] {
    const out: Box[] = [];
    root.querySelectorAll<HTMLElement>('.sign-name, .sign-n, .door').forEach((el) => out.push(grow(boxOf(el, pr), 4)));
    return out;
  }
  const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  /* a year label that would sit on a marker or a sign stands down; the ring still reads by its neighbours */
  function clearYears(pr: DOMRect) {
    const years = [...root.querySelectorAll<HTMLElement>('.year-l')];
    years.forEach((el) => el.classList.remove('is-clash'));
    const blocks = [...signBoxes(pr), ...[...marks.values()].map((a) => grow(boxOf(faceOf(a), pr), 3))];
    years.forEach((el) => {
      if (!el.offsetWidth) return;
      const b = grow(boxOf(el, pr), 2);
      if (blocks.some((o) => overlaps(b, o))) el.classList.add('is-clash');
    });
  }
  function fixedBoxes(pr: DOMRect): Box[] {
    const out = signBoxes(pr);
    // markers whose titles are not shown still stand in the way
    marks.forEach((a) => { if (id === 'port' && !a.classList.contains('on-port')) out.push(grow(boxOf(faceOf(a), pr), 3)); });
    if (legend) out.push(grow(boxOf(legend, pr), 8));
    return out;
  }

  function placeLabels() {
    const pr = plotBox();
    leaders = [];
    const shown = [...marks.values()].filter((a) => id === 'land' || a.classList.contains('on-port'));
    marks.forEach((a) => {
      a.classList.remove('lb-on', 'lb-l', 'lb-c');
      const l = labelOf(a);
      l.style.left = l.style.top = l.style.width = '';
    });
    const range = document.createRange();
    const items = shown.map((a) => {
      const w = workOf.get(a.dataset.slug!)!;
      const l = labelOf(a);
      a.classList.add('lb-measure');
      // the box hugs its lines (a wrapped title's box is otherwise as wide as its max-width)
      range.selectNodeContents(l);
      l.style.width = `${Math.ceil(range.getBoundingClientRect().width) + 1}px`;
      const size = { w: l.offsetWidth, h: l.offsetHeight };
      a.classList.remove('lb-measure');
      const c = f.cores[w.realm];
      // the build's spot, held at the edge it was set from (beside the marker) with the measured size
      const [x0, y0, x1, y1] = w.lab[id].map((v, k) => (k % 2 ? fy : fx) + v * s);
      const face = boxOf(faceOf(a), pr);
      const px0 = x1 <= face.x0 + 1 ? x1 - size.w : x0 < face.x1 - 1 ? (x0 + x1 - size.w) / 2 : x0;
      const py0 = y1 <= face.y0 + 1 ? y1 - size.h : y0 >= face.y1 - 1 ? y0 : (y0 + y1 - size.h) / 2;
      const pref = x1 > x0 ? { x0: px0, y0: py0, x1: px0 + size.w, y1: py0 + size.h } : undefined;
      return { slug: w.slug, face, core: { x: fx + c.x * s, y: fy + c.y * s }, pref, ...size };
    });
    clearYears(pr);
    const out = placeTitles(items, fixedBoxes(pr), { x0: 4, y0: 4, x1: pw - 4, y1: ph - 4 }, id === 'land' ? 8 : 5);
    for (const o of out) {
      const a = marks.get(o.slug)!;
      // on a phone the second-newest title gives way rather than sit on something
      if (id === 'port' && o.cost > 400 && a.classList.contains('is-second')) continue;
      const fb = boxOf(faceOf(a), pr);
      const l = labelOf(a);
      l.style.left = `${Math.round(o.box.x0 - fb.x0)}px`;
      l.style.top = `${Math.round(o.box.y0 - fb.y0)}px`;
      a.classList.add('lb-on');
      // ragged edge away from the marker: right-aligned to its left, centred above or below
      if (o.box.x1 <= fb.x0 + 1) a.classList.add('lb-l');
      else if (o.box.x0 < fb.x1 - 1) a.classList.add('lb-c');
      if (o.leader) leaders.push(o.leader);
    }
    // a year label gives way to a title
    const titles = [...marks.values()].filter((a) => a.classList.contains('lb-on')).map((a) => grow(boxOf(labelOf(a), pr), 2));
    root.querySelectorAll<HTMLElement>('.year-l').forEach((el) => {
      if (el.offsetWidth && titles.some((t) => overlaps(boxOf(el, pr), t))) el.classList.add('is-clash');
    });
  }

  /* ——— the knockout: bare copper under the lettering, the doors and the markers ——— */
  function knockouts() {
    eng.clearMask();
    const pr = plotBox();
    const knock = (b: Box, pad: number) => eng.knockRect(b.x0 / 2 - pad, b.y0 / 2 - pad, b.x1 / 2 + pad, b.y1 / 2 + pad);
    marks.forEach((a) => {
      const b = boxOf(faceOf(a), pr);
      if (a.classList.contains('mk-art')) eng.knockDisc((b.x0 + b.x1) / 4, (b.y0 + b.y1) / 4, (b.x1 - b.x0) / 4 + 2);
      else knock(b, 2);
      if (a.matches('.lb-on, .is-hot, .is-partner')) knock(boxOf(labelOf(a), pr), 2);
    });
    root.querySelectorAll<HTMLElement>('.sign-name').forEach((el) => {
      // the capitals' own height, not the line box
      const b = boxOf(el, pr);
      const trim = (b.y1 - b.y0) * 0.1;
      knock({ ...b, y0: b.y0 + trim, y1: b.y1 - trim }, 4);
    });
    root.querySelectorAll<HTMLElement>('.sign-n, .door').forEach((el) => knock(boxOf(el, pr), 3));
    root.querySelectorAll<HTMLElement>('.year-l').forEach((el) => el.offsetWidth && knock(boxOf(el, pr), 2));
    if (legend) knock(boxOf(legend, pr), 6);
  }

  /* ——— cutting the plate ——— */
  const test: Mass = { x: 0, y: 0, m: 0, e: 40 };
  const aim = { x: 0, y: 0, m: 0 };
  const perf = { frames: 0, worst: 0, total: 0, last: 0 };
  (window as unknown as { __mapPerf: typeof perf }).__mapPerf = perf;

  function cut() {
    const t0 = performance.now();
    const img = eng.cut(test.m > 1e-4 ? test : null, lines(test));
    ctx.putImageData(img, 0, 0);
    const dt = performance.now() - t0;
    perf.frames++;
    perf.total += dt;
    perf.last = dt;
    if (dt > perf.worst) perf.worst = dt;
  }

  let loop = 0;
  function step() {
    loop = 0;
    // the test mass follows the pointer softly, and fades in and out
    test.x += (aim.x - test.x) * 0.22;
    test.y += (aim.y - test.y) * 0.22;
    test.m += (aim.m - test.m) * 0.12;
    if (Math.abs(aim.m - test.m) < 0.004) test.m = aim.m;
    cut();
    if (Math.hypot(aim.x - test.x, aim.y - test.y) > 0.25 || test.m !== aim.m) loop = requestAnimationFrame(step);
  }
  const kick = () => { if (!loop) loop = requestAnimationFrame(step); };

  plot.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || reduce.matches || TUNE[id].test === 0) return;
    const pr = plotBox();
    aim.x = (e.clientX - pr.left - fx) / s;
    aim.y = (e.clientY - pr.top - fy) / s;
    aim.m = TUNE[id].test;
    test.e = TUNE[id].testE;
    if (test.m === 0) { test.x = aim.x; test.y = aim.y; }
    kick();
  });
  plot.addEventListener('pointerleave', () => {
    if (aim.m === 0) return;
    aim.m = 0;
    kick();
  });

  /* ——— markers, printed in 1-bit ——— */
  const coins = new Map<HTMLElement, Coin>();
  const coinOfSlug = new Map<string, Coin>();
  const queue: Coin[] = [];
  let pumping = false;
  const enqueue = (c: Coin) => {
    if (!queue.includes(c)) queue.push(c);
    if (pumping) return;
    pumping = true;
    idle(pump);
  };
  async function pump() {
    const c = queue.shift();
    if (!c) { pumping = false; return; }
    if (c.stale()) {
      await c.print();
      c.to(c.target);
    }
    idle(pump);
  }
  root.querySelectorAll<HTMLElement>('[data-dither]').forEach((box) => {
    const c = new Coin(box, reduce);
    coins.set(box, c);
    coinOfSlug.set(box.closest<HTMLElement>('.mk')!.dataset.slug!, c);
  });

  /* ——— the hot work: hovered, focused, or tapped once ——— */
  let hot: string | null = null;
  let hover: string | null = null;
  let focus: string | null = null;
  let armed: string | null = null;
  let lastType = 'mouse';

  const capKind = cap.querySelector<HTMLElement>('[data-cap-kind]')!;
  const capDate = cap.querySelector<HTMLTimeElement>('[data-cap-date]')!;
  const capTitle = cap.querySelector<HTMLElement>('[data-cap-title]')!;
  const capSum = cap.querySelector<HTMLElement>('[data-cap-sum]')!;
  const capNotes = cap.querySelector<HTMLElement>('[data-cap-notes]')!;

  function note(head: string, body: string, thread: boolean) {
    const p = document.createElement('p');
    p.className = thread ? 'cap-note is-thread' : 'cap-note';
    const h = document.createElement('span');
    h.className = 'cap-note-h';
    h.textContent = head;
    const b = document.createElement('span');
    b.textContent = body;
    p.append(h, b);
    return p;
  }

  function showCaption(slug: string) {
    const w = workOf.get(slug)!;
    capKind.textContent = w.kindOne;
    capDate.textContent = w.date;
    capDate.dateTime = w.iso;
    capTitle.textContent = w.title;
    capSum.textContent = w.summary;
    capNotes.replaceChildren(
      ...w.threads.map((t) => note(`Thread to ${t.title}`, t.why, true)),
      ...(w.bridge ? [note(`Also in ${w.bridge.name}`, w.bridge.why, false)] : []),
    );
    cap.hidden = false;
    cap.classList.toggle('is-docked', id === 'port');
    const pr = plotBox();
    const a = marks.get(slug)!;
    const fb = boxOf(faceOf(a), pr);
    const lb = boxOf(labelOf(a), pr);
    const cw = cap.offsetWidth, ch = cap.offsetHeight;
    if (id === 'port') {
      // docked across the plot, on the side away from the work
      const top = (fb.y0 + fb.y1) / 2 > ph / 2;
      cap.style.left = '';
      cap.style.top = top ? '8px' : `${ph - ch - 8}px`;
      return;
    }
    const M = 14;
    const both: Box = { x0: Math.min(fb.x0, lb.x0), y0: Math.min(fb.y0, lb.y0), x1: Math.max(fb.x1, lb.x1), y1: Math.max(fb.y1, lb.y1) };
    const clampY = (y: number) => Math.max(12, Math.min(ph - ch - 12, y));
    const clampX = (x: number) => Math.max(12, Math.min(pw - cw - 12, x));
    let group: Box = { ...both };
    for (const other of partnersOf(slug)) {
      const m = marks.get(other);
      if (!m) continue;
      for (const el of [faceOf(m), labelOf(m)]) {
        const r = boxOf(el, pr);
        if (r.x1 - r.x0 < 1) continue;
        group = { x0: Math.min(group.x0, r.x0), y0: Math.min(group.y0, r.y0), x1: Math.max(group.x1, r.x1), y1: Math.max(group.y1, r.y1) };
      }
    }
    const around = (g: Box) => {
      const gy = (g.y0 + g.y1) / 2, gx = (g.x0 + g.x1) / 2;
      return [
        { x: g.x1 + M, y: clampY(gy - ch / 2) },
        { x: g.x0 - M - cw, y: clampY(gy - ch / 2) },
        { x: clampX(gx - cw / 2), y: g.y1 + M },
        { x: clampX(gx - cw / 2), y: g.y0 - M - ch },
        { x: g.x1 + M, y: clampY(g.y1 - ch * 0.15) },
        { x: g.x0 - M - cw, y: clampY(g.y1 - ch * 0.15) },
        { x: g.x1 + M, y: clampY(g.y0 - ch * 0.85) },
        { x: g.x0 - M - cw, y: clampY(g.y0 - ch * 0.85) },
      ];
    };
    const cands = [...around(group), ...around(both)];
    const partners = new Set(partnersOf(slug));
    const area = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    const doors = signBoxes(pr);
    let best = cands[0], bestCost = Infinity;
    for (const c of cands) {
      const b: Box = { x0: c.x, y0: c.y, x1: c.x + cw, y1: c.y + ch };
      if (b.x0 < 8 || b.y0 < 8 || b.x1 > pw - 8 || b.y1 > ph - 8) continue;
      let cost = area(b, grow(both, 6)) * 50 + area(b, group) * 4;
      marks.forEach((m, other) => {
        if (other === slug) return;
        cost += area(b, grow(boxOf(faceOf(m), pr), 6)) * (partners.has(other) ? 40 : 10);
        if (m.classList.contains('lb-on')) cost += area(b, boxOf(labelOf(m), pr)) * 6;
      });
      for (const d of doors) cost += area(b, d) * 6;
      if (legend) cost += area(b, grow(boxOf(legend, pr), 8)) * 30;
      if (cost < bestCost) { bestCost = cost; best = c; }
    }
    cap.style.left = `${Math.round(best.x)}px`;
    cap.style.top = `${Math.round(best.y)}px`;
  }

  function setHot(next: string | null) {
    if (next === hot) return;
    if (hot) {
      marks.get(hot)?.classList.remove('is-hot');
      partnersOf(hot).forEach((p) => marks.get(p)?.classList.remove('is-partner'));
      const c = coinOfSlug.get(hot);
      if (c) { c.target = 0; c.to(0); }
    }
    hot = next;
    if (hot) {
      marks.get(hot)!.classList.add('is-hot');
      partnersOf(hot).forEach((p) => marks.get(p)?.classList.add('is-partner'));
      const c = coinOfSlug.get(hot);
      if (c) { c.target = 1; c.to(1); }
      showCaption(hot);
    } else {
      cap.hidden = true;
    }
    knockouts();
    cut();
  }
  const sync = () => setHot(hover ?? armed ?? focus);

  plot.addEventListener('pointerdown', (e) => { lastType = e.pointerType; }, true);
  marks.forEach((a, slug) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hover = slug; sync(); } });
    a.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && hover === slug) { hover = null; sync(); } });
    a.addEventListener('focus', () => { focus = slug; sync(); });
    a.addEventListener('blur', () => { if (focus === slug) { focus = null; sync(); } });
    a.addEventListener('click', (e) => {
      // on touch the first tap reads the caption; the second follows the link
      if (lastType === 'touch' && armed !== slug) {
        e.preventDefault();
        armed = slug;
        sync();
      }
    });
  });
  plot.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.mk, a')) return;
    armed = null;
    sync();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && hot) { armed = null; hover = null; (document.activeElement as HTMLElement)?.blur?.(); sync(); }
  });

  /* ——— everything that depends on the size ——— */
  function layout() {
    measure();
    placeLabels();
    knockouts();
    if (hot) showCaption(hot);
    cut();
    coins.forEach((c) => { if (c.stale()) enqueue(c); });
  }

  let resizeTimer = 0;
  let lastW = 0, lastH = 0;
  new ResizeObserver(() => {
    const r = plot.getBoundingClientRect();
    if (Math.abs(r.width - lastW) < 1 && Math.abs(r.height - lastH) < 1) return;
    lastW = r.width;
    lastH = r.height;
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(layout, lastW ? 90 : 0);
  }).observe(plot);
  document.fonts?.ready.then(() => layout());
  root.classList.add('is-live');
}
