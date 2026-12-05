# pavlukhinlab.com

Michael Pavlukhin's lab, drawn as a map of five realms: **Art** (shaders, sketches, video),
**Games** (things to play), **Code** (open-source experiments, mostly around DSPy), **Models** (the KVARK Sparkle models)
and **Writing** (essays first published on Substack).
Astro, Markdown, GitHub Pages. No CMS. The design system is in `DESIGN.md`.

## Add a work

```sh
npm run new -- shader "Name of the piece"
```

This writes `src/content/log/<slug>.md`. Fill in the front matter, drop a still into
`src/assets/plates/` if there is one, and push to `master`. The GitHub Action builds and deploys.

| field | what it is |
| --- | --- |
| `title`, `date`, `kind`, `medium`, `summary` | required. `kind` is one of shader, video, sketch, game, model, package, code, writing |
| `dateApprox` | `year` or `month` when the exact day is unknown; the site then shows only what is known |
| `image`, `alt` | a still for the plate. Without one, the plate is the kind's hatching (or, for code, a real listing from its README in `src/site/shared/listings.ts`) |
| `source` | one real line set on the label: `pip install …`, a Shadertoy URL, a clone command |
| `repo`, `pypi` | star count and PyPI version are read at build time |
| `hf` | a model's Hugging Face `owner/name` |
| `facts` | short facts for a game's box, as its own page states them: `- { k: "Platforms", v: "Windows, macOS, Linux" }` |
| `original` | for an essay mirrored from Substack: link to the original |
| `links` | where the work lives; the first is the primary one (Shadertoy, YouTube, GitHub, PyPI…) |
| `draft: true` | hides the work everywhere: map, realm pages, RSS |

The body of the file is optional: notes for a piece, or the full text of an essay mirrored from Substack.

The `kind` decides the realm (`src/site/shared/atlas.ts`): shader, sketch and video go to Art;
game to Games; package and code to Code; model to Models; writing to Writing. Threads between works (an essay and the code behind it)
and bridges (a work pulled toward a second realm) are listed in the same file and drawn on the map.
Each work opens at `/<realm>/#<slug>`.

A model also needs its measurements in `src/site/shared/models.ts`, copied from its model card:
the benchmark rows (median reasoning tokens and accuracy, against the base), the facts and the weights.

## Run it

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
```

## Deploy

`.github/workflows/deploy.yml` builds on every push to `master`. In the repository settings,
Pages → Source must be set to **GitHub Actions** (the old site deployed from the branch).
`public/CNAME` keeps the custom domain.
