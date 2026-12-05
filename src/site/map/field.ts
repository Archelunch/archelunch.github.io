/**
 * The engraved field: the gravitational potential of the lab, cut as 1-bit equipotential
 * contours at 2px per bit, the way a copperplate map cuts its contour lines.
 *
 *  - phi = sum of M / sqrt(d^2 + e^2) over the realms (M = count of works) and a small mass per
 *    work, plus the pointer's test mass while it moves; distances are in chart units, so the
 *    picture is the same at every size
 *  - contours are drawn at equal steps of log(phi), about nine across the plate (the step is
 *    set from the field's own range, so the chart keeps open paper at every size); every
 *    fourth is an index contour, cut two bits wide
 *  - marching squares on a coarse grid (one sample every 3 bits), each segment cut with
 *    Bresenham into a bit buffer; the year rings, threads (dotted), bridges (dashed) and the
 *    leaders to titles that stand off (fine dots) go into the same buffer
 *  - a knockout mask clears the plate under lettering and markers, as an engraver leaves
 *    the copper bare around a name
 */

export interface Mass { x: number; y: number; m: number; e: number }
/** a year ring in chart units; `keep` says, point by point, whether the ring is drawn there (its realm's own ground) */
export interface Ring { x: number; y: number; r: number; keep?: (x: number, y: number) => boolean }
/** a line cut into the plate: pts are bit coordinates sampled about one bit apart */
export interface Cut { pts: Float32Array; tone: number; style: 'thread' | 'bridge' | 'leader' }
export interface Geo {
  /** plot size in bits (one bit = 2 css px) */
  bw: number;
  bh: number;
  /** frame origin in bits and bits per chart unit */
  ox: number;
  oy: number;
  k: number;
}

const G = 3; // a sample every 3 bits
const INDEX = 4;

export const NONE = 0;
export const INK = 1;
export const RUB = 2;

export class Engraving {
  geo!: Geo;
  gw = 0;
  gh = 0;
  base = new Float32Array(0);
  t = new Float32Array(0);
  bits = new Uint8Array(0);
  mask = new Uint8Array(0);
  /** bits of the year rings and the core marks, fixed per size */
  rings = new Int32Array(0);
  img!: ImageData;
  px = new Uint32Array(0);
  /** log of the ratio between one contour's potential and the next */
  q = Math.log(1.085);
  /** how many contour steps span the plate */
  levels = 9;

  constructor(public inkPx: number, public rubPx: number) {}

  /** set the size and the fixed masses; returns true when the buffers changed size */
  resize(geo: Geo, masses: Mass[], rings: Ring[], cores: { x: number; y: number }[] = []) {
    this.geo = geo;
    const { bw, bh } = geo;
    this.gw = Math.ceil(bw / G) + 1;
    this.gh = Math.ceil(bh / G) + 1;
    const n = this.gw * this.gh;
    this.base = new Float32Array(n);
    this.t = new Float32Array(n);
    this.bits = new Uint8Array(bw * bh);
    this.mask = new Uint8Array(bw * bh);
    this.img = new ImageData(bw, bh);
    this.px = new Uint32Array(this.img.data.buffer);
    for (let gy = 0; gy < this.gh; gy++) {
      const uy = (gy * G - geo.oy) / geo.k;
      for (let gx = 0; gx < this.gw; gx++) {
        const ux = (gx * G - geo.ox) / geo.k;
        let phi = 0;
        for (const s of masses) {
          const dx = ux - s.x, dy = uy - s.y;
          phi += s.m / Math.sqrt(dx * dx + dy * dy + s.e * s.e);
        }
        this.base[gy * this.gw + gx] = phi;
      }
    }
    // about nine levels between the quiet edge of the plate and the slopes of the wells
    const logs = Array.from(this.base, (v) => Math.log(v)).sort((a, b) => a - b);
    const lo = logs[Math.floor(logs.length * 0.04)], hi = logs[Math.floor(logs.length * 0.985)];
    this.q = Math.max(0.02, (hi - lo) / this.levels);
    this.cutRings(rings, cores);
  }

  /** the potential at a point in chart units, from the fixed masses and an optional extra */
  static phiAt(masses: Mass[], x: number, y: number) {
    let phi = 0;
    for (const s of masses) {
      const dx = x - s.x, dy = y - s.y;
      phi += s.m / Math.sqrt(dx * dx + dy * dy + s.e * s.e);
    }
    return phi;
  }

  /** dotted year rings: one bit inked, three bare, round as far as the realm's ground goes */
  private cutRings(rings: Ring[], cores: { x: number; y: number }[]) {
    const { ox, oy, k, bw, bh } = this.geo;
    const out: number[] = [];
    // each core: a solid boss three bits across, ringed one bit out, as a capital on a map
    for (const c of cores) {
      const cx = Math.round(ox + c.x * k), cy = Math.round(oy + c.y * k);
      for (let y = -4; y <= 4; y++)
        for (let x = -4; x <= 4; x++) {
          const d = Math.hypot(x, y);
          if ((d <= 1.6 || (d > 2.9 && d <= 4.1)) && cx + x >= 0 && cy + y >= 0 && cx + x < bw && cy + y < bh) out.push((cy + y) * bw + cx + x);
        }
    }
    for (const ring of rings) {
      const cx = ox + ring.x * k, cy = oy + ring.y * k, r = ring.r * k;
      const steps = Math.max(24, Math.round((2 * Math.PI * r) / 4));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const x = Math.round(cx + r * Math.cos(a)), y = Math.round(cy + r * Math.sin(a));
        if (ring.keep && !ring.keep(ring.x + ring.r * Math.cos(a), ring.y + ring.r * Math.sin(a))) continue;
        if (x >= 0 && y >= 0 && x < bw && y < bh) out.push(y * bw + x);
      }
    }
    this.rings = Int32Array.from(out);
  }

  clearMask() {
    this.mask.fill(0);
  }

  /** bare the plate inside a rectangle given in bits */
  knockRect(x0: number, y0: number, x1: number, y1: number) {
    const { bw, bh } = this.geo;
    const ax = Math.max(0, Math.floor(x0)), bx = Math.min(bw, Math.ceil(x1));
    const ay = Math.max(0, Math.floor(y0)), by = Math.min(bh, Math.ceil(y1));
    for (let y = ay; y < by; y++) this.mask.fill(1, y * bw + ax, y * bw + bx);
  }

  /** bare the plate inside a disc given in bits */
  knockDisc(cx: number, cy: number, r: number) {
    const { bw, bh } = this.geo;
    const ay = Math.max(0, Math.floor(cy - r)), by = Math.min(bh - 1, Math.ceil(cy + r));
    for (let y = ay; y <= by; y++) {
      const h = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)));
      const ax = Math.max(0, Math.floor(cx - h)), bx = Math.min(bw, Math.ceil(cx + h));
      if (bx > ax) this.mask.fill(1, y * bw + ax, y * bw + bx);
    }
  }

  /**
   * Cut the plate: the fixed field plus a test mass (in chart units; m = 0 for none),
   * then the rings and the threads. Returns the ImageData to put on the canvas.
   */
  cut(test: Mass | null, lines: Cut[]) {
    const { gw, gh, base, t, bits } = this;
    const { ox, oy, k } = this.geo;
    const n = gw * gh;
    const Q = this.q;
    if (test && test.m > 1e-4) {
      const e2 = test.e * test.e;
      for (let gy = 0; gy < gh; gy++) {
        const dy = (gy * G - oy) / k - test.y;
        const row = gy * gw;
        for (let gx = 0; gx < gw; gx++) {
          const dx = (gx * G - ox) / k - test.x;
          t[row + gx] = Math.log(base[row + gx] + test.m / Math.sqrt(dx * dx + dy * dy + e2)) / Q;
        }
      }
    } else {
      for (let i = 0; i < n; i++) t[i] = Math.log(base[i]) / Q;
    }
    bits.fill(0);
    this.contours();
    const rings = this.rings;
    for (let i = 0; i < rings.length; i++) bits[rings[i]] = INK;
    for (const l of lines) this.dots(l.pts, l.tone, l.style);
    return this.print();
  }

  private contours() {
    const { gw, gh, t } = this;
    for (let gy = 0; gy < gh - 1; gy++) {
      for (let gx = 0; gx < gw - 1; gx++) {
        const i = gy * gw + gx;
        const a = t[i], b = t[i + 1], c = t[i + gw + 1], d = t[i + gw];
        const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
        const k0 = Math.floor(lo) + 1, k1 = Math.floor(hi);
        for (let lv = k0; lv <= k1; lv++) this.cell(gx, gy, a, b, c, d, lv);
      }
    }
  }

  /** one cell of marching squares at one level; a b c d are tl tr br bl */
  private cell(gx: number, gy: number, a: number, b: number, c: number, d: number, lv: number) {
    const idx = (a >= lv ? 8 : 0) | (b >= lv ? 4 : 0) | (c >= lv ? 2 : 0) | (d >= lv ? 1 : 0);
    if (idx === 0 || idx === 15) return;
    const x = gx * G, y = gy * G;
    const f = (u: number, v: number) => (lv - u) / (v - u);
    // edge points: top a-b, right b-c, bottom d-c, left a-d
    const T = () => [x + G * f(a, b), y] as const;
    const R = () => [x + G, y + G * f(b, c)] as const;
    const B = () => [x + G * f(d, c), y + G] as const;
    const L = () => [x, y + G * f(a, d)] as const;
    const w = ((lv % INDEX) + INDEX) % INDEX === 0 ? 2 : 1;
    const seg = (p: readonly [number, number], q: readonly [number, number]) => this.line(p[0], p[1], q[0], q[1], w);
    switch (idx) {
      case 1: case 14: seg(L(), B()); break;
      case 2: case 13: seg(B(), R()); break;
      case 3: case 12: seg(L(), R()); break;
      case 4: case 11: seg(T(), R()); break;
      case 6: case 9: seg(T(), B()); break;
      case 7: case 8: seg(L(), T()); break;
      case 5: case 10: {
        const mid = (a + b + c + d) / 4 >= lv;
        if ((idx === 5) === mid) { seg(L(), T()); seg(B(), R()); }
        else { seg(T(), R()); seg(L(), B()); }
        break;
      }
    }
  }

  /** Bresenham, w bits wide (the second bit laid below and to the right) */
  private line(x0: number, y0: number, x1: number, y1: number, w: number) {
    const { bw, bh } = this.geo;
    const bits = this.bits;
    let ax = Math.round(x0), ay = Math.round(y0);
    const bx = Math.round(x1), by = Math.round(y1);
    const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay);
    const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (ax >= 0 && ay >= 0 && ax < bw && ay < bh) {
        bits[ay * bw + ax] = INK;
        if (w > 1) {
          if (ax + 1 < bw) bits[ay * bw + ax + 1] = INK;
          if (ay + 1 < bh) bits[(ay + 1) * bw + ax] = INK;
        }
      }
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ax += sx; }
      if (e2 <= dx) { err += dx; ay += sy; }
    }
  }

  /**
   * A line cut in one of three hands: a thread in two-bit dots (closer set when lit), a bridge in
   * dashes three bits long, a leader in single fine dots, as a map's leader runs to its name.
   */
  private dots(pts: Float32Array, tone: number, style: Cut['style']) {
    const { bw, bh } = this.geo;
    const bits = this.bits;
    const every = style === 'leader' ? 2 : style === 'bridge' ? 1 : tone === RUB ? 5 : 6;
    const size = style === 'leader' ? 1 : 2;
    let run = 0;
    let along = 0;
    for (let i = 0; i + 1 < pts.length; i += 2) {
      if (i > 0) {
        const d = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
        run += d;
        along += d;
      }
      if (i > 0 && run < every) continue;
      run = 0;
      // a dash: three bits on, three off
      if (style === 'bridge' && along % 6 >= 3) continue;
      const x = Math.round(pts[i]), y = Math.round(pts[i + 1]);
      for (let yy = y; yy < y + size; yy++)
        for (let xx = x; xx < x + size; xx++)
          if (xx >= 0 && yy >= 0 && xx < bw && yy < bh) bits[yy * bw + xx] = tone;
    }
  }

  private print() {
    const { bits, mask, px, inkPx, rubPx } = this;
    for (let i = 0; i < bits.length; i++) {
      const v = mask[i] ? 0 : bits[i];
      px[i] = v === INK ? inkPx : v === RUB ? rubPx : 0;
    }
    return this.img;
  }
}
