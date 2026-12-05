/**
 * Bitmap Folio: the engraver's marks as 1-bit bitmaps.
 * Each kind of work has its hatching (stipple, parallel, diagonal, cross, lozenge,
 * ruled, laid), authored as '#' (ink) and '.' (paper) and turned into crisp SVG.
 * One bit is always drawn at 2 CSS px.
 */

export type Bitmap = string[];

/** The colours a plate is printed in: iron-gall ink on laid paper. Nothing else. */
export const INK = '#2f1f15';
export const PAPER = '#f7f0e4';
export const RUBRIC = '#bf3513';

/** One hatching per kind, as an engraver would choose it. */
export const HATCH: Record<string, { bits: Bitmap; name: string }> = {
  // shaders: stipple, tone from scattered points
  shader: {
    name: 'stipple',
    bits: ['#.....#.', '...#....', '.....#..', '.#......', '....#..#', '..#.....', '......#.', '...#....'],
  },
  // video: parallel horizontal lines, the scan of a frame
  video: { name: 'parallel hatch', bits: ['####', '....', '....'] },
  // sketches: a single diagonal hatch, the pen's stroke
  sketch: { name: 'diagonal hatch', bits: ['...#', '..#.', '.#..', '#...'] },
  // games: cross-hatch, two sets of lines over each other
  game: { name: 'cross-hatch', bits: ['#....#', '.#..#.', '..##..', '..##..', '.#..#.', '#....#'] },
  // models: a halftone screen, a matrix of weights
  model: { name: 'halftone screen', bits: ['##....', '##....', '......', '...##.', '...##.', '......'] },
  // packages: a lozenge diaper, a dot set in each diamond
  package: {
    name: 'lozenge',
    bits: ['#...#...', '.#.....#', '..#...#.', '...#.#..', '#...#...', '...#.#..', '..#...#.', '.#.....#'],
  },
  // code: ruled lines broken like a listing
  code: {
    name: 'ruled lines',
    bits: [
      '#####.####......',
      '................',
      '..#######.##....',
      '................',
      '..####.#####....',
      '................',
      '#######.........',
      '................',
    ],
  },
  // writing: the laid and chain lines of the paper itself
  writing: {
    name: 'laid and chain lines',
    bits: ['#...........', '#.#.#.#.#.#.', '#...........', '#...........'],
  },
};

/** The filter's groups borrow the hatching of their leading subject. */
HATCH.art = { name: 'stipple', bits: HATCH.shader.bits };

/** "All" is a sampler: the four group hatchings in the quarters of one square. */
function sampler(): Bitmap {
  const q = ['shader', 'game', 'code', 'writing'].map((k) => HATCH[k].bits);
  const tile = (b: Bitmap, x: number, y: number) => b[y % b.length][x % b[0].length];
  const out: string[] = [];
  for (let y = 0; y < 16; y++) {
    let row = '';
    for (let x = 0; x < 16; x++) {
      const i = (y < 8 ? 0 : 2) + (x < 8 ? 0 : 1);
      row += x === 8 || y === 8 ? '.' : tile(q[i], x, y);
    }
    out.push(row);
  }
  return out;
}
HATCH.all = { name: 'sampler', bits: sampler() };

/** Pixel marks, drawn one bit wide so they sit with the 2px rules. */
export const ICONS: Record<string, Bitmap> = {
  next: ['.....#...', '.....##..', '########.', '#########', '########.', '.....##..', '.....#...'],
  prev: ['...#.....', '..##.....', '.########', '#########', '.########', '..##.....', '...#.....'],
  out: ['..######', '......##', '.....#.#', '....#..#', '...#...#', '..#....#', '.#......', '#.......'],
  // a five-pointed star: GitHub stars
  star: [
    '....#....',
    '....#....',
    '...###...',
    '#########',
    '.#######.',
    '..#####..',
    '..##.##..',
    '.##...##.',
    '.#.....#.',
  ],
  // a point sending in rings: the work runs live
  live: [
    '..#.........#..',
    '.#...#...#...#.',
    '#...#.....#...#',
    '#...#..#..#...#',
    '#...#.....#...#',
    '.#...#...#...#.',
    '..#.........#..',
  ],
};

function path(bits: Bitmap): string {
  let d = '';
  bits.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] === '#') {
        const s = x;
        while (x < row.length && row[x] === '#') x++;
        d += `M${s} ${y}h${x - s}v1h${s - x}z`;
      } else x++;
    }
  });
  return d;
}

export function svg(bits: Bitmap, fill: string, ground?: string): string {
  const w = bits[0].length;
  const h = bits.length;
  const bg = ground ? `<rect width="${w}" height="${h}" fill="${ground}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${bg}<path fill="${fill}" d="${path(bits)}"/></svg>`;
}

const uri = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

/** A light halftone screen in ink, one bit in eight: what the page becomes behind an open viewer. */
const SCREEN: Bitmap = ['#...', '....', '..#.', '....'];

/**
 * .h-shader etc. set --hatch (ink on paper) and the tile size in bits. The viewer's backdrop
 * gets its screen directly: ::backdrop does not inherit custom properties everywhere.
 */
export function hatchCss(): string {
  const vars: string[] = [];
  const classes: string[] = [`.viewer::backdrop{background-image:${uri(svg(SCREEN, INK))};}`];
  for (const [k, { bits }] of Object.entries(HATCH)) {
    vars.push(`--hatch-${k}:${uri(svg(bits, INK, PAPER))};`);
    classes.push(`.h-${k}{--hatch:var(--hatch-${k});--hw:${bits[0].length};--hh:${bits.length};}`);
  }
  return `:root{${vars.join('')}}${classes.join('')}`;
}

export function icon(name: keyof typeof ICONS, scale = 2) {
  const bits = ICONS[name];
  return { vw: bits[0].length, vh: bits.length, w: bits[0].length * scale, h: bits.length * scale, d: path(bits) };
}
