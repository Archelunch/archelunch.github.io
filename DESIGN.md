---
name: Pavlukhin Lab
description: An engraved map of a lab in five realms (Art, Games, Code, Models, Writing), each with its own material, in one 1-bit printed world.
colors:
  paper: "#f7f0e4"
  ink: "#2f1f15"
  rubric: "#bf3513"
  rubric-deep: "#a82e10"
  rubric-on-ink: "#f0704a"
  code-string: "#2d4a6e"
  code-comment: "#6b5444"
  chain: "oklch(0.915 0.022 80 / 0.24)"
  fold: "oklch(0.255 0.03 52 / 0.16)"
typography:
  display:
    fontFamily: "EB Garamond Variable, EB Garamond Fallback, serif"
    fontSize: "clamp(2.75rem, 1rem + 5.4vw, 6rem)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "0.05em"
    textTransform: uppercase
  title:
    fontFamily: "EB Garamond Variable, EB Garamond Fallback, serif"
    fontSize: "clamp(2.25rem, 1.8rem + 1.3vw, 3.125rem)"
    fontWeight: 500
    lineHeight: 1.1
  section:
    fontFamily: "EB Garamond Variable, EB Garamond Fallback, serif"
    fontSize: "clamp(2.25rem, 1.8rem + 1.3vw, 3.125rem)"
    fontWeight: 400
    fontStyle: italic
    lineHeight: 1.1
  lead:
    fontFamily: "EB Garamond Variable, EB Garamond Fallback, serif"
    fontSize: "1.5625rem"
    fontWeight: 400
    lineHeight: 1.4
  body:
    fontFamily: "EB Garamond Variable, EB Garamond Fallback, serif"
    fontSize: "1.3125rem"
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: "EB Garamond Variable, EB Garamond Fallback, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    fontStyle: italic
    lineHeight: 1.4
  code:
    fontFamily: "IBM Plex Mono, Menlo, Consolas, monospace"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: "0"
  coin: "50%"
spacing:
  s1: "0.25rem"
  s2: "0.5rem"
  s3: "0.75rem"
  s4: "1rem"
  s5: "1.5rem"
  s6: "2rem"
  s7: "3rem"
  s8: "4.5rem"
  s9: "6rem"
  pad: "clamp(1rem, 4vw, 3rem)"
  wide: "84rem"
components:
  masthead: "Wordmark (spaced caps) and one nav: Art · Games · Code · Models · Writing · About · Substack ↗. Its own row on phones, where About and Substack give way; every link at least 44px."
  map: "The home hero: a 1-bit engraved gravity chart. Five realm wells, contour lines on a 2px bit grid, year rings clipped to each realm's own ground (a run of empty years folds into one double ring), dithered markers, threads and bridges, and a legend inside the chart. Everything on it is sized in the chart's units, so it is the same picture at every size. No title cartouche: the owner asked for it to go."
  door: "A bordered link, 'Enter Art →', at least 44px tall, with the pixel arrow. Ink fill on hover."
  room: "One of five panels under the map (Art and Games; Models across the width; Code and Writing), in its realm's material, holding its newest works."
  plate: "A picture in a double plate mark. True colour at rest; enters once as its Atkinson print and dissolves to colour."
  listing: "A README excerpt highlighted at build time in two-colour printing, with a hatched tractor margin."
  viewer: "A dialog: the plate on two thirds, the label on one third. Deep-linked by hash; Back closes it; optional 'Run it live' embed."
  wall-label: "A short rule, the title, the medium and the date in italic, then the summary."
  exhibit: "On the Models page: a measurement from a model card inside the double plate mark. Gauges: the base model's median is a hatched box, the same length in every row; the model's own is the ink inside it; accuracy always beside it."
---

# Design System: Pavlukhin Lab

## Overview

The site is a map of a lab with five realms: **Art** (shaders, sketches, video), **Games** (things to play), **Code** (open-source experiments, mostly around DSPy), **Models** (the open-weight KVARK Sparkle models from Egzakta AI Lab) and **Writing** (essays first published on Substack). The realms are kept apart, each in its own material, and the home page draws all five as one engraved chart.

The owner's brief is "simple visuals, abstract/retro, meta-classic". It is met as a classic book crossed with 1-bit printing, in the spirit of a game like Return of the Obra Dinn. The retro lives in the **rendering**: dithered plates, hatching, the 2px bit grid and the dissolve between pages. It never lives in the type. Pixel and distressed fonts were tried and rejected.

## Colors

- **Paper** `#f7f0e4`: laid paper, with faint chain lines (`--chain`).
- **Ink** `#2f1f15`: iron-gall ink, 14:1 on paper. All text, rules and plate marks.
- **Rubric** `#bf3513`: the one red, 5:1. It marks only the newest work, the current place and a lit thread.
  - Over the Code page's squared paper, use the deeper `#a82e10`, which holds 4.79:1 where grid lines cross.
  - On the Art ink wall, use `#f0704a`, which reads 5:1.
- **Code inks**, in listings only, all in upright Plex:
  - keywords and numbers: deep rubric `#a82e10`;
  - strings: blue-black `#2d4a6e`;
  - comments: `#6b5444`.

  Every one reaches at least 4.5:1 on both papers.
- **Media are shown in true colour at rest.** The 1-bit print is an entrance and an option, never a veil.

### Named Rules
- One red, and it means something: newest, here, or lit.
- Realm materials: Art is the ink wall (paper-coloured type on ink), Games is hex paper, Code is squared engineering paper, Models is ruled log paper with a ledger's double margin rule, Writing is laid paper.

## Typography

One book face in three voices, and a machine's face for code alone. Every other look was cut: no tracked small capitals for labels, no mono for dates, counts or names, no italic inside code.

- **EB Garamond roman:** everything a reader reads: text, titles, names (a package or a model too: `dspy-repl` is a name like any other), and numbers.
- **EB Garamond italic:** the small print round it (kinds, dates, counts, addresses, labels, the terms of a list of facts), the section heads, captions, legends and quotations. Never a whole paragraph of prose.
- **EB Garamond capitals, spaced:** the realms' names and the wordmark, nothing else.
- **IBM Plex Mono:** code, and only code: listings, install lines, and the key to the listings. Upright 400, with 500 for the names in a listing.

Two Garamond weights: 400 for text, 500 for titles and names (raised to 440 and 540 on the ink wall).

The scale has six sizes:

| Size | Desktop | Phone |
|---|---|---|
| small (the italic small print) | 18 | 18 |
| code | 16 | 14 |
| body | 21 | 21 |
| lead | 25 | 25 |
| title | 50 | 36 |
| display | 94 | 44 |

On the map every size is in the chart's units instead, at 16px or more at its smallest.

### Hierarchy
- **Display:** a realm's name, in caps tracked at 0.06em.
- **Title:** a work. **Section:** a group of works, at the same size but in italic 400, so the two never collide.
- **Lead:** blurbs, deks and work names in lists, upright. **Body:** summaries and labels.
- **Small print** (`.meta`, `.label`): italic at the small size, tabular figures. In a table of measurements the numbers stand upright.

### Named Rules
- If it is not code, it is Garamond.
- Measures are set in `em`, never Garamond `ch`, which runs about 25% wide. Use 27em for prose and deks.
- On the ink wall, Garamond weights step up (440 for text, 540 for strong) with 0.005em tracking.
- Curly quotes are applied at render time.
- A metric-matched Times fallback avoids reflow while the fonts load. Garamond's roman and italic are preloaded; Plex loads only where code is shown.

## Layout

- **Width:** `min(100% - 2 × pad, 84rem)`.
- **Spacing:** one scale, `s1` to `s9`.
- **Home:** on a wide window the map takes the first screen, `clamp(630px, 100svh − masthead, 60rem)` (it may run a little past a short screen so its type stays at 16px or more). A phone, a tablet held upright or a window under 1004px gets the tall chart, as wide as the window up to 540px, at its own height. The five rooms sit below it on desktop in three rows: Art and Games, Models across the width, then Code and Writing, so the code and the essays about it sit side by side), stacked once on phones.
- **Art:** each district (Shaders, Sketches, Video, Games) opens with one print hung large beside its wall label, then pairs hung larger and smaller. Only real pictures hang large.
- **Games:** each game laid out as its box: the picture as the front, the back beside it (name, medium, a line, the small print of facts from the entry's `facts`, the way to play). Pictured games first, alternating sides.
- **Realm heads:** beside the name, where the page is wide, a book's contents: each work or district led by dots to its date or count.
- **Code:** a ruled specimen sheet on squared paper, in two columns on desktop.
- **Models:** one test report per model. On desktop: what it is on the left (sticky), the exhibits on the right. Every number comes from the model card (`src/site/shared/models.ts`). There is no code on this page: a checkpoint is shown by what was measured.
- **Writing:** two essays alternate sides like an open book.

## Elevation & Depth

The interface is flat paper, with no shadows on the page. The one soft shadow is the fold inside the viewer (`--fold`).

## Shapes

Rectangles with square corners throughout. The only round shapes are the coin markers on the map. Rules sit on the 2px bit grid: the thick-and-thin rule (`--tt`) and dot leaders (`--dots`).

## Components

### Masthead
The wordmark "PAVLUHIN LAB" in spaced caps, plus one nav: Art · Games · Code · Models · Writing · About · Substack ↗. Below 520px About and Substack give way (both are in the footer), so the nav keeps one row. The current page is in rubric and underlined. The wordmark prints in once, through dither, on the home page only.

### The Map (signature)
- **Field:** the potential of three realm masses plus a small mass for each work, drawn as 1-bit contour lines at 2px per bit. It has 9 levels with every 4th bolder, and the paper is cleared under all lettering.
- **Two charts:** a wide one (1440 × 900 units) and a tall one (400 × 1298) for phones and narrow windows; the query is `LAND_QUERY` in `layout.ts`, repeated in `map.css`. Every length on a chart (markers, titles, signs, doors, years, legend) is a number of its units, set in `layout.ts` and handed to `map.css` by `Map.astro`, so what is laid out is what is drawn. The smallest wide chart is 0.7px a unit and the narrowest phone 0.9px, and the type sizes are chosen so both read at 16px.
- **Placement:** a work's distance from its realm's core is its age, one dotted year ring per year. At build time `layout.ts` sets the works one at a time, the fullest realm first and the newest first, each with its title beside it, at the free bearing nearest its district's; a spot is free when the marker and title clear every sign, the legend, each core's boss and everything already set. In the browser the titles are placed again with their measured sizes, the build's spot tried first.
- **Rings and years:** each realm's rings are drawn only in its own ground (nearer its core, in proportion to the reach of its rings, than any other's), so rings never cross between realms. Each realm's years run out along one quiet bearing; a year that would sit on something steps round its ring, or is left out.
- **Signs:** each realm's name, count and door stand a little off its core, on the side away from its works.
- **Markers:** Art works are dithered coins, Code works are slips of their real listing, models are diamonds in a halftone screen (the line is called Sparkle), games are hex tiles (hex paper is the tabletop map's sheet), essays are dog-eared pages.
- **Labels:** every title is shown on the wide chart; on the tall chart, the newest two of each realm (the rest show theirs when chosen). A machine's name breaks only after its hyphens.
- **Threads and bridges:** threads (dotted, rubric when lit) join works that are about each other. Bridges (dashed) point to a work's second realm.
- **Pointer:** the pointer is a small test mass that bends the field. It is off on touch screens and under reduced motion.
- **Reaching works:** every marker is a real link to its work, and a "List all 22 works" disclosure sits under the map.

### Door
A bordered link with the pixel arrow, at least 44px tall, filled with ink on hover. This is the only button style that leads somewhere.

### Plate
A double plate mark around the picture. The picture shows in true colour. The first time it scrolls into view, it holds its Atkinson print for 420ms, then dissolves bottom-up to colour over 700ms. With reduced motion, the picture is colour at once.

### Listing
- Highlighted at build time with Shiki and a custom "two-colour printing" theme.
- Line numbers appear at full size.
- Lines wrap only at punctuation, with a hanging indent.

### Viewer
- **Layout:** a `<dialog>`, with the plate on two thirds and the label on one third.
- **Navigation:** ←/→ turn the leaves within the realm, and the hash deep-links a work. Back closes the viewer, and focus returns to the work that opened it.
- **Live works:** "Run it live" loads an embed only when clicked, and names its host first. Shadertoy and YouTube can be embedded; OpenProcessing works are links only. An "Open on {host} ↗" link always sits next to Stop.

### Between pages
A cross-document View Transition dissolves the next page in through an 8×8 Bayer mask at 2px per bit, over about 360ms. It runs only during navigation, and is off under reduced motion.

## Do's and Don'ts

### Do:
- Keep the realms apart. A work lives in one realm; links between realms are threads (for example "The code: dspy-repl") and bridges drawn on the map.
- Show media readable at rest, on every device. Nothing depends on hover.
- Use real works, dates, numbers and links only; never invent facts.
- Keep every tap target at least 44px, keep focus visible, and respect reduced motion everywhere.

### Don't:
- Don't use pixel, distressed or blackletter fonts, or small caps (the fonts don't have them).
- Don't use glyph icons. Marks are drawn bitmaps (`Px`).
- Don't use card chrome, pills, eyebrows or kickers.
- Don't use a second red, or red for decoration.
- Don't put dithering on text, or leave a picture as only a 1-bit print with no way to colour.
