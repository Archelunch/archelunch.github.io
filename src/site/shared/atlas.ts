/**
 * The lab as five realms: Art, Games, Code, Models and Writing. Every work belongs to one realm by its kind.
 * A few works are also pulled toward a second realm, and a few pairs are tied by a thread.
 * Every bridge and thread below is stated in the works' own summaries; nothing is guessed.
 */
import type { Kind } from '../../lib/catalogue';

export type Realm = 'art' | 'games' | 'code' | 'models' | 'writing';

export const REALMS: { id: Realm; name: string; blurb: string }[] = [
  { id: 'art', name: 'Art', blurb: 'Shaders, sketches and video.' },
  { id: 'games', name: 'Games', blurb: 'Things to play: a pixel-art puzzle-platformer, a narrative AI game in the browser, and a character generator for a tabletop RPG.' },
  { id: 'code', name: 'Code', blurb: 'Open-source experiments: Python packages and repositories, mostly around DSPy.' },
  { id: 'models', name: 'Models', blurb: 'Open-weight language models I work on at Egzakta AI Lab: the KVARK Sparkle fine-tunes, which reach their answers with fewer reasoning tokens.' },
  { id: 'writing', name: 'Writing', blurb: 'Essays and tutorials, first published on Substack.' },
];

export const REALM_OF: Record<Kind, Realm> = {
  shader: 'art',
  sketch: 'art',
  video: 'art',
  game: 'games',
  model: 'models',
  package: 'code',
  code: 'code',
  writing: 'writing',
};

/** Named districts inside a realm. Membership is by kind, or by a fact in the summary (DSPy). */
export const DISTRICTS: { realm: Realm; name: string; kinds?: Kind[]; slugs?: string[] }[] = [
  { realm: 'art', name: 'Shaders', kinds: ['shader'] },
  { realm: 'art', name: 'Sketches', kinds: ['sketch'] },
  { realm: 'art', name: 'Video', kinds: ['video'] },
  // every work whose summary or medium names DSPy
  { realm: 'code', name: 'DSPy', slugs: ['dspy-repl', 'dspy-toon', 'vibe-dspy', 'awesome-dspy-agents', 'creative-optimisation-tutorial', 'retro-refiner'] },
];

/** Works with a second home: pulled toward another realm at the given strength (0–1). */
export const BRIDGES: { slug: string; toward: Realm; pull: number; why: string }[] = [
  { slug: 'retro-refiner', toward: 'art', pull: 0.6, why: 'Code that refines image-generation prompts for pixel art (RetroDiffusion).' },
  { slug: 'fate-generator', toward: 'code', pull: 0.6, why: 'A tabletop character generator powered by DSPy.' },
];

/** Threads: pairs of works that are about each other, across or within realms. */
export const THREADS: { a: string; b: string; why: string }[] = [
  { a: 'creative-optimisation-tutorial', b: 'i-taught-a-small-llm-to-write-fiction', why: 'The tutorial is "the code behind the fiction-writing article".' },
  { a: 'dspy-repl', b: 'beyond-python-recursive-language-models', why: 'Both are about Recursive Language Models beyond Python: the essay compares Scheme, SQL and Haskell; dspy-repl ships Scheme, SQL and Haskell REPL engines for them.' },
  { a: 'image-weaving', b: 'smooth-weaving', why: '"The same weaving, slowed into smooth ribbons of colour."' },
];
