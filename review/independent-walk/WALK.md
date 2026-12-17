# Independent walk — B1–B18

**This is not a verdict. It is a sheet for one.**

THE-BOOK §5.7 gives a PASS only when an auditor is named and is not the
builder. The builder here was an agent. Two agent auditors were tried and both
spent their whole budget building tooling instead of walking, so the walk is
still owed to a person. Nothing in this repository is a PASS until a human
fills the block at the bottom.

## What to look at

Live: <https://life.nonarkara.org> · build `790d2e1c9e51`.

The captures are the ones the geometry sweep took of that build, at the three
widths the Book asks for. They are in `review/msh-geometry/en/`, named
`<stage>-<width>.png`:

| stage | what it is |
| --- | --- |
| `landing` | `/start/` — the first screen a visitor sees |
| `intake` | `/intake/` — drawing a life |
| `birth` | age 2, before any choice |
| `childhood` | age 6, the first small choices |
| `review15` · `review40` | the five-year plan |
| `question` · `encounter` | a decision, time paused |
| `recap` | age 75, the life replayed |

The same nine stages exist in `th`, `zh-CN`, `ja` and `ko` beside `en`.

## What the machines already measured

You do not have to measure these. They are in
`review/msh-geometry/en/geometry.json` and `review/product-audit/report.json`,
taken against the same build.

- Chrome cost, per stage and width: band height and its share of the viewport.
- Tap targets, including the 44px floor.
- Box fit: boxes that are much larger than the text in them.
- Type sizes in use, and the largest heading on the screen.
- Contrast, and the weight of the entry graph.

What a machine cannot judge is the rest of the list: whether the first screen
does its job, whether the empty space has a reason, whether the hierarchy reads
in the order the design says it does, and whether anything was "fixed" by
deleting the product.

## The walk

One line each. Mark **ok**, **fail**, or **?** — a question mark is a finding
too, and a sheet full of them is a honest sheet.

| # | check | ok / fail / ? |
| --- | --- | --- |
| B1 | First screen: the primary information and its action are both visible at 390 and at 1440 | |
| B2 | Chrome cost: the top and bottom bands are not a stacked identity + title + status | |
| B3 | Box fit: boxes hug their text; nothing bleeds | |
| B4 | Void: every empty area has a job you can name | |
| B5 | Scroll honesty: scrolling brings new facts or actions, not padding | |
| B6 | Symbols: a mark is used where a mark is clearer than a label | |
| B7 | Hierarchy: the 1st, 2nd and 3rd thing are obvious | |
| B8 | Proximity: related controls sit together | |
| B9 | Map and data: the world is not buried or covered on load | |
| B10 | Logos: they sit on the surface, not in a box | |
| B11 | Edges align; no near-miss edges, no ragged rows without intent | |
| B12 | Language: `lang` is set, Thai and Chinese have room, no filler words, no invented statistics | |
| B13 | Access: focus is visible, taps are at least 44px, contrast holds, nothing is clipped | |
| B14 | Preservation: nothing was "fixed" by deleting the product | |
| B15 | Template swap: a competitor's name would not still fit | |
| B16 | Direction kept: character, world, moments and signature are all still there | |
| B17 | Grid and motion: spacing is on scale, motion is named, reduced-motion has a path | |
| B18 | Product kept: name, features, order and data are intact | |

## The five measurements, per width

The Book asks for these at 390, 1024 and 1440. Chrome cost and geometry are
already recorded; the other three are yours.

| width | chrome cost | task visibility | geometry failures | hierarchy 1/2/3 | what stayed usable |
| --- | --- | --- | --- | --- | --- |
| 390 | measured | | | | |
| 1024 | measured | | | | |
| 1440 | measured | | | | |

## Verdict

Fill this in and commit it. Copy the block from THE-BOOK §5.7 — it is the
canon, and this file does not restate its fields, so the two cannot drift.

```text
Verdict: PASS / REVISE / BLOCK
Auditor (≠ builder):
URL / PR:
Widths / langs checked:
MSH fails (id → element → smallest repair):
Triage (heavy / light / none):
Before / after screenshots:
Scanner: clean / SLOP hits / REVIEW hits:
MoMA / Non-Slop notes:
Kept on purpose:
Unverified:
```

## Two things the builder saw and did not change

Both are decisions, not defects, and both are cheap to overrule. Both were
re-measured on build `790d2e1c9e51`.

1. **The "Life course" control is hidden for the first ten years of a life.**
   `render()` in `dist/course/game.js` sets `#overview.hidden` whenever
   `state.stage === 'birth'`, which is ages 0–10. Measured at 390 and 1440 on
   this build: the control is `hidden` and `display:none` at age 0, and it is
   back on screen at age 15 (`review/msh-geometry/en/review15-390.png`). The
   "Follow life" camera select is present the whole time. Say if a reader
   should be able to open the course view at age 6.

2. **The landing page says the edition twice, in two bands.** The top band
   reads `Life2.0 · CHAIR SESSION SERVICE · SCREEN EDITION 2026`; the footer
   reads `LIFE2.0 · SCREEN EDITION 2026 · V2026.1`. The source strings are
   lowercase — `Chair session service`, `Screen edition 2026`, `v2026.1` in
   `dist/start/index.html`, `dist/intake/index.html` and the translation packs
   — and CSS uppercases them, so a case-sensitive search for the printed form
   finds nothing. Both bands are visible in
   `review/msh-geometry/en/landing-1440.png`.

   The footer also carries the URL, which the top does not, so they are not
   one message twice — but the edition is repeated, and two stacked bands
   saying one thing is a shape this project has ruled against before. Say if
   it should be said once.

   This is a landing-route observation only. The **course** console has no
   `<footer>` at all, and its top band carries age, the year's money, the
   three gauges, the transport keys and the overflow menu — no edition line.


