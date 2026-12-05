/**
 * Every work as a leaf of the atlas: what its plate is (a picture, a listing, a formula or a
 * cartouche), which realm and district it lives in, and its bridges and threads to the others.
 * Built at build time from the catalogue, listings.ts, figures/ and atlas.ts; nothing invented.
 */
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { getCatalogue, formatDate, sourceLine, KIND_LABEL, type Kind } from '../../lib/catalogue';
import { LISTINGS, FIGURES } from './listings';
import { REALMS, REALM_OF, DISTRICTS, BRIDGES, THREADS, type Realm } from './atlas';
import { machineDate } from './text';
import { LIVE, type Live } from './live';

export type { Live };

export type PlateMode = 'picture' | 'listing' | 'formula' | 'cartouche';

export interface Link {
  slug: string;
  title: string;
  realm: Realm;
  realmName: string;
  href: string;
}

export interface Leaf {
  slug: string;
  title: string;
  kind: Kind;
  kindOne: string;
  realm: Realm;
  year: number;
  date: string;
  iso: string;
  summary: string;
  medium: string;
  srcText: string;
  href?: string;
  newest: boolean;
  mode: PlateMode;
  /** server only: the picture's source for <Image> */
  meta?: ImageMetadata;
  /** the picture at 1280px, for the viewer */
  img?: string;
  alt: string;
  fit: 'cover' | 'contain';
  /** provenance of a listing or figure, e.g. "github.com/Archelunch/dspy-repl · README" */
  from?: string;
  code?: string;
  lang?: string;
  repo?: string;
  pypi?: string;
  /** a model's Hugging Face "owner/name" */
  hf?: string;
  /** short facts, as a game's box prints them */
  facts: { k: string; v: string }[];
  /** every link the entry names, in its order */
  links: { label: string; href: string }[];
  /** the install line, when the work is installed with pip */
  install?: string;
  /** a second home in another realm */
  bridge?: Link;
  /** works this one is about, or that are about it */
  threads: Link[];
  /** it runs live: in the viewer on request (embed), or at its home (href) */
  live?: Live;
  /** a picture's own width / height */
  ratio?: number;
  /** its title is a machine's name (a package, a repository or a model), set in Plex */
  machine: boolean;
}

const figureFiles = import.meta.glob<{ default: ImageMetadata }>('./figures/*.png', { eager: true });
const figureOf = (file: string) => figureFiles[`./figures/${file}`]?.default;
/** a chart is shown whole on its plate; a table may be cut by the plate mark like any picture */
const WHOLE = new Set(['creative-optimisation.png']);

/** typography, not copy: straight quotes become curly at render time */
const smart = (s: string) => s.replace(/"([^"]*)"/g, '“$1”').replace(/'/g, '’');

export const realmName = (r: Realm) => REALMS.find((x) => x.id === r)!.name;
export const realmHref = (r: Realm, slug?: string) => `/${r}/${slug ? `#${slug}` : ''}`;

let cache: Promise<Leaf[]> | undefined;

/** All works as leaves, newest first. */
export function getLeaves(): Promise<Leaf[]> {
  cache ??= (async () => {
    const works = await getCatalogue();
    const realmOf = new Map(works.map((w) => [w.slug, REALM_OF[w.entry.data.kind]]));
    const titleOf = new Map(works.map((w) => [w.slug, w.entry.data.title]));
    const link = (slug: string, realm = realmOf.get(slug)!): Link => ({
      slug,
      title: smart(titleOf.get(slug)!),
      realm,
      realmName: realmName(realm),
      href: realmHref(realmOf.get(slug)!, slug),
    });

    return Promise.all(
      works.map(async (w): Promise<Leaf> => {
        const d = w.entry.data;
        const src = sourceLine(w.entry);
        const fig = FIGURES[w.slug];
        const meta: ImageMetadata | undefined = d.image ?? (fig ? figureOf(fig.file) : undefined);
        const listing = LISTINGS[w.slug];
        const mode: PlateMode = meta ? 'picture' : listing ? (listing.code.includes('\n') ? 'listing' : 'formula') : 'cartouche';
        const realm = REALM_OF[d.kind];
        const bridge = BRIDGES.find((b) => b.slug === w.slug);
        const threads = THREADS.flatMap((t) => (t.a === w.slug ? [t.b] : t.b === w.slug ? [t.a] : [])).map((s) => link(s));
        return {
          slug: w.slug,
          title: smart(d.title),
          kind: d.kind,
          kindOne: KIND_LABEL[d.kind].one,
          realm,
          year: w.year,
          date: formatDate(w.entry, true),
          iso: machineDate(d.date, d.dateApprox),
          summary: smart(d.summary),
          medium: d.medium,
          srcText: src.text,
          href: src.href ?? d.links[0]?.href,
          newest: w.newest,
          mode,
          meta,
          img: meta ? (await getImage({ src: meta, width: 1280, format: 'webp', quality: 84 })).src : undefined,
          alt: d.alt ?? fig?.alt ?? '',
          fit: fig && WHOLE.has(fig.file) ? 'contain' : 'cover',
          from: fig?.from ?? listing?.from,
          code: listing?.code,
          lang: listing?.lang,
          repo: d.repo,
          pypi: d.pypi,
          hf: d.hf,
          facts: d.facts,
          links: d.links,
          install: d.source?.startsWith('pip install ') ? d.source : undefined,
          bridge: bridge ? { ...link(w.slug, bridge.toward), href: realmHref(bridge.toward, w.slug) } : undefined,
          threads,
          live: LIVE[w.slug],
          ratio: meta ? meta.width / meta.height : undefined,
          machine: (REALM_OF[d.kind] === 'code' || REALM_OF[d.kind] === 'models') && /^[a-z0-9]+(?:[-_.][a-z0-9]+)*$/i.test(d.title),
        };
      }),
    );
  })();
  return cache;
}

/** A realm's works in its districts, in the order atlas.ts names them, newest first within each. */
export function districtsOf(realm: Realm, leaves: Leaf[], rest = 'Other experiments') {
  const mine = leaves.filter((l) => l.realm === realm);
  const out: { name: string; items: Leaf[] }[] = [];
  const placed = new Set<string>();
  for (const d of DISTRICTS.filter((x) => x.realm === realm)) {
    const items = mine.filter((l) => !placed.has(l.slug) && (d.kinds?.includes(l.kind) || d.slugs?.includes(l.slug)));
    items.forEach((l) => placed.add(l.slug));
    if (items.length) out.push({ name: d.name, items });
  }
  const left = mine.filter((l) => !placed.has(l.slug));
  if (left.length) out.push({ name: rest, items: left });
  return out;
}

/** What the browser needs to open a leaf in the viewer (no build-time objects). */
export function clientLeaf({ meta: _m, ...l }: Leaf) {
  return l;
}
