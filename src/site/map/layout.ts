/**
 * Where everything on the map sits. Pure arithmetic, run at build time (and again in the
 * browser for the titles, with measured sizes): the same catalogue always lays every body on
 * the same spot.
 *
 * The rule, in one sentence: a work's distance from its realm's core is its age (one ring per
 * year, newest nearest), its bearing is its district's sector (turned toward its thread's
 * partner realm, or for a bridge toward its second realm and pushed out by its pull), and
 * bodies, each carrying its title beside it, then shoulder each other apart, in a fixed number
 * of steps from a start fixed by the catalogue order.
 *
 * Two charts: 'land' for a landscape screen and 'port' for a phone held upright. Units are the
 * chart's own (1600 x 900, 400 x 980); the browser scales them to the frame.
 */
import type { Realm } from '../shared/atlas';

export type FrameId = 'land' | 'port';
export interface Pt { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
export type Side = 'r' | 'l';

export interface FrameSpec {
  id: FrameId;
  W: number;
  H: number;
  /** radius of "now" (the end of the newest year) and units per year */
  R0: number;
  S: number;
  /** how far past its ring a bridge with pull 1 is drawn toward its second realm */
  reach: number;
  cores: Record<Realm, Pt>;
  /** each realm's sign (its name, count and door), centred on the name */
  signs: Record<Realm, Pt>;
  /** the sign's size in chart units, at the narrowest screen the chart is drawn for */
  signSize: Record<Realm, { w: number; h: number; nameH: number }>;
  /** bearing in degrees (y down, 0 = east, 90 = south) of each district, or `<realm>:*` */
  bearings: Record<string, number>;
  /** marker half-size, per realm, and the clear gap kept round every body */
  radius: Record<Realm, number>;
  gap: number;
  /** a title's estimate: units per character, the widest line, the line height */
  label: { unit: number; maxW: number; lineH: number } | null;
  /** corners the bodies keep out of: the legend */
  keepOut: Rect[];
  margin: number;
}

export const FRAMES: Record<FrameId, FrameSpec> = {
  land: {
    id: 'land',
    W: 1600,
    H: 900,
    R0: 74,
    S: 64,
    reach: 60,
    // five wells: Art west, Models north, Code north-east, Games south, Writing south-east
    cores: { art: { x: 470, y: 470 }, games: { x: 820, y: 660 }, code: { x: 1290, y: 270 }, models: { x: 760, y: 180 }, writing: { x: 1370, y: 765 } },
    // the models are all of one year: their well sits left of the sign, so the bodies clear it
    signs: { art: { x: 470, y: 440 }, games: { x: 840, y: 635 }, code: { x: 1290, y: 242 }, models: { x: 905, y: 160 }, writing: { x: 1370, y: 742 } },
    signSize: {
      art: { w: 250, h: 190, nameH: 96 },
      games: { w: 250, h: 150, nameH: 54 },
      code: { w: 260, h: 176, nameH: 74 },
      models: { w: 260, h: 150, nameH: 54 },
      writing: { w: 280, h: 150, nameH: 54 },
    },
    bearings: {
      'art:Sketches': -60,
      'art:Video': 150,
      'art:Shaders': -150,
      'games:*': 165,
      'code:DSPy': -150,
      'code:*': -20,
      'models:*': -125,
      'writing:*': -170,
    },
    // a little more than the markers' half-size: on a short screen they keep their minimum size
    radius: { art: 39, games: 37, code: 36, models: 36, writing: 35 },
    gap: 16,
    // titles at 16px: about 8.6 units a character at the narrowest landscape screen
    label: { unit: 8.6, maxW: 220, lineH: 22 },
    keepOut: [{ x: 0, y: 625, w: 460, h: 275 }],
    margin: 24,
  },
  port: {
    id: 'port',
    W: 400,
    H: 980,
    R0: 46,
    S: 25,
    reach: 22,
    // five bands down the phone, zig-zag: each realm's sign to one side, its well and works on the
    // open side, so no title runs under another realm's door
    cores: { art: { x: 200, y: 170 }, games: { x: 255, y: 405 }, models: { x: 150, y: 585 }, code: { x: 250, y: 755 }, writing: { x: 150, y: 905 } },
    // on a phone a sign stacks: name, count, door
    signs: { art: { x: 200, y: 145 }, games: { x: 105, y: 385 }, models: { x: 300, y: 565 }, code: { x: 105, y: 733 }, writing: { x: 295, y: 872 } },
    // heights at the smallest phone's scale (0.85px per unit): name, count, door
    signSize: {
      art: { w: 150, h: 140, nameH: 52 },
      games: { w: 170, h: 116, nameH: 28 },
      code: { w: 170, h: 116, nameH: 28 },
      models: { w: 170, h: 116, nameH: 28 },
      writing: { w: 184, h: 116, nameH: 28 },
    },
    bearings: {
      'art:Sketches': -40,
      'art:Video': 140,
      'art:Shaders': -140,
      'games:*': 0,
      'code:DSPy': 0,
      'code:*': 0,
      'models:*': 180,
      'writing:*': 180,
    },
    radius: { art: 22, games: 21, code: 21, models: 21, writing: 21 },
    gap: 6,
    label: null,
    keepOut: [],
    margin: 16,
  },
};

export interface BodyIn {
  slug: string;
  realm: Realm;
  /** the district's name, if the work is in one */
  district?: string;
  /** years between the work and the end of the newest year */
  age: number;
  bridge?: { toward: Realm; pull: number };
  /** realms of thread partners outside this work's own realm */
  partnerRealms: Realm[];
  /** the length of the title the map shows */
  chars: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const bearingTo = (a: Pt, b: Pt) => Math.atan2(b.y - a.y, b.x - a.x);

/** a realm's sign: its name centred on the sign point, the count and door below */
export function signRect(f: FrameSpec, realm: Realm): Rect {
  const s = f.signSize[realm];
  const c = f.signs[realm];
  return { x: c.x - s.w / 2, y: c.y - s.nameH / 2, w: s.w, h: s.h };
}

/** the radius a body wants: its age on the ring scale, a bridge pushed out by its pull */
function wantRadius(b: BodyIn, f: FrameSpec) {
  return f.R0 + f.S * b.age + (b.bridge ? b.bridge.pull * f.reach : 0);
}

/** the bearing a body wants: a bridge faces its second realm; a thread turns toward its partner */
function wantBearing(b: BodyIn, f: FrameSpec) {
  const home = f.cores[b.realm];
  const sector = rad(f.bearings[`${b.realm}:${b.district ?? '*'}`] ?? f.bearings[`${b.realm}:*`] ?? 0);
  if (b.bridge) return bearingTo(home, f.cores[b.bridge.toward]);
  if (b.partnerRealms.length) {
    const to = bearingTo(home, f.cores[b.partnerRealms[0]]);
    return sector + wrap(to - sector) * 0.6;
  }
  return sector;
}

/** a title's box beside its marker, from the estimate (chart units) */
export function labelSize(f: FrameSpec, chars: number) {
  if (!f.label) return { w: 0, h: 0 };
  const full = chars * f.label.unit;
  const lines = Math.ceil(full / f.label.maxW);
  return { w: Math.min(full, f.label.maxW), h: lines * f.label.lineH };
}

interface Box { x0: number; y0: number; x1: number; y1: number }

/** a body with its title: the marker's square, and the title on the side away from its core */
function composite(f: FrameSpec, p: Pt, rho: number, lab: { w: number; h: number }, side: Side): Box {
  const b = { x0: p.x - rho, y0: p.y - rho, x1: p.x + rho, y1: p.y + rho };
  if (!lab.w) return b;
  const gap = 8;
  if (side === 'r') b.x1 = p.x + rho + gap + lab.w;
  else b.x0 = p.x - rho - gap - lab.w;
  b.y0 = Math.min(b.y0, p.y - lab.h / 2);
  b.y1 = Math.max(b.y1, p.y + lab.h / 2);
  return b;
}

/** Settle every body. Returns positions in chart units and the side each title starts on. */
export function settle(bodies: BodyIn[], f: FrameSpec): { pos: Map<string, Pt>; side: Map<string, Side> } {
  const want = bodies.map((b) => ({ r: wantRadius(b, f), t: wantBearing(b, f) }));
  const rho = bodies.map((b) => f.radius[b.realm]);
  const lab = bodies.map((b) => labelSize(f, b.chars));
  const obstacles = [...f.keepOut, ...(Object.keys(f.cores) as Realm[]).map((r) => signRect(f, r))].map(
    (r): Box => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h }),
  );

  // start: members of one sector fanned out side by side, in catalogue order (newest first)
  const fan = new Map<string, number>();
  const P: Pt[] = bodies.map((b, i) => {
    const key = `${b.realm}:${b.district ?? '*'}:${b.bridge ? 'b' : ''}`;
    const k = fan.get(key) ?? 0;
    fan.set(key, k + 1);
    const step = (2 * rho[i] + f.gap) / Math.max(want[i].r, 1);
    const off = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * step;
    const c = f.cores[b.realm];
    const t = want[i].t + off;
    return { x: c.x + want[i].r * Math.cos(t), y: c.y + want[i].r * Math.sin(t) };
  });
  const sideOf = (i: number): Side => (P[i].x >= f.cores[bodies[i].realm].x ? 'r' : 'l');

  const ITER = 480;
  for (let it = 0; it < ITER; it++) {
    const cool = 1 - it / ITER;
    // each body leans toward its ring and its bearing
    bodies.forEach((b, i) => {
      const c = f.cores[b.realm];
      const p = P[i];
      const r = Math.hypot(p.x - c.x, p.y - c.y) || 1;
      const t = Math.atan2(p.y - c.y, p.x - c.x);
      const nr = r + (want[i].r - r) * 0.3;
      const nt = t + wrap(want[i].t - t) * 0.03 * cool;
      p.x = c.x + nr * Math.cos(nt);
      p.y = c.y + nr * Math.sin(nt);
    });
    // and shoulders its neighbours apart, a body and its title together
    for (let pass = 0; pass < 2; pass++) {
      const B = bodies.map((_, i) => composite(f, P[i], rho[i], lab[i], sideOf(i)));
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = B[i], b = B[j];
          const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + f.gap;
          const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + f.gap;
          if (ox <= 0 || oy <= 0) continue;
          // apart along the shorter overlap, half each
          if (ox < oy) {
            const d = (P[i].x <= P[j].x ? -1 : 1) * ox / 2;
            P[i].x += d; P[j].x -= d;
          } else {
            const d = (P[i].y <= P[j].y ? -1 : 1) * oy / 2;
            P[i].y += d; P[j].y -= d;
          }
        }
      }
      bodies.forEach((_, i) => {
        for (const o of obstacles) {
          const b = composite(f, P[i], rho[i], lab[i], sideOf(i));
          const ox = Math.min(b.x1, o.x1) - Math.max(b.x0, o.x0) + f.gap;
          const oy = Math.min(b.y1, o.y1) - Math.max(b.y0, o.y0) + f.gap;
          if (ox <= 0 || oy <= 0) continue;
          const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
          if (ox < oy) P[i].x += cx < (o.x0 + o.x1) / 2 ? -ox : ox;
          else P[i].y += cy < (o.y0 + o.y1) / 2 ? -oy : oy;
        }
        const b = composite(f, P[i], rho[i], lab[i], sideOf(i));
        if (b.x0 < f.margin) P[i].x += f.margin - b.x0;
        if (b.x1 > f.W - f.margin) P[i].x -= b.x1 - (f.W - f.margin);
        if (b.y0 < f.margin) P[i].y += f.margin - b.y0;
        if (b.y1 > f.H - f.margin) P[i].y -= b.y1 - (f.H - f.margin);
      });
    }
  }
  return {
    pos: new Map(bodies.map((b, i) => [b.slug, { x: round(P[i].x), y: round(P[i].y) }])),
    side: new Map(bodies.map((b, i) => [b.slug, sideOf(i)])),
  };
}

const round = (v: number) => Math.round(v * 10) / 10;
const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** a year band's label sits halfway between two rings */
export const bandRadius = (f: FrameSpec, k: number) => f.R0 + f.S * (k - 0.5);

/**
 * The emptiest bearing around a core: where its year labels (one per band, k = 1..K) can run
 * outward clear of every body and title, every sign, the cartouche, the legend and the edge.
 */
export function quietBearing(f: FrameSpec, realm: Realm, K: number, all: Pt[], stack = false): { t: number; clear: boolean } {
  const c = f.cores[realm];
  const signs = (Object.keys(f.cores) as Realm[]).map((r) => signRect(f, r));
  const rects = [...signs, ...f.keepOut];
  const inside = (p: Pt, r: Rect, pad: number) => p.x > r.x - pad && p.x < r.x + r.w + pad && p.y > r.y - pad && p.y < r.y + r.h + pad;
  let best = 0, bestScore = -Infinity, bestClear = 0;
  for (let deg = -180; deg < 180; deg += 3) {
    const t = rad(deg);
    if (stack && Math.abs(Math.sin(t)) < 0.7) continue;
    let score = Infinity;
    let least = Infinity;
    for (let k = 1; k <= K; k++) {
      const rr = bandRadius(f, k);
      const p = { x: c.x + rr * Math.cos(t), y: c.y + rr * Math.sin(t) };
      const clear = Math.min(...all.map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
      let s = clear;
      least = Math.min(least, clear);
      if (rects.some((r) => inside(p, r, f.S * 0.25))) s -= 400;
      if (p.x < f.margin || p.x > f.W - f.margin || p.y < f.margin || p.y > f.H - f.margin) s -= 400;
      score = Math.min(score, s);
    }
    score += (stack ? Math.abs(Math.sin(t)) * 1.2 : Math.abs(Math.cos(t)) * 0.3) * f.S;
    if (score > bestScore) { bestScore = score; best = t; bestClear = score < 0 ? 0 : least; }
  }
  const need = Math.max(...Object.values(f.radius)) * 0.8 + f.gap;
  return { t: round3(best), clear: bestClear >= need };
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
