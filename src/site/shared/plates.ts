/**
 * Bitmap Folio imaging. Everything here prints in two tones only: iron-gall ink and paper.
 *  - atkinson(): a picture cut to 1 bit by Atkinson's error diffusion (adapted from Stack)
 *  - hatch(): a plate with no picture, engraved in its kind's hatching over a tonal field,
 *    so the lines swell toward the plate's edges and thin out behind the cartouche
 *  - ramp(): ordered-dither thresholds with a direction, used by every dissolve
 */

export const BIT = 2;

/** iron-gall ink and laid paper as packed ABGR words for ImageData */
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const pack = ([r, g, b]: number[]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
export const INK_RGB = rgb('#2f1f15');
export const PAPER_RGB = rgb('#f7f0e4');
export const INK_PX = pack(INK_RGB);
export const PAPER_PX = pack(PAPER_RGB);

/** 8x8 Bayer matrix, values 0..63 */
const M = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
export const bayer = (x: number, y: number) => M[(y & 7) * 8 + (x & 7)];

/**
 * Thresholds 0..64 for a dissolve that travels across the box: half Bayer, half position,
 * so the front is itself a dithered band. 'left' starts at the right edge and moves left.
 */
export function ramp(w: number, h: number, dir: 'left' | 'right' | 'up'): Uint8Array {
  const t = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pos =
        dir === 'left' ? 1 - x / Math.max(1, w - 1)
        : dir === 'right' ? x / Math.max(1, w - 1)
        : 1 - y / Math.max(1, h - 1);
      t[y * w + x] = Math.round(bayer(x, y) * 0.45 + pos * 64 * 0.55);
    }
  }
  return t;
}

/** a small, stable hash: the same slug always engraves the same plate */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rand2(seed: number, x: number, y: number): number {
  let h = Math.imul(seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263), 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Fit a picture to bw x bh (cover-cropped, or for a chart or table contained on paper),
 * stretch its levels, and Atkinson-dither it into ink and paper.
 */
/** `at` places the picture as CSS object-position does: [x, y] as fractions, centred by default */
export function atkinson(im: HTMLImageElement, bw: number, bh: number, fit: 'cover' | 'contain' = 'cover', at: [number, number] = [0.5, 0.5]): ImageData {
  const c = document.createElement('canvas');
  c.width = bw;
  c.height = bh;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, bw, bh);
  const s = (fit === 'cover' ? Math.max : Math.min)(bw / im.naturalWidth, bh / im.naturalHeight);
  const dw = im.naturalWidth * s;
  const dh = im.naturalHeight * s;
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, (bw - dw) * at[0], (bh - dh) * at[1], dw, dh);
  const id = g.getImageData(0, 0, bw, bh);
  const p = id.data;
  const n = bw * bh;
  const L = new Float32Array(n);
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    const v = 0.2126 * p[i * 4] + 0.7152 * p[i * 4 + 1] + 0.0722 * p[i * 4 + 2];
    L[i] = v;
    hist[v | 0]++;
  }
  // levels: the 1st..99th percentile onto the full range, so dark plates keep their detail
  let lo = 0;
  let hi = 255;
  for (let a = 0, k = 0; k < 256; k++) if ((a += hist[k]) > n * 0.01) { lo = k; break; }
  for (let a = 0, k = 255; k >= 0; k--) if ((a += hist[k]) > n * 0.01) { hi = k; break; }
  const span = Math.max(24, hi - lo);
  for (let i = 0; i < n; i++) L[i] = ((L[i] - lo) / span) * 255;

  const out = new Uint32Array(p.buffer);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const i = y * bw + x;
      const old = L[i];
      const nv = old < 128 ? 0 : 255;
      const e = (old - nv) / 8;
      if (x + 1 < bw) L[i + 1] += e;
      if (x + 2 < bw) L[i + 2] += e;
      if (y + 1 < bh) {
        if (x > 0) L[i + bw - 1] += e;
        L[i + bw] += e;
        if (x + 1 < bw) L[i + bw + 1] += e;
      }
      if (y + 2 < bh) L[i + 2 * bw] += e;
      out[i] = nv ? PAPER_PX : INK_PX;
    }
  }
  return id;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const frac = (v: number) => v - Math.floor(v);

/**
 * Engrave a plate with no picture. tone(x, y) is the darkness the engraver wants there:
 * a vignette, dark at the plate's edges and pale in the middle where the cartouche sits,
 * lit from the upper left, with a slow swell of its own so no two plates are alike.
 */
export function hatch(kind: string, slug: string, bw: number, bh: number): ImageData {
  const id = new ImageData(bw, bh);
  const out = new Uint32Array(id.data.buffer);
  const seed = hash(slug);
  const ph = (seed % 6283) / 1000;
  const ph2 = ((seed >>> 8) % 6283) / 1000;
  const aspect = bw / bh;

  const tone = (x: number, y: number) => {
    const dx = (x / (bw - 1)) * 2 - 1;
    const dy = (y / (bh - 1)) * 2 - 1;
    const r = Math.sqrt(dx * dx * 0.82 + dy * dy * 1.05);
    const swell = Math.sin(dx * 2.3 + ph) * Math.cos(dy * 1.9 - ph2) * 0.07;
    const t = 0.06 + 0.66 * smooth(0.32, 1.22, r) + 0.09 * (dx * 0.55 + dy * 0.45) + swell;
    return Math.min(0.9, Math.max(0, t));
  };

  const set = (i: number, ink: boolean) => (out[i] = ink ? INK_PX : PAPER_PX);

  if (kind === 'shader') {
    // stipple: error diffusion of the tone with a little grain, so the dots fall like a burin's
    const L = new Float32Array(bw * bh);
    for (let y = 0; y < bh; y++)
      for (let x = 0; x < bw; x++) L[y * bw + x] = 255 * (1 - tone(x, y) * 0.78) + (rand2(seed, x, y) - 0.5) * 70;
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const i = y * bw + x;
        const nv = L[i] < 128 ? 0 : 255;
        const e = (L[i] - nv) / 8;
        if (x + 1 < bw) L[i + 1] += e;
        if (x + 2 < bw) L[i + 2] += e;
        if (y + 1 < bh) {
          if (x > 0) L[i + bw - 1] += e;
          L[i + bw] += e;
          if (x + 1 < bw) L[i + bw + 1] += e;
        }
        if (y + 2 < bh) L[i + 2 * bw] += e;
        set(i, nv === 0);
      }
    }
    return id;
  }

  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const i = y * bw + x;
      const t = tone(x, y);
      let ink = false;
      switch (kind) {
        case 'video': {
          // parallel lines that swell with the tone and ride a slow wave, like a scanned signal
          const yy = y + 2.2 * Math.sin(x * 0.04 + ph) + 1.2 * Math.sin(x * 0.011 * aspect + ph2);
          ink = frac(yy / 4) < t * 0.86;
          break;
        }
        case 'sketch': {
          // one diagonal hatch, the stroke thickening in shadow
          ink = frac((x + y) / 4) < t * 0.88;
          break;
        }
        case 'game': {
          // cross-hatch: the second set of lines is laid only where the plate goes dark
          const a = frac((x + y) / 5) < Math.min(0.42, t * 0.75);
          const b = frac((x - y + 4096) / 5) < Math.max(0, (t - 0.3) * 0.9);
          ink = a || b;
          break;
        }
        case 'model': {
          // a halftone screen: a matrix of dots, each swelling with the tone, every other row offset
          const P = 6;
          const row = Math.floor(y / P);
          const cx = ((x + (row % 2) * (P / 2)) % P) - (P - 1) / 2;
          const cy = (y % P) - (P - 1) / 2;
          ink = cx * cx + cy * cy < (0.4 + t * 3.1) ** 2;
          break;
        }
        case 'package': {
          // a lozenge diaper: a fine lattice, a diamond in each cell that grows with the tone
          const P = 10;
          const a = (x + y) % P;
          const b = (((x - y) % P) + P) % P;
          const lattice = a === 0 || b === 0;
          const d = Math.max(Math.abs(a - P / 2), Math.abs(b - P / 2));
          ink = lattice || d < t * 4.6 - 0.6;
          break;
        }
        case 'code': {
          // ruled lines broken like a listing: indents, tokens, blank lines
          const row = Math.floor(y / 4);
          const k = y % 4;
          if (k > (t > 0.42 ? 1 : 0)) break;
          const r = rand2(seed, 7, row);
          if (r < 0.12) break; // a blank line
          const indent = 3 + Math.floor(rand2(seed, 11, row) * 4) * 4;
          const len = Math.floor(bw * (0.35 + rand2(seed, 13, row) * 0.6));
          if (x < indent || x > indent + len) break;
          const tok = Math.floor((x - indent) / 7);
          const gap = (x - indent) % 7 >= 5 && rand2(seed, row, tok) < 0.45;
          ink = !gap;
          break;
        }
        case 'writing': {
          // laid paper held to the light: chain lines, and the fine laid lines between them
          const chain = x % 16 === 0;
          const laid = y % 3 === 0 && rand2(seed, x, y) < 0.1 + t * 0.72;
          const shade = y % 3 === 1 && rand2(seed, y, x) < (t - 0.55) * 1.2;
          ink = chain || laid || shade;
          break;
        }
        default:
          ink = frac((x + y) / 4) < t;
      }
      set(i, ink);
    }
  }
  return id;
}
