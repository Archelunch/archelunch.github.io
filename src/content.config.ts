import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * The lab log. One Markdown file per piece of work, whatever the medium.
 * File name = URL slug. Body is optional: notes for a shader, the full text for a post.
 */
export const KINDS = ['shader', 'video', 'sketch', 'game', 'model', 'package', 'code', 'writing'] as const;

const log = defineCollection({
  loader: glob({ base: './src/content/log', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      /** true when only the month or year is known; shown as such, never as a precise day */
      dateApprox: z.enum(['month', 'year']).optional(),
      kind: z.enum(KINDS),
      /** the medium line of the wall label, e.g. "GLSL fragment shader, real time" */
      medium: z.string(),
      summary: z.string(),
      image: image().optional(),
      alt: z.string().optional(),
      /** one real executable line, set on the label: an install command, a code excerpt, an ID */
      source: z.string().optional(),
      links: z.array(z.object({ label: z.string(), href: z.string().url() })).default([]),
      /** GitHub "owner/name"; star count is read at build time when reachable */
      repo: z.string().optional(),
      /** Hugging Face "owner/name" of a model; its repository name is the name it is shown by */
      hf: z.string().optional(),
      /** PyPI package name; version is read at build time when reachable */
      pypi: z.string().optional(),
      /** for mirrored writing: where the original lives */
      original: z.string().url().optional(),
      /** short facts printed on a game's box, as its own page states them: Platforms, Made with… */
      facts: z.array(z.object({ k: z.string(), v: z.string() })).default([]),
      draft: z.boolean().default(false),
    }),
});

export const collections = { log };
