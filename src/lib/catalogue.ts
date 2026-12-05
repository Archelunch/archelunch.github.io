import { getCollection, type CollectionEntry } from 'astro:content';

export type Kind = CollectionEntry<'log'>['data']['kind'];

/** Plan lanes, top to bottom, and their labels. */
export const KIND_ORDER: Kind[] = ['shader', 'video', 'sketch', 'game', 'model', 'package', 'code', 'writing'];

export const KIND_LABEL: Record<Kind, { one: string; many: string }> = {
  shader: { one: 'Shader', many: 'Shaders' },
  video: { one: 'Video', many: 'Video' },
  sketch: { one: 'Sketch', many: 'Sketches' },
  game: { one: 'Game', many: 'Games' },
  model: { one: 'Model', many: 'Models' },
  package: { one: 'Package', many: 'Packages' },
  code: { one: 'Code', many: 'Code' },
  writing: { one: 'Writing', many: 'Writing' },
};

/** Filter groups accepted in ?kind= (art keeps the old /art.html page meaningful). */
export const KIND_GROUPS: Record<string, Kind[]> = {
  art: ['shader', 'video', 'sketch'],
};

export interface Work {
  entry: CollectionEntry<'log'>;
  slug: string;
  /** catalogue number: year of the work, then its order within that year, e.g. 2026.04 */
  no: string;
  year: number;
  /** date used for ordering and placement; approximate dates sit mid-period */
  placed: Date;
  newest: boolean;
}

function placedDate(e: CollectionEntry<'log'>): Date {
  const d = e.data.date;
  if (e.data.dateApprox === 'year') return new Date(Date.UTC(d.getUTCFullYear(), 6, 1));
  if (e.data.dateApprox === 'month') return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 15));
  return d;
}

let cache: Promise<Work[]> | undefined;

/** All published works, newest first, numbered. */
export function getCatalogue(): Promise<Work[]> {
  cache ??= (async () => {
    const entries = (await getCollection('log')).filter((e) => !e.data.draft);
    const ascending = entries
      .map((entry) => ({ entry, placed: placedDate(entry) }))
      .sort((a, b) => a.placed.getTime() - b.placed.getTime() || a.entry.id.localeCompare(b.entry.id));

    const perYear = new Map<number, number>();
    const works: Work[] = ascending.map(({ entry, placed }) => {
      const year = placed.getUTCFullYear();
      const n = (perYear.get(year) ?? 0) + 1;
      perYear.set(year, n);
      return { entry, slug: entry.id, no: `${year}.${String(n).padStart(2, '0')}`, year, placed, newest: false };
    });
    if (works.length) works[works.length - 1].newest = true;
    return works.reverse();
  })();
  return cache;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));

/** Date as precisely as it is known, never more. */
export function formatDate(e: CollectionEntry<'log'>, short = false): string {
  const d = e.data.date;
  const y = d.getUTCFullYear();
  if (e.data.dateApprox === 'year') return String(y);
  const m = (short ? MON : MONTHS)[d.getUTCMonth()];
  if (e.data.dateApprox === 'month') return `${m} ${y}`;
  return short ? `${m} ${y}` : `${d.getUTCDate()} ${m} ${y}`;
}

const bare = (u: string) => u.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');

/** The one real source line a wall label carries: where the work itself lives. */
export function sourceLine(e: CollectionEntry<'log'>, opts: { short?: boolean } = {}): { text: string; href?: string } {
  const d = e.data;
  // on a compact label an essay names its publication; the full address is on its page
  if (d.original) return { text: opts.short ? bare(d.original).split('/')[0] : bare(d.original), href: d.original };
  if (d.source?.startsWith('git clone ')) {
    const text = d.source.slice('git clone '.length);
    return { text, href: `https://${text}` };
  }
  if (d.source?.startsWith('pip install ') && d.pypi) return { text: `pypi.org/project/${d.pypi}`, href: `https://pypi.org/project/${d.pypi}/` };
  if (d.source) return { text: d.source, href: d.links.find((l) => bare(l.href) === bare(`https://${d.source}`))?.href ?? d.links[0]?.href };
  if (d.repo) return { text: `github.com/${d.repo}`, href: `https://github.com/${d.repo}` };
  if (d.links[0]) return { text: bare(d.links[0].href), href: d.links[0].href };
  return { text: 'source not published' };
}

/** Segments of a URL or command that may only break after "/", "?", "&" or a space. */
export function breakable(text: string): string[] {
  return text.split(/(?<=[/?& ])/).filter(Boolean);
}

/** Group works by year, newest year first. */
export function byYear(works: Work[]): { year: number; works: Work[] }[] {
  const groups = new Map<number, Work[]>();
  for (const w of works) {
    if (!groups.has(w.year)) groups.set(w.year, []);
    groups.get(w.year)!.push(w);
  }
  return [...groups.entries()].sort((a, b) => b[0] - a[0]).map(([year, works]) => ({ year, works }));
}

export interface PlanMark {
  work: Work;
  /** 0..1 position along time */
  t: number;
  lane: number;
  /** 0, 1, 2…: how many earlier works in this lane crowd the same moment; nudged along time by one square each */
  stack: number;
}

/** Lay every work on the plan: time along one axis, medium along the other. */
export function planOf(works: Work[]) {
  const years = works.map((w) => w.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  const start = Date.UTC(first, 0, 1);
  const end = Date.UTC(last + 1, 0, 1);
  const span = end - start;
  const MIN_GAP = 0.04;

  const marks: PlanMark[] = [];
  for (const [lane, kind] of KIND_ORDER.entries()) {
    const inLane = works
      .filter((w) => w.entry.data.kind === kind)
      .sort((a, b) => a.placed.getTime() - b.placed.getTime());
    let prevT = -1;
    let run = 0;
    for (const work of inLane) {
      const t = (work.placed.getTime() - start) / span;
      run = t - prevT < MIN_GAP ? run + 1 : 0;
      prevT = t;
      marks.push({ work, t, lane, stack: run });
    }
  }
  const yearsList = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return { marks, years: yearsList, lanes: KIND_ORDER };
}
