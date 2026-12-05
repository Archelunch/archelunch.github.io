#!/usr/bin/env node
// Add a work to the catalogue:  npm run new -- shader "Field of flowers"
// Writes src/content/log/<slug>.md with today's date; fill in the rest and push.
import { existsSync, writeFileSync } from 'node:fs';

const KINDS = ['shader', 'video', 'sketch', 'game', 'model', 'package', 'code', 'writing'];
const [kind, ...words] = process.argv.slice(2);
const title = words.join(' ').trim();

if (!KINDS.includes(kind) || !title) {
  console.error(`usage: npm run new -- <${KINDS.join('|')}> "Title of the work"`);
  process.exit(1);
}

const slug = title.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-');
const path = `src/content/log/${slug}.md`;
if (existsSync(path)) {
  console.error(`${path} already exists`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const medium = {
  shader: 'GLSL fragment shader, real time',
  video: 'Video',
  sketch: 'p5.js sketch',
  game: 'Game',
  model: 'Open-weight language model',
  package: 'Python package',
  code: 'Python repository',
  writing: 'Essay, Substack',
}[kind];

writeFileSync(
  path,
  `---
title: ${JSON.stringify(title)}
date: ${today}
kind: ${kind}
medium: ${JSON.stringify(medium)}
summary: ""
# image: ../../assets/plates/${slug}.png   # a still, if there is one
# alt: ""                                   # describe the still
# source: ""                                # one real line: an install command, a URL, a code excerpt
# repo: Archelunch/${slug}                  # star count is read at build time
# pypi: ${slug}                             # version is read at build time
# original: https://meandnotes.substack.com/p/...   # for mirrored writing
links:
  - { label: "Open", href: "https://example.com" }
---

Optional notes, or the full text of a mirrored essay.
`,
);
console.log(`wrote ${path}`);
