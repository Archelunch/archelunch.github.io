/**
 * Where everything on the map sits. Pure arithmetic, run at build time: the same catalogue
 * always lays every work on the same spot. Everything on the chart (markers, titles, signs,
 * year labels, the legend) is sized in the chart's own units, and map.css draws it with the
 * same numbers (Map.astro hands them over), so what is laid out here is what is drawn, at any
 * screen size; only the titles are placed again in the browser, with their measured sizes.
 *
 * The rule, in one sentence: a work's distance from its realm's core is its age (one band per
 * year, newest innermost, the date within the year setting its depth in the band), and its
 * bearing is the free one nearest its district's (turned toward a thread's partner realm, or
 * for a bridge toward its second realm). Works are set one at a time, the fullest realm first
 * and the newest first within it, each with its title beside it; a spot is free when the work
 * and its title clear everything already set, every sign, the legend and the edge.
 *
 * Two charts: 'land' for a wide screen and 'port' for a phone, a tablet held upright or a
 * narrow window. Units are the chart's own (1440 x 900, 400 x 1200); the browser scales them
 * to the frame.
 */
import type { Realm } from '../shared/atlas';

export type FrameId = 'land' | 'port';
export interface Pt { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
/** where a title stands from its marker: right, left, below, above */
export type Side = 'r' | 'l' | 'b' | 't';

/**
 * The wide chart is drawn on a window wide enough for its type to stay at 16px or more: its plot
 * is at least 630px tall (the map may run a little past a short first screen), so the frame is
 * at least 1004px wide, 0.7px a unit. Anything narrower, or held upright, gets the tall chart.
 * map.css repeats this query; keep the two the same.
 */
export const LAND_QUERY = '(min-width: 1004px) and (orientation: landscape)';
/** the tall chart is drawn at most this wide (a tablet held upright), so its type stays a reading size */
export const PORT_MAX_W = 540;

/** sizes on the chart, in its units */
export interface Sizes {
  /** each realm's marker: its width and height */
  mark: Record<Realm, { w: number; h: number }>;
  /** a title's type size, line height (×size), widest line */
  label: number;
  lineH: number;
  maxW: number;
  /** a sign: its name's size per realm, the count's, the door's type size and height, the gap between them */
  name: Record<Realm, number>;
  count: number;
  door: number;
  doorH: number;
  signGap: number;
  /** a year on its axis, and the legend's type */
  year: number;
  legend: number;
}

export interface FrameSpec {
  id: FrameId;
  W: number;
  H: number;
  /** radius of "now" (the inner edge of the newest year) and units per year */
  R0: number;
  S: number;
  /** how far past its band a bridge with pull 1 is drawn toward its second realm */
  reach: number;
  cores: Record<Realm, Pt>;
  /** where each realm's sign stands: its name centred on the point, the count and door below */
  signs: Record<Realm, Pt>;
  /** on a phone a sign stacks its name, count and door */
  stack: boolean;
  /** bearing in degrees (y down, 0 = east, 90 = south) of each district, or `<realm>:*` */
  bearings: Record<string, number>;
  sizes: Sizes;
  /** the clear space kept round every marker, title and sign */
  gap: number;
  /** the legend's box: nothing is set under it */
  legend: Rect;
  margin: number;
  /** how many of each realm's newest works carry their titles (the rest show theirs when chosen) */
  titled: number;
}

/* at the smallest wide frame (0.7px a unit) 23 units is 16px; at the narrowest phone (0.9px) 18 is */
const LAND_SIZES: Sizes = {
  mark: {
    art: { w: 60, h: 60 },
    games: { w: 64, h: 56 },
    code: { w: 56, h: 56 },
    models: { w: 62, h: 62 },
    writing: { w: 50, h: 64 },
  },
  label: 23,
  lineH: 1.15,
  maxW: 230,
  name: { art: 100, games: 60, code: 80, models: 60, writing: 60 },
  count: 23,
  door: 23,
  doorH: 64,
  signGap: 8,
  year: 23,
  legend: 23,
};

const PORT_SIZES: Sizes = {
  mark: {
    art: { w: 44, h: 44 },
    games: { w: 48, h: 42 },
    code: { w: 42, h: 42 },
    models: { w: 46, h: 46 },
    writing: { w: 36, h: 46 },
  },
  label: 18,
  lineH: 1.15,
  maxW: 160,
  name: { art: 58, games: 34, code: 34, models: 34, writing: 34 },
  count: 18,
  door: 18,
  doorH: 50,
  signGap: 5,
  year: 18,
  legend: 18,
};

export const FRAMES: Record<FrameId, FrameSpec> = {
  land: {
    id: 'land',
    W: 1440,
    H: 900,
    R0: 80,
    S: 58,
    reach: 50,
    // five wells: Art west, Models north, Code north-east, Games south, Writing south-east
    // each sign stands a little off its core, on the side away from its works
    cores: { art: { x: 330, y: 385 }, games: { x: 730, y: 660 }, code: { x: 1200, y: 290 }, models: { x: 785, y: 205 }, writing: { x: 1190, y: 720 } },
    signs: { art: { x: 360, y: 367 }, games: { x: 780, y: 640 }, code: { x: 1215, y: 262 }, models: { x: 905, y: 180 }, writing: { x: 1240, y: 700 } },
    stack: false,
    bearings: {
      'art:Shaders': -150,
      'art:Sketches': -70,
      'art:Video': 140,
      'games:*': -165,
      'code:DSPy': -150,
      'code:*': 40,
      'models:*': -125,
      'writing:*': -150,
    },
    sizes: LAND_SIZES,
    gap: 12,
    legend: { x: 14, y: 642, w: 384, h: 244 },
    margin: 14,
    titled: Infinity,
  },
  port: {
    id: 'port',
    W: 400,
    H: 1298,
    R0: 44,
    S: 28,
    reach: 20,
    // five rows down the phone, each realm's sign to one side and its well on the other,
    // alternating; the legend is a band at the foot
    cores: { art: { x: 262, y: 168 }, games: { x: 146, y: 418 }, models: { x: 262, y: 618 }, code: { x: 146, y: 806 }, writing: { x: 262, y: 1018 } },
    signs: { art: { x: 92, y: 120 }, games: { x: 300, y: 378 }, models: { x: 96, y: 580 }, code: { x: 300, y: 766 }, writing: { x: 96, y: 980 } },
    stack: true,
    bearings: {
      'art:Shaders': -60,
      'art:Sketches': 0,
      'art:Video': 60,
      'games:*': 180,
      'code:DSPy': 180,
      'code:*': 180,
      'models:*': -20,
      'writing:*': -60,
    },
    sizes: PORT_SIZES,
    gap: 6,
    legend: { x: 8, y: 1094, w: 384, h: 196 },
    margin: 8,
    titled: 2,
  },
};

export interface BodyIn {
  slug: string;
  realm: Realm;
  /** the district's name, if the work is in one */
  district?: string;
  /** bands between the work and the inner edge of the newest year (the band's index plus how far into it) */
  age: number;
  bridge?: { toward: Realm; pull: number };
  /** realms of thread partners outside this work's own realm */
  partnerRealms: Realm[];
  /** the title the map shows, and whether it is a machine's name (set in the mono) */
  title: string;
  machine: boolean;
  /** its place in its realm, newest first */
  rank: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const bearingTo = (a: Pt, b: Pt) => Math.atan2(b.y - a.y, b.x - a.x);

/* ———————————————————— the type, estimated ———————————————————— */

const NARROW = new Set([...'iljtfr.,:;’\'!|()[]- ']);
/** Plex Mono's advance, and its scale when set to Garamond's x-height (font-size-adjust: ex-height 0.4) */
const MONO = 0.6;
const MONO_ADJ = 0.4 / 0.516;
/** a machine's name wraps narrower than words do, at this share of the widest line */
export const MACHINE_W = 0.68;
/** a line's width in units: Plex Mono advances 0.6em; Garamond is estimated a little generously, letter by letter */
export function textW(s: string, size: number, mono = false, track = 0, adjust = false) {
  if (mono) return s.length * (MONO * (adjust ? MONO_ADJ : 1) + track) * size;
  let w = 0;
  for (const c of s) {
    let a = 0.45;
    if (c === ' ') a = 0.26;
    else if ('mwMW'.includes(c)) a = 0.78;
    else if (c >= 'A' && c <= 'Z') a = 0.7;
    else if (c >= '0' && c <= '9') a = 0.5;
    else if (NARROW.has(c)) a = 0.3;
    w += (a + track) * size;
  }
  return w;
}

/**
 * A title's box. Words wrap to the widest line, balanced; a machine's name is narrower still
 * and breaks only after its hyphens (dspy-/repl), as the browser will break it.
 */
export function labelSize(f: FrameSpec, title: string, machine: boolean) {
  const z = f.sizes;
  const size = z.label;
  if (machine) {
    const max = z.maxW * MACHINE_W;
    const parts = title.split(/(?<=[-_])/);
    const wOf = (s: string) => textW(s, size, true, 0, true);
    // the fewest lines that fit, each break placed to make the widest line the narrowest
    let best: string[] = [title];
    for (let n = 1; n <= parts.length; n++) {
      const split = (from: number, k: number): string[] | null => {
        if (k === 1) return [parts.slice(from).join('')];
        let pick: string[] | null = null;
        for (let i = from + 1; i <= parts.length - k + 1; i++) {
          const rest = split(i, k - 1);
          if (!rest) continue;
          const cand = [parts.slice(from, i).join(''), ...rest];
          if (!pick || Math.max(...cand.map(wOf)) < Math.max(...pick.map(wOf))) pick = cand;
        }
        return pick;
      };
      const lines = split(0, n);
      if (!lines) break;
      best = lines;
      if (Math.max(...lines.map(wOf)) <= max) break;
    }
    return { w: Math.max(...best.map(wOf)) + size * 0.5, h: best.length * size * z.lineH, lines: best };
  }
  const full = textW(title, size);
  const lines = Math.max(1, Math.ceil(full / z.maxW));
  return { w: Math.min(z.maxW, full / lines + size * 0.8), h: lines * size * z.lineH };
}

/** a realm's sign: its name centred on the sign point, the count and the door below (side by side, or stacked on a phone) */
export function signRect(f: FrameSpec, realm: Realm, text: { name: string; count: string; door: string }): Rect {
  const z = f.sizes;
  const n = z.name[realm];
  const nameW = textW(text.name.toUpperCase(), n, false, 0.12) + 0.12 * n;
  const countW = textW(text.count, z.count, true);
  const doorW = textW(text.door, z.door) + 2.9 * z.door;
  const c = f.signs[realm];
  const w = f.stack ? Math.max(nameW, countW, doorW) : Math.max(nameW, countW + z.signGap + doorW);
  const h = f.stack ? n + z.signGap + z.count * 1.4 + z.signGap + z.doorH : n + z.signGap + z.doorH;
  return { x: c.x - w / 2, y: c.y - n / 2, w, h };
}

/* ———————————————————— setting the works ———————————————————— */

export interface Box { x0: number; y0: number; x1: number; y1: number }
const boxOfRect = (r: Rect): Box => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h });
const over = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const pad = (b: Box, p: number): Box => ({ x0: b.x0 - p, y0: b.y0 - p, x1: b.x1 + p, y1: b.y1 + p });

/** the bearing a body wants: a bridge faces its second realm; a thread turns toward its partner */
function wantBearing(b: BodyIn, f: FrameSpec) {
  const home = f.cores[b.realm];
  const sector = rad(f.bearings[`${b.realm}:${b.district ?? '*'}`] ?? f.bearings[`${b.realm}:*`] ?? 0);
  if (b.bridge) return bearingTo(home, f.cores[b.bridge.toward]);
  if (b.partnerRealms.length) return sector + wrap(bearingTo(home, f.cores[b.partnerRealms[0]]) - sector) * 0.5;
  return sector;
}

export interface Placed {
  pos: Map<string, Pt>;
  side: Map<string, Side>;
  /** each work's marker and title, as reserved */
  boxes: Map<string, { face: Box; label: Box }>;
  /** what could not be set clear, as "a~b" */
  clashes: string[];
}

/**
 * Set every work. Each is tried at its own radius and then a little in or out within its
 * year's band, at bearings stepping out from the one it wants, its title on the side away from
 * its core and then on the other; the first spot that clears everything is taken. Where none
 * does, the least crowded is.
 */
export function place(bodies: BodyIn[], f: FrameSpec, signs: Record<Realm, Rect>): Placed {
  const z = f.sizes;
  // the legend, the signs, and each core's boss with a little paper round it
  const bosses: Box[] = Object.values(f.cores).map((c) => pad({ x0: c.x, y0: c.y, x1: c.x, y1: c.y }, f.R0 * 0.55));
  const fixed: Box[] = [boxOfRect(f.legend), ...Object.values(signs).map(boxOfRect), ...bosses];
  const frame: Box = { x0: f.margin, y0: f.margin, x1: f.W - f.margin, y1: f.H - f.margin };
  const taken: { slug: string; box: Box }[] = [];
  const pos = new Map<string, Pt>();
  const side = new Map<string, Side>();
  const boxes = new Map<string, { face: Box; label: Box }>();
  const clashes: string[] = [];

  const count = (r: Realm) => bodies.filter((b) => b.realm === r).length;
  const order = [...bodies].sort((a, b) => count(b.realm) - count(a.realm) || a.realm.localeCompare(b.realm) || a.age - b.age);

  for (const b of order) {
    const c = f.cores[b.realm];
    const m = z.mark[b.realm];
    const lab = b.rank < f.titled ? labelSize(f, b.title, b.machine) : { w: 0, h: 0 };
    const band = Math.floor(b.age);
    const r0 = f.R0 + f.S * b.age + (b.bridge ? b.bridge.pull * f.reach : 0);
    // within the band, keeping the marker's own half-size clear of its rings where the band allows
    const lo = b.bridge ? r0 - f.S * 0.4 : f.R0 + f.S * band + Math.min(m.h / 2, f.S * 0.3);
    const hi = b.bridge ? r0 + f.S * 0.6 : f.R0 + f.S * (band + 1) - Math.min(m.h / 2, f.S * 0.3);
    const t0 = wantBearing(b, f);
    const radii = [0, -0.2, 0.2, -0.4, 0.4].map((k) => Math.max(lo, Math.min(hi, r0 + k * f.S)));
    let best: { p: Pt; s: Side; face: Box; label: Box; cost: number } | null = null;
    let bestClash = Infinity;
    for (let step = 0; step <= 60; step++) {
      for (const dir of step ? [1, -1] : [1]) {
        const t = t0 + dir * rad(step * 3);
        for (const r of radii) {
          const p = { x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) };
          const away: Side = Math.cos(t) >= -0.02 ? 'r' : 'l';
          for (const s of [away, away === 'r' ? 'l' : 'r', 'b', 't'] as Side[]) {
            const face = { x0: p.x - m.w / 2, y0: p.y - m.h / 2, x1: p.x + m.w / 2, y1: p.y + m.h / 2 };
            let label: Box;
            if (!lab.w) label = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
            else if (s === 'r' || s === 'l') {
              const lx = s === 'r' ? face.x1 + 8 : face.x0 - 8 - lab.w;
              label = { x0: lx, y0: p.y - lab.h / 2, x1: lx + lab.w, y1: p.y + lab.h / 2 };
            } else {
              const ly = s === 'b' ? face.y1 + 4 : face.y0 - 4 - lab.h;
              label = { x0: p.x - lab.w / 2, y0: ly, x1: p.x + lab.w / 2, y1: ly + lab.h };
            }
            const all = { x0: Math.min(face.x0, label.x0), y0: Math.min(face.y0, label.y0), x1: Math.max(face.x1, label.x1), y1: Math.max(face.y1, label.y1) };
            let clash = 0;
            if (all.x0 < frame.x0 || all.y0 < frame.y0 || all.x1 > frame.x1 || all.y1 > frame.y1) clash += 1e5;
            const labelled = lab.w > 0;
            for (const o of fixed) clash += over(pad(face, f.gap), o) * 4 + (labelled ? over(pad(label, f.gap), o) : 0);
            for (const o of taken) clash += over(pad(face, f.gap), o.box) * 4 + (labelled ? over(pad(label, f.gap / 2), o.box) : 0);
            // a clear spot near the wanted bearing, the title on the side away from the core, is best
            const cost = clash * 10 + step * 3 + (s === away ? 0 : s === 'b' || s === 't' ? 24 : 14);
            if (cost < bestClash) { bestClash = cost; best = { p, s, face, label, cost: clash }; }
          }
        }
      }
      if (step * 3 >= bestClash) break;
    }
    const got = best!;
    if (got.cost > 0) {
      for (const o of [...taken]) if (over(pad(got.face, f.gap), o.box) + over(got.label, o.box) > 0) clashes.push(`${b.slug}~${o.slug}`);
      if (!clashes.some((x) => x.startsWith(b.slug))) clashes.push(`${b.slug}~sign/legend/edge`);
    }
    taken.push({ slug: b.slug, box: got.face });
    if (lab.w) taken.push({ slug: b.slug, box: got.label });
    pos.set(b.slug, { x: round(got.p.x), y: round(got.p.y) });
    side.set(b.slug, got.s);
    boxes.set(b.slug, { face: got.face, label: got.label });
  }
  return { pos, side, boxes, clashes };
}

const round = (v: number) => Math.round(v * 10) / 10;
const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** a year band's label sits halfway between two rings */
export const bandRadius = (f: FrameSpec, k: number) => f.R0 + f.S * (k - 0.5);

/** whether a point is in a realm's own ground: nearer its core, for the reach of its rings, than any other's */
export function owns(cores: Record<Realm, Pt>, outer: Record<Realm, number>, realm: Realm, p: Pt) {
  const mine = Math.hypot(p.x - cores[realm].x, p.y - cores[realm].y) / outer[realm];
  return (Object.keys(cores) as Realm[]).every((r) => r === realm || mine <= Math.hypot(p.x - cores[r].x, p.y - cores[r].y) / outer[r]);
}

/**
 * The emptiest bearing around a core for its year axis: the labels (one per band, k = 1..K)
 * run out along it clear of every work and title, every sign, the legend and the edge, and
 * inside the realm's own ground. A label that is not clear on the axis steps round its ring
 * to the nearest spot that is; one that finds none is left out (the ring still reads by its
 * neighbours). Returns each label's bearing, or null where it is left out.
 */
export function quietBearing(f: FrameSpec, realm: Realm, K: number, taken: Box[], signs: Record<Realm, Rect>, outer: Record<Realm, number>): (number | null)[] {
  const c = f.cores[realm];
  const z = f.sizes;
  const blocks = [...taken, boxOfRect(f.legend), ...(Object.keys(signs) as Realm[]).map((r) => boxOfRect(signs[r]))];
  const labelAt = (t: number, k: number) => {
    const rr = bandRadius(f, k);
    const p = { x: c.x + rr * Math.cos(t), y: c.y + rr * Math.sin(t) };
    const w = z.year * 2.6, h = z.year * 1.1;
    return { p, b: { x0: p.x - w / 2, y0: p.y - h / 2, x1: p.x + w / 2, y1: p.y + h / 2 } };
  };
  const costOf = (t: number, k: number) => {
    const { p, b } = labelAt(t, k);
    let cost = 0;
    for (const o of blocks) cost += over(pad(b, 4), o);
    if (!owns(f.cores, outer, realm, p)) cost += 800;
    if (b.x0 < f.margin || b.y0 < f.margin || b.x1 > f.W - f.margin || b.y1 > f.H - f.margin) cost += 2000;
    return cost;
  };
  // labels one band apart must not touch: an axis too near the level is not a scale
  const w = z.year * 2.6 + 6, h = z.year * 1.1 + 4;
  let best = 0, bestCost = Infinity;
  for (let deg = -180; deg < 180; deg += 3) {
    const t = rad(deg);
    if (K > 1 && f.S * Math.abs(Math.cos(t)) < w && f.S * Math.abs(Math.sin(t)) < h) continue;
    // every label counts, the inner ones most (they say which ring is "now")
    let cost = 0;
    for (let k = 1; k <= K; k++) cost += costOf(t, k) * (1 + (K - k) * 0.25);
    // a little in favour of straight up or down: the axis then reads like a scale
    cost += Math.abs(Math.cos(t)) * 30;
    if (cost < bestCost) { bestCost = cost; best = t; }
  }
  return Array.from({ length: K }, (_, i) => {
    for (let step = 0; step <= 30; step++)
      for (const dir of step ? [1, -1] : [1]) {
        const t = best + dir * rad(step * 3);
        if (costOf(t, i + 1) === 0) return round3(t);
      }
    return null;
  });
}

/* ———————————————————— titles, placed in the browser with measured sizes ———————————————————— */

export interface LBox { x0: number; y0: number; x1: number; y1: number }
export interface LabelIn {
  slug: string;
  /** the marker's box, px */
  face: LBox;
  /** the core of its realm, px: titles prefer the side away from it */
  core: Pt;
  w: number;
  h: number;
  /** the spot layout.ts set at build time, if any: tried first */
  pref?: LBox;
}
export interface LabelOut {
  slug: string;
  box: LBox;
  /** where a leader runs from the marker's edge to the title, when the title stands off */
  leader?: [number, number, number, number];
  /** what the spot cost: above about 400 it covers or crowds something */
  cost: number;
}

const area = (a: LBox, b: LBox) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const growB = (b: LBox, p: number): LBox => ({ x0: b.x0 - p, y0: b.y0 - p, x1: b.x1 + p, y1: b.y1 + p });

/**
 * Every title on the chart, none hidden: for each, the candidate spots beside its marker (left,
 * right, above, below, the corners) and then further out on a dotted leader; the cheapest spot
 * wins (overlap with anything is costly, a leader a little, the side toward the core a little).
 * Titles that are hardest to place go first, then every title is reconsidered twice.
 */
export function placeTitles(items: LabelIn[], fixed: LBox[], bounds: LBox, gap = 6): LabelOut[] {
  const faces = items.map((it) => growB(it.face, 3));
  const cands = items.map((it) => {
    const { face: f, w, h } = it;
    const cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2;
    const away = cx >= it.core.x ? 1 : -1;
    const out: { box: LBox; cost: number; leader?: [number, number, number, number] }[] = [];
    const add = (x0: number, y0: number, cost: number, leader?: [number, number, number, number]) =>
      out.push({ box: { x0, y0, x1: x0 + w, y1: y0 + h }, cost, leader });
    const R = f.x1 + gap, L = f.x0 - gap - w, T = f.y0 - gap - h, Bm = f.y1 + gap - 2;
    if (it.pref) add(it.pref.x0, it.pref.y0, -1);
    add(away > 0 ? R : L, cy - h / 2, 0);
    add(away > 0 ? L : R, cy - h / 2, 6);
    add(cx - w / 2, Bm, 3);
    add(cx - w / 2, T, 4);
    add(away > 0 ? R : L, f.y0 - h * 0.6, 5);
    add(away > 0 ? R : L, f.y1 - h * 0.4, 5);
    add(away > 0 ? L : R, f.y0 - h * 0.6, 9);
    add(away > 0 ? L : R, f.y1 - h * 0.4, 9);
    // further out, on a short leader: to either side (level, a little up, a little down), or above and below
    for (const d of [14, 28, 46]) {
      for (const dir of [away, -away]) {
        const x0 = dir > 0 ? f.x1 + d : f.x0 - d - w;
        for (const dy of [0, -0.6, 0.6]) {
          const y0 = cy - h / 2 + dy * (h + 6);
          const lx = dir > 0 ? x0 - 3 : x0 + w + 3;
          add(x0, y0, 10 + d * 0.6 + (dir === away ? 0 : 6) + Math.abs(dy) * 6, [dir > 0 ? f.x1 + 2 : f.x0 - 2, cy, lx, y0 + h / 2]);
        }
      }
      for (const dx of [0, -0.45, 0.45]) {
        const x0 = cx - w / 2 + dx * w;
        add(x0, f.y1 + d, 12 + d * 0.6 + Math.abs(dx) * 8, [cx, f.y1 + 2, Math.max(x0 + 4, Math.min(x0 + w - 4, cx)), f.y1 + d - 2]);
        add(x0, f.y0 - d - h, 13 + d * 0.6 + Math.abs(dx) * 8, [cx, f.y0 - 2, Math.max(x0 + 4, Math.min(x0 + w - 4, cx)), f.y0 - d + 2]);
      }
    }
    return out;
  });

  const placed: (LabelOut & { cost: number })[] = items.map((it) => ({ slug: it.slug, box: { x0: 0, y0: 0, x1: 0, y1: 0 }, cost: Infinity }));
  const costOf = (i: number, c: { box: LBox; cost: number; leader?: [number, number, number, number] }) => {
    const b = c.box;
    let cost = c.cost;
    if (b.x0 < bounds.x0 || b.y0 < bounds.y0 || b.x1 > bounds.x1 || b.y1 > bounds.y1) cost += 1e6;
    // touching the margin round something is a small fault; covering it is a large one
    const pad = growB(b, 3);
    for (const o of fixed) cost += area(pad, o) * 8 + area(b, o) * 160;
    faces.forEach((o, j) => { if (j !== i) cost += area(pad, o) * 8 + area(b, items[j].face) * 160; });
    placed.forEach((p, j) => { if (j !== i && p.cost < Infinity) cost += area(growB(pad, 3), p.box) * 60; });
    if (c.leader) {
      // a leader may not cut through another marker
      const [x0, y0, x1, y1] = c.leader;
      const lb = { x0: Math.min(x0, x1) - 1, y0: Math.min(y0, y1) - 1, x1: Math.max(x0, x1) + 1, y1: Math.max(y0, y1) + 1 };
      faces.forEach((o, j) => { if (j !== i) cost += area(lb, o) * 20; });
    }
    return cost;
  };
  // the most crowded first: those whose own best spot is already contested
  const order = items.map((_, i) => i).sort((a, b) => {
    const crowd = (i: number) => faces.filter((o) => area(growB(items[i].face, 90), o) > 0).length;
    return crowd(b) - crowd(a);
  });
  for (let round = 0; round < 3; round++) {
    for (const i of order) {
      let best = cands[i][0], bestCost = Infinity;
      for (const c of cands[i]) {
        const k = costOf(i, c);
        if (k < bestCost) { bestCost = k; best = c; }
      }
      placed[i] = { slug: items[i].slug, box: best.box, leader: best.leader, cost: bestCost };
    }
  }
  return placed.map(({ slug, box, leader, cost }) => ({ slug, box, leader, cost }));
}
