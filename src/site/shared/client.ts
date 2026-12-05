/**
 * Atlas client behaviour, one module for every page; each part wakes only if its markup is there.
 *  - plates: a picture is in true colour at rest, on every device. The first time one is a third
 *    in view it shows its Atkinson print for a beat, then the ink lifts from the bottom edge up,
 *    once per page load. Plates that are not pictures (formula, cartouche) are hatched prints.
 *    Bits are made as a plate nears the screen, at the size it is drawn, one per idle slice.
 *  - print view: [data-mode-set] shows every picture as its print instead, remembered as
 *    localStorage 'atlas-plates' = 'print' (colour is the default)
 *  - viewer: [data-open=i] opens #viewer on leaf i of #atlas-data; ← → and its foot turn the
 *    leaves through an ordered-dither dissolve; the hash names the open work. A listing comes
 *    from its highlighted <template data-lst-for>. A live work loads its embed only on request.
 *  - copy: [data-copy] puts its value on the clipboard and says so
 * Under reduced motion every change is instant and pictures never pass through the print.
 */
import { BIT, PAPER_PX, atkinson, hatch, ramp } from './plates';

type PlateMode = 'picture' | 'listing' | 'formula' | 'cartouche';
interface Spec {
  slug: string;
  kind: string;
  mode: PlateMode;
  fit: 'cover' | 'contain';
  img?: string;
}
interface Leaf extends Spec {
  title: string;
  kindOne: string;
  date: string;
  iso: string;
  summary: string;
  medium: string;
  srcText: string;
  href?: string;
  newest: boolean;
  alt: string;
  from?: string;
  code?: string;
  lang?: string;
  live?: { embed?: string; host: string; href?: string };
  ratio?: number;
  machine?: boolean;
}

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll(sel)] as T[];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const idle = (cb: () => void) =>
  'requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 250 }) : setTimeout(cb, 16);

/* ———————————————————— pictures ———————————————————— */

const images = new Map<string, Promise<HTMLImageElement>>();
function load(src: string): Promise<HTMLImageElement> {
  if (!images.has(src)) {
    images.set(
      src,
      new Promise((res, rej) => {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = src;
      }),
    );
  }
  return images.get(src)!;
}

/** a plate's own <img>, fetched now if the browser was still holding it back */
function loaded(im: HTMLImageElement): Promise<HTMLImageElement> {
  if (im.complete) return im.naturalWidth ? Promise.resolve(im) : Promise.reject();
  im.loading = 'eager';
  return new Promise((res, rej) => {
    im.addEventListener('load', () => res(im), { once: true });
    im.addEventListener('error', rej, { once: true });
  });
}

/* ———————————————————— a plate ———————————————————— */

const COLOUR_MS = 300;
/** the entrance: the print holds for a beat, then lifts into colour */
const BEAT_MS = 420;
const ENTER_MS = 700;
const LEVELS = 12;

/**
 * One printed plate: its bits, and how far it has dissolved into colour (0 the print, 1 the
 * picture). A dissolve already running just turns toward the new target: one in flight.
 */
class Plate {
  bits: ImageData | null = null;
  frame: ImageData | null = null;
  lift: Uint8Array | null = null;
  w = 0;
  h = 0;
  level = 0;
  target = 0;
  drawn = -1;
  raf = 0;
  last = 0;
  token = 0;
  near = false;
  /** a picture has made its entrance (or never will): colour is its rest */
  entered = false;
  /** when it first stood a third in view */
  seenAt = 0;
  ms = COLOUR_MS;
  constructor(
    public box: HTMLElement,
    public canvas: HTMLCanvasElement,
    public spec: Spec,
    public pic: HTMLImageElement | null,
  ) {}

  /** the size, in bits, the plate is drawn at now; a bit too many, so no edge is left bare */
  size() {
    return [Math.ceil(this.box.clientWidth / BIT), Math.ceil(this.box.clientHeight / BIT)];
  }

  async print() {
    const token = ++this.token;
    const [bw, bh] = this.size();
    if (bw < 8 || bh < 8) return;
    const s = this.spec;
    let id: ImageData;
    if (s.mode === 'picture' && (this.pic || s.img)) {
      try {
        const im = await (this.pic ? loaded(this.pic) : load(s.img!));
        if (token !== this.token) return;
        // printed from the same part of the picture the page shows (object-position)
        const at = (this.pic ? getComputedStyle(this.pic).objectPosition : '50% 50%')
          .split(' ')
          .map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5)) as [number, number];
        id = atkinson(im, bw, bh, s.fit, at);
      } catch {
        id = hatch(s.kind, s.slug, bw, bh);
      }
    } else {
      id = hatch(s.kind, s.slug, bw, bh);
    }
    if (token !== this.token) return;
    const c = this.canvas;
    c.width = bw;
    c.height = bh;
    c.style.width = `${bw * BIT}px`;
    c.style.height = `${bh * BIT}px`;
    this.bits = id;
    this.frame = new ImageData(new Uint8ClampedArray(id.data), bw, bh);
    this.lift = null;
    this.w = bw;
    this.h = bh;
    this.drawn = -1;
    this.draw();
    this.box.classList.add('has-bits');
  }

  /** forget the bits, as when the viewer's plate changes leaf */
  reset(spec: Spec) {
    this.token++;
    this.spec = spec;
    this.bits = this.frame = null;
    this.drawn = -1;
    this.box.classList.remove('has-bits');
  }

  draw() {
    if (!this.bits) return;
    const q = Math.round(this.level * LEVELS) / LEVELS;
    if (q === this.drawn) return;
    this.drawn = q;
    const g = this.canvas.getContext('2d')!;
    if (q <= 0) return g.putImageData(this.bits, 0, 0);
    if (q >= 1) return g.clearRect(0, 0, this.w, this.h);
    // the ink leaves from the bottom edge up, bit by bit, and returns the same way
    this.lift ??= ramp(this.w, this.h, 'up');
    const t = this.lift;
    const a = this.frame!.data;
    const thr = q * 66;
    for (let i = 0; i < t.length; i++) a[i * 4 + 3] = t[i] < thr ? 0 : 255;
    g.putImageData(this.frame!, 0, 0);
  }

  to(target: number, instant = false, ms = COLOUR_MS) {
    this.target = target;
    this.ms = ms;
    if (instant || reduce.matches || !this.bits || !this.near) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.level = target;
      this.draw();
      return;
    }
    if (this.raf) return;
    this.last = performance.now();
    const tick = (now: number) => {
      const d = (now - this.last) / this.ms;
      this.last = now;
      this.level = this.target > this.level ? Math.min(this.target, this.level + d) : Math.max(this.target, this.level - d);
      this.draw();
      this.raf = this.level === this.target ? 0 : requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}

/* ———————————————————— the plates on the page ———————————————————— */

let printAll = root.classList.contains('in-print');
const picture = (p: Plate) => p.spec.mode === 'picture';
/** where a picture rests: the print in the print view, else colour once it has entered */
const want = (p: Plate) => (printAll ? 0 : p.entered ? 1 : 0);
/** a plate needs bits unless it is a picture that will only ever be seen in colour */
const needsBits = (p: Plate) => !picture(p) || printAll || !p.entered;

const plateOf = new Map<Element, Plate>();
const pagePlates: Plate[] = [];
let viewerPlate: Plate | null = null;

/** plates are printed one per idle slice, nearest first; a plate in view jumps the queue */
let queue = new Set<Plate>();
let pumping = false;
function enqueue(p: Plate, first = false) {
  if (first) queue = new Set([p, ...queue]);
  else queue.add(p);
  if (pumping) return;
  pumping = true;
  idle(pump);
}
async function pump() {
  const p = queue.values().next().value as Plate | undefined;
  if (!p) {
    pumping = false;
    return;
  }
  queue.delete(p);
  const [bw, bh] = p.size();
  if (needsBits(p) && (!p.bits || bw !== p.w || bh !== p.h)) {
    await p.print(); // already printed at this size: skip
    if (picture(p) && p !== viewerPlate) printed(p);
  }
  idle(pump);
}

/* ——— the entrance ——— */

/** how long a picture in view may wait for its print before it simply shows in colour */
const WAIT_MS = 1200;
/** the page's own pictures stay hidden this long without script help (plate.css), so up to then a late print may still enter */
const LOAD_WINDOW_MS = 3200;

function settle(p: Plate) {
  p.entered = true;
  p.box.classList.add('is-entered');
  p.to(want(p), true);
}

async function enter(p: Plate) {
  if (p.entered) return;
  p.entered = true;
  p.box.classList.add('is-entered'); // the picture is under the print now, ready to show through
  if (printAll) return;
  await wait(BEAT_MS);
  p.to(want(p), false, ENTER_MS);
}

/** a picture's print is ready: it enters now if it is in view, or waits for its turn */
function printed(p: Plate) {
  if (p.entered) return p.to(want(p), true);
  if (!p.seenAt) return; // still below the fold: it waits, in print, for its entrance
  const late = performance.now() > Math.max(p.seenAt + WAIT_MS, LOAD_WINDOW_MS);
  if (late) settle(p);
  else enter(p);
}

const seen = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const p = plateOf.get(e.target)!;
      seen.unobserve(e.target); // once per page load
      if (p.entered) return;
      p.seenAt = performance.now();
      if (p.bits) return enter(p);
      enqueue(p, true);
      setTimeout(() => !p.entered && settle(p), Math.max(WAIT_MS, LOAD_WINDOW_MS - p.seenAt));
    }),
  { threshold: 0.35 },
);

const near = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      const p = plateOf.get(e.target)!;
      p.near = e.isIntersecting;
      if (!p.near || !needsBits(p)) return;
      const [bw, bh] = p.size();
      if (!p.bits || bw !== p.w || bh !== p.h) enqueue(p);
    }),
  { rootMargin: '700px 0px' },
);

/** a plate drawn at a new size is printed again at that size */
const resized = new Set<Plate>();
let resizeTimer = 0;
const sizes = new ResizeObserver((entries) => {
  for (const e of entries) {
    const p = plateOf.get(e.target);
    if (p?.bits) resized.add(p);
  }
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    resized.forEach((p) => {
      const [bw, bh] = p.size();
      if ((p.near || p === viewerPlate) && needsBits(p) && (bw !== p.w || bh !== p.h)) enqueue(p);
    });
    resized.clear();
  }, 160);
});

$$<HTMLElement>('[data-plate]').forEach((box, k) => {
  const canvas = $<HTMLCanvasElement>('canvas', box);
  if (!canvas) return; // a listing is set in type: nothing to print
  const spec: Spec = {
    slug: box.dataset.slug!,
    kind: box.dataset.kind!,
    mode: box.dataset.pmode as PlateMode,
    fit: (box.dataset.fit as Spec['fit']) ?? 'cover',
  };
  const p = new Plate(box, canvas, spec, $<HTMLImageElement>('img.pic', box));
  plateOf.set(box, p);
  pagePlates.push(p);
  near.observe(box);
  sizes.observe(box);
  if (picture(p)) {
    // under reduced motion a picture is simply there, in colour
    if (reduce.matches) settle(p);
    else seen.observe(box);
  }
  // the first plate on the page prints at once, before anything waits for idle time
  if (k === 0) {
    p.near = true;
    if (needsBits(p)) enqueue(p);
  }
});

/* ———————————————————— the print view, every picture at once ———————————————————— */

const modeBtns = $$<HTMLButtonElement>('[data-mode-set]');
function setPrintAll(on: boolean, persist = true) {
  printAll = on;
  root.classList.toggle('in-print', on);
  modeBtns.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.modeSet === 'print') === on)));
  if (persist) {
    try {
      localStorage.setItem('atlas-plates', on ? 'print' : 'colour');
    } catch {
      /* private mode: the choice lasts for this visit */
    }
  }
  pagePlates.forEach((p) => {
    if (!picture(p)) return;
    if (!p.bits && on) {
      if (p.near) enqueue(p);
      return;
    }
    p.to(want(p));
  });
}
modeBtns.forEach((b) => b.addEventListener('click', () => setPrintAll(b.dataset.modeSet === 'print')));
if (modeBtns.length) setPrintAll(printAll, false);

/* ———————————————————— copy ———————————————————— */

$$<HTMLButtonElement>('[data-copy]').forEach((b) => {
  const label = b.textContent;
  const say = b.parentElement?.querySelector<HTMLElement>('[data-copied]');
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy!);
      b.textContent = 'Copied';
      if (say) say.textContent = `Copied: ${b.dataset.copy}`;
    } catch {
      b.textContent = 'Select and copy';
    }
    setTimeout(() => {
      b.textContent = label;
      if (say) say.textContent = '';
    }, 2000);
  });
});

/* ———————————————————— the viewer ———————————————————— */

const dlg = $<HTMLDialogElement>('#viewer');
const dataEl = $('#atlas-data');
if (dlg && dataEl) initViewer(JSON.parse(dataEl.textContent || '{}').leaves as Leaf[]);

function initViewer(data: Leaf[]) {
  const indexOf = new Map(data.map((c, i) => [c.slug, i]));
  const v = <T extends HTMLElement = HTMLElement>(name: string) => $<T>(`[data-v="${name}"]`, dlg);
  const spread = v('spread');
  const verso = v('verso');
  const vBox = v('box');
  const vImg = v<HTMLImageElement>('img');
  const vBits = v<HTMLCanvasElement>('bits');
  const vListing = v('listing');
  const vCart = v('cart');
  const colourBtn = v<HTMLButtonElement>('colour');
  const liveRow = v('live');
  const runBtn = v<HTMLButtonElement>('run');
  const runAway = v<HTMLAnchorElement>('run-away');
  const runLabel = v('run-label');
  const host = v('host');
  const runOut = v<HTMLAnchorElement>('run-out');
  const veil = v<HTMLCanvasElement>('veil');
  const vTitle = v('title');
  const announce = $('[data-announce]', dlg);

  const vPlate = (viewerPlate = new Plate(vBox, vBits, data[0], null));
  vPlate.near = true;
  plateOf.set(vBox, vPlate);
  sizes.observe(vBox);

  let cur = -1;
  let target = -1;
  let opener: HTMLElement | null = null;
  let vColour = false;
  const all = data.map((_, i) => i);

  const cardButton = (i: number) => $<HTMLElement>(`[data-open="${i}"]`);
  const urlWith = (hash: string) => location.pathname + location.search + (hash ? `#${hash}` : '');

  /** Set text that may break only between its parts; with `whole`, each part is kept unbroken. */
  function setSegments(el: HTMLElement, parts: string[], whole = false) {
    el.replaceChildren();
    parts.forEach((part, i) => {
      if (i > 0) el.append(document.createElement('wbr'));
      if (!whole) return el.append(part);
      const s = document.createElement('span');
      s.className = 'seg';
      s.textContent = part;
      el.append(s);
    });
  }

  const syncColourBtn = () => (colourBtn.textContent = vColour ? 'Show as a 1-bit print' : 'Show in colour');

  /* ——— live: nothing from the third party loads until the reader asks for it ——— */
  let frame: HTMLIFrameElement | null = null;
  function stopLive() {
    if (!frame) return;
    frame.remove();
    frame = null;
    verso.classList.remove('is-live');
    colourBtn.hidden = vPlate.spec.mode !== 'picture';
    runBtn.setAttribute('aria-pressed', 'false');
    runLabel.textContent = 'Run it live';
  }
  function runLive(l: Leaf) {
    if (frame) return stopLive();
    if (!l.live?.embed) return;
    frame = document.createElement('iframe');
    frame.className = 'v-frame';
    frame.title = `${l.title}, running live from ${l.live.host}`;
    frame.allow = 'autoplay; fullscreen; accelerometer; gyroscope; encrypted-media; picture-in-picture';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = l.live.embed;
    vBox.append(frame);
    verso.classList.add('is-live');
    colourBtn.hidden = true; // there is no print of a running work
    runBtn.setAttribute('aria-pressed', 'true');
    runLabel.textContent = 'Stop';
  }
  function paintLive(l: Leaf) {
    stopLive();
    const live = l.live;
    liveRow.hidden = !live;
    if (!live) return;
    runBtn.hidden = !live.embed;
    runAway.hidden = !!live.embed;
    if (!live.embed && live.href) runAway.href = live.href;
    // if the embed fails (or a check stops it), the work is always one link away at its host
    runOut.hidden = !live.embed || !l.href;
    if (live.embed && l.href) {
      runOut.href = l.href;
      v('run-out-text').textContent = `Open on ${live.host.replace(/^www\./, '')}`;
    }
    host.textContent = live.embed ? `loads from ${live.host}` : `opens ${live.host}`;
  }
  runBtn.addEventListener('click', () => runLive(data[cur]));

  /** a listing is set from its highlighted template; without one, as plain text */
  function paintListing(l: Leaf) {
    const tpl = $<HTMLTemplateElement>(`template[data-lst-for="${CSS.escape(l.slug)}"]`);
    if (tpl) vListing.replaceChildren(tpl.content.cloneNode(true));
    else {
      const pre = document.createElement('pre');
      pre.className = 'lst lst-full code';
      pre.textContent = l.code ?? '';
      vListing.replaceChildren(pre);
    }
  }

  function paintPlate(l: Leaf) {
    verso.className = `verso h-${l.kind}`;
    verso.dataset.mode = l.mode;
    vPlate.reset(l);
    const pic = l.mode === 'picture' && !!l.img;
    vImg.hidden = !pic;
    vImg.classList.toggle('fit-contain', l.fit === 'contain');
    // a chart shown whole takes its own shape, so it is as large as the leaf allows
    const whole = pic && l.fit === 'contain' && !!l.ratio;
    vBox.classList.toggle('is-whole', whole);
    if (whole) vBox.style.setProperty('--ar', String(l.ratio));
    else vBox.style.removeProperty('--ar');
    if (pic) {
      if (vImg.getAttribute('src') !== l.img) vImg.src = l.img!;
      vImg.alt = l.alt;
    } else {
      vImg.removeAttribute('src');
      vImg.alt = '';
    }
    vBits.hidden = l.mode === 'listing';
    vListing.hidden = l.mode !== 'listing';
    if (l.mode === 'listing') {
      paintListing(l);
      vListing.classList.toggle('is-diagram', l.lang === 'text');
      vListing.setAttribute('aria-label', `Listing: ${l.from ?? l.title}`);
      vListing.scrollTo(0, 0);
    }
    const carts = l.mode === 'formula' || l.mode === 'cartouche';
    vCart.hidden = !carts;
    vCart.classList.toggle('is-code', l.mode === 'formula');
    if (carts) setSegments(v('cart-big'), (l.mode === 'formula' ? l.code! : l.title).split(/(?<=-)/));
    const from = v('from');
    from.hidden = !l.from;
    from.textContent = l.from ?? '';
    paintLive(l);
    // the viewer opens a picture in colour, or in print in the print view
    vColour = !printAll;
    vPlate.level = vPlate.target = vColour ? 1 : 0;
    colourBtn.hidden = !pic;
    syncColourBtn();
    return l.mode === 'listing' ? Promise.resolve() : vPlate.print();
  }

  function paintText(l: Leaf, pos: number) {
    v('kind').textContent = l.kindOne;
    const date = v<HTMLTimeElement>('date');
    date.textContent = l.date;
    date.dateTime = l.iso;
    v('new').hidden = !l.newest;
    vTitle.textContent = l.title;
    vTitle.classList.toggle('is-machine', !!l.machine);
    v('summary').textContent = l.summary;
    v('medium').textContent = l.medium;
    const src = v<HTMLAnchorElement>('src');
    setSegments(v('src-text'), l.srcText.split(/(?<=[/?& ])/).filter(Boolean), true);
    src.hidden = !l.href;
    if (l.href) src.href = l.href;
    v('count').textContent = `${pos + 1} / ${data.length}`;
  }

  function paint(i: number) {
    paintText(data[i], i);
    return paintPlate(data[i]);
  }

  function setHash(slug: string) {
    if (location.hash.slice(1) !== slug) history.replaceState(null, '', urlWith(slug));
  }

  /** warm the neighbours' pictures so a turn never waits on the network */
  function warm(i: number) {
    for (const d of [1, -1]) {
      const l = data[(i + d + data.length) % data.length];
      if (l?.img) load(l.img).catch(() => {});
    }
  }

  /*
   * History: opening from a click pushes one entry, so the phone's Back closes the viewer;
   * turning the leaf only replaces it; closing goes back over the entry it pushed. Opened from
   * a deep link or the address bar, nothing is pushed, and closing just clears the hash.
   */
  let pushed = false;
  let popping = false;

  function open(i: number, from?: HTMLElement | null, push = true) {
    if (dlg.open) return show(i);
    opener = from ?? null;
    cur = target = i;
    paintText(data[i], i);
    root.classList.add('viewing');
    dlg.showModal();
    vTitle.focus({ preventScroll: true });
    paintPlate(data[i]);
    if (push) {
      history.pushState({ atlasViewer: true }, '', urlWith(data[i].slug));
      pushed = true;
    } else setHash(data[i].slug);
    warm(i);
  }

  dlg.addEventListener('close', () => {
    stopLive();
    root.classList.remove('viewing');
    veil.getContext('2d')!.clearRect(0, 0, veil.width, veil.height);
    if (popping) popping = false; // Back closed it: that entry is already gone
    else if (pushed) history.back();
    else history.replaceState(null, '', urlWith(''));
    pushed = false;
    // back to the card that opened it; after a deep link, to the open work's card
    const back = opener ?? cardButton(cur);
    back?.focus({ preventScroll: !!opener });
    if (!opener) back?.closest('[data-colour-host], article, li')?.scrollIntoView({ block: 'center' });
    opener = null;
  });
  // a click on the screened page around the sheet closes it, as Esc does
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));

  /* turning the leaf: paper covers the spread bit by bit, travelling across it, then clears */
  let veilKey = '';
  let veilT: Uint8Array | null = null;
  let veilW = 0;
  let veilH = 0;
  function veilSize(dir: 'left' | 'right') {
    const w = Math.ceil(spread.clientWidth / BIT);
    const h = Math.ceil(spread.clientHeight / BIT);
    const key = `${w}x${h}${dir}`;
    if (key !== veilKey) {
      veilKey = key;
      veilW = veil.width = w;
      veilH = veil.height = h;
      veil.style.width = `${w * BIT}px`;
      veil.style.height = `${h * BIT}px`;
      veilT = ramp(w, h, dir);
    }
  }
  const STEPS = 10;
  /** the veil is the viewer's own ground: paper, or ink in a realm printed in reverse */
  const groundPx = () => {
    const m = getComputedStyle(dlg).backgroundColor.match(/\d+/g);
    if (!m) return PAPER_PX;
    const [r, g, b] = m.map(Number);
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  };
  async function veilRun(phase: 'cover' | 'clear', dir: 'left' | 'right', stepMs: number) {
    veilSize(dir);
    const g = veil.getContext('2d')!;
    const id = g.createImageData(veilW, veilH);
    const px = new Uint32Array(id.data.buffer);
    const t = veilT!;
    const ground = groundPx();
    for (let s = 1; s <= STEPS; s++) {
      const level = (s / STEPS) * 66;
      if (phase === 'cover') for (let i = 0; i < px.length; i++) px[i] = t[i] < level ? ground : 0;
      else for (let i = 0; i < px.length; i++) px[i] = t[i] < level ? 0 : ground;
      g.putImageData(id, 0, 0);
      await wait(stepMs);
    }
    if (phase === 'clear') g.clearRect(0, 0, veilW, veilH);
  }

  let busy = false;
  let dirNext: 'left' | 'right' = 'left';
  async function show(i: number, opts: { dir?: 'left' | 'right' } = {}) {
    // forward turns travel right to left, as a leaf does; back turns the other way
    const from = busy ? target : cur;
    dirNext = opts.dir ?? (i >= from ? 'left' : 'right');
    target = i;
    setHash(data[i].slug);
    warm(i);
    if (reduce.matches) {
      cur = i;
      paint(i);
      announce.textContent = `${i + 1} of ${data.length}: ${data[i].title}`;
      return;
    }
    if (busy) return; // the running turn picks up the latest target at its midpoint
    busy = true;
    const dir = dirNext;
    const first = data[target];
    const ready = first.img ? load(first.img).catch(() => null) : Promise.resolve(null);
    await Promise.all([veilRun('cover', dir, 24), ready]);
    cur = target;
    await paint(cur);
    announce.textContent = `${cur + 1} of ${data.length}: ${data[cur].title}`;
    await veilRun('clear', dir, 28);
    busy = false;
    if (target !== cur) show(target, { dir: dirNext });
  }

  function step(d: number) {
    const base = busy ? target : cur;
    const next = (base + d + all.length) % all.length;
    show(next, { dir: d > 0 ? 'left' : 'right' });
  }
  $$('[data-turn]', dlg).forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.turn))));

  // ← → turn the leaves only while the viewer is open; inside a listing they scroll it
  dlg.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if ((e.target as Element).closest('.listing')) return;
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
  });

  function setViewerColour(on: boolean) {
    vColour = on;
    syncColourBtn();
    vPlate.to(on ? 1 : 0);
  }
  colourBtn.addEventListener('click', () => setViewerColour(!vColour));
  vBox.addEventListener('click', () => {
    if (vPlate.spec.mode === 'picture' && !frame) setViewerColour(!vColour);
  });

  // a live work's "Run it live" on the wall opens it and runs it: that click is the request
  $$<HTMLElement>('[data-open]').forEach((b) =>
    b.addEventListener('click', () => {
      const i = Number(b.dataset.open);
      open(i, b);
      if (b.hasAttribute('data-run')) runLive(data[i]);
    }),
  );
  // a plate opens its work too, for the pointer; the keyboard has the title
  $$<HTMLElement>('[data-open-plate]').forEach((el) =>
    el.addEventListener('click', () => open(Number(el.dataset.openPlate), cardButton(Number(el.dataset.openPlate)))),
  );

  // Back, Forward, or a hash typed in the address bar
  addEventListener('popstate', () => {
    const i = indexOf.get(decodeURIComponent(location.hash.slice(1)));
    if (i === undefined) {
      if (dlg.open) {
        popping = true;
        pushed = false;
        dlg.close();
      }
      return;
    }
    if (!dlg.open) open(i, null, false);
    else if (i !== cur) show(i);
  });

  const fromHash = indexOf.get(decodeURIComponent(location.hash.slice(1)));
  if (fromHash !== undefined) open(fromHash, null, false);
}
