# SLOP binding — how the field guide binds to Life2.0

Upstream guide: `docs/design/SLOP-FIELD-GUIDE.md` (vendored byte-for-byte, v2026.12-non.3).
This file is the binding only. **It never restates the guide.** It says which guide rule
is answered by which instrument already in this repo, which rule the repo's own canon
overrides, and which rule is genuinely new.

Read with: `THE-BOOK.md` (canon), `DESIGN-RULES.md` (release requirements),
`STYLE.md` (protected choices), `AGENTS.md` (the three laws).

Precedence, highest first:

1. The human's task and the owner's stated contrast.
2. `STYLE.md` — a named choice is style and is protected.
3. `THE-BOOK.md` — the owner's design contract for this product.
4. `DESIGN-RULES.md` — release requirements.
5. `docs/design/SLOP-FIELD-GUIDE.md` — the shared law.
6. Framework defaults.

---

## 1. The guide and this repo's canon say the same numbers

`THE-BOOK.md` §6.2 (lines 330–341) already states the guide's §7 budgets. They agree.
No reconciliation is needed; the guide is the machine-checkable restatement of the
Book's own table.

| Quantity | `THE-BOOK.md` §6.2 | Guide §7 | Status |
|---|---|---|---|
| Drop shadows | ≤3 | ≤3 | agree |
| Boxes / cards | ≤15 | ≤15 | agree |
| Pills / badges | ≤5 | ≤5 | agree |
| Type sizes | ≤8, steps 1.5–2× | ≤8, step ≥1.5× | agree |
| Radius | one, on < half the boxes | one base + pills (O18) | agree |
| Emoji as icons | 0 | 0 | agree |
| Stretch-to-fill | ≤2× width / 1.6× height | same (O16) | agree |
| First-load wall | none | none | agree |
| Void on first screen | no flat >⅓ | no flat >⅓ | agree |
| Prose measure | ≤65ch | ~60–70 Latin ch | agree |
| Touch targets | ≥44px | ≥44 primary, 24 floor | agree — see §3.2 |

**Consequence:** the guide is not a new aesthetic. It is the Book's law with pattern
IDs, measurement algorithms and repair runbooks attached.

---

## 2. Which instrument already answers which rule

The guide's Appendix A proposes a runtime checker. **This repo already owns three
instruments.** The guide must extend them, not fork them. A second report format is
itself a form of slop.

| Guide family | Existing instrument in this repo | Status |
|---|---|---|
| SP-01 overflow | `audit-product.mjs` phone overflow; `check-deck-geometry.mjs:6` `pageW===c.w` | covered |
| SP-02 page height | `audit-product.mjs:376` (any overflow at 390 is `high`) | covered, different severity — see §3.5 |
| SP-04 occlusion | `msh-audit.mjs:58` pairwise overlap (only when one element is non-static) | partial — see §4 |
| SP-11 media | `audit-product.mjs` asset checks | covered |
| SP-13 phantom interactives | `audit-product.mjs` keyboard + dialog checks | covered |
| SP-17 assets / 4xx | `audit-product.mjs` console + resilience | covered |
| ST-01…ST-18 slop | `non-slop render` in the Non-Slop package (stack detectors) | covered elsewhere |
| ST-01…ST-18 static | `non-slop scan` (zero-dependency, `STYLE.md` aware) | covered elsewhere |
| LG-01 logo boxing | `audit-product.mjs:342,355` (`caps.logoBoxes`) | covered — see §3.4 |
| MSH-02 box fit | `audit-product.mjs:352` (height ratio ≤1.6) | covered — see §3.3 |
| MSH-03 void | `audit-product.mjs:353` (`voidBand < vh/3`) | covered |
| MSH-07 hierarchy | `audit-product.mjs:326-329,354` (spread ≥1.5) | covered |
| CH-01 chrome cost | `audit-product.mjs:305,351` **and** `msh-audit.mjs:60,12` | **two answers — see §3.1** |
| AX-01 contrast | `measure-contrast.mjs`, `audit-product.mjs` | covered |
| AX-02 tap targets | `audit-product.mjs:379-384` (3-tier) | covered — see §3.2 |
| AX-03 focus | `audit-product.mjs` keyboard checks | covered |
| AX-04 heading hierarchy | — | **gap** |
| AX-06 viewport meta | `audit-product.mjs:340` (checks `width=device-width` only) | partial |
| AX-07 lang | `audit-product.mjs:340` reports `lang` | partial |
| MO-07 reduced motion | — (JS honours it; there is no CSS block) | **gap** |
| SP-03 duplicate sections | — | **gap** |
| SP-12 text spill | — | **gap** |
| SP-14 scroll sweep / traps | `msh-audit.mjs:54` measures `scrollers` but never gates it | **gap** |
| TH-01/02/03 Thai typography | — | **gap — the biggest one** |
| TH-05 rendered Thai face | — | **gap** |
| FM-01…FM-07 forms | — | **gap** |
| DV-01…DV-08 data-viz | — | **gap** (this product has charts) |
| PR-01…PR-08 print | — | **gap** (the owner ships physical reports) |
| SP-18 spacing entropy | — | gap (signal only) |

**The gap is not the generic slop detectors. The gap is the trilingual, form, chart
and print law — the families that only bite a product like this one.**

---

## 3. The five contradictions, resolved

Two instruments measured the same thing two ways. Until this table existed, a page
could pass one and fail the other. These are the decisions; they are not negotiable
per-run.

### 3.1 Chrome cost — one definition, one number, three widths

| | before | after |
|---|---|---|
| definition | `audit-product.mjs:305` **sums** band heights; `msh-audit.mjs:60` computes the **union** of intervals | **union** of vertical intervals, clipped to the viewport. A header with a nested nav is counted once; separately stacked bars are counted as two. |
| bands | two different selector lists | one list, in `docs/design/SLOP-BINDING.md` §3.1.1 |
| threshold | `audit-product` ≤0.35; `msh-audit` ≤0.22 but only when `vw<721` and only for two stages | **the Book's own chrome law, which is about fit, not share** — see below |
| widths | `audit-product` 1440+390; `msh-audit` 390+1280+1440 | **390, 1024, 1440** — `THE-BOOK.md:248` requires 1024 and **no instrument measured it** |
| where it lives | two copies of the numbers | `scripts/lib/gate-budgets.mjs`, read by both instruments |

**What the threshold actually is.** The guide's own row (§7) reads, verbatim:

> `Fixed+sticky chrome, content sites | ≤18% viewport height phones, ≤12% desktop (≈150px @844, ≈108px @900) | PROPOSED`

That row is scoped to **content sites** and marked **PROPOSED**. It is not the
guide's chrome rule for an app shell, and `THE-BOOK.md` §6.2 — the table this
binding calls the Book's own statement of the guide's §7 budgets — **has no
chrome-share row at all**. The Book's chrome law is:

- **B2** — "Top+bottom bands fit; sticky offsets counted." Fail: "gigantic
  stacked identity+title+status".
- **rule 32** — "Phone chrome stays thin. Sticky top+bottom bands fit contents;
  count sticky offsets. Slim nav ≤56px where map-first wins."

So the gate is, and always was, about **fit**:

1. every band must fit its own content (the same box-fit rule as every other
   box), with the same absolute-slack rule as everywhere else — a band that is
   1.6× its content but wastes 20px is not a finding;
2. the phone console nav is ≤**56px** (rule 32);
3. the band union must never grow more than 10% past the recorded baseline
   (`review/product-audit/baseline.json`) — the ratchet;
4. a **35%** ceiling, so a catastrophic regression still fails.

The guide's 18%/12% is **reported beside the measurement** as the content-site
reference, and is not a gate. The guide states **no tablet figure**, so none is
invented: the tablet tier is gated by the fit rules and the ratchet only.

> **Correction (3 Dec 2026).** An earlier draft of this section set the
> threshold at "≤0.22 phone (≤430), ≤0.15 tablet (431–1023), ≤0.12 desktop
> (≥1024)" and called it the guide's §7 row. It was not. The guide states 18%
> and 12%; the 0.22 and 0.15 tiers were an interpolation, and an invented third
> law is exactly what this binding exists to prevent. The measured desktop
> chrome (12.4% at 1440) was failing against a number that was never written
> down anywhere.

#### 3.1.1 The band list

```js
['header', '.world-head', '.world-bottom', '.console-nav', '.console-actions',
 '.personal-console .tabs']
```

`.personal-console .tabs` comes from `msh-audit.mjs:60`; `.world-bottom` comes from
`audit-product.mjs:305`. Both were right about their own page; the list is the union
minus `.console-panel`, which is a *panel*, not a band, and is measured by the box-fit
rule instead. It now lives in `scripts/lib/gate-budgets.mjs` as `CHROME_BANDS`,
and both instruments read it from there.

### 3.2 Tap targets — the three tiers, and which is which

`audit-product.mjs:379-381` already implements what the product actually ships:

- **the screen's primary action** → ≥44×44
- **dense** control (inside a row, tab strip or toolbar) → ≥32×32
- **absolute floor** → ≥24×24; below that is a finding

The tiers are the owner's ruling of 10 Nov 2026 ("an isolated primary action
gets 44 px; a dense row of text controls keeps 32 px; nothing interactive sits
below 24 px"), and the guide agrees on the shape: §7 says "≥44px **primary**
touch", and the guide's §9.5 WCAG floor is 24px.

**DENSE is structural, not a list of class names.** A control is dense when its
parent holds at least two other controls — a strip of siblings is a row of
text controls. The old class list (`.console-nav, .tabs, .transport, …`) was
guesswork: it missed the landing page's own nav strip and the course route's
`#transport`, and it would have to be edited every time a route changed.

**The 44px tier is NOT applied to every isolated control.** The owner's ruling
scopes it to the primary action and the guide's row says "primary touch". A
blanket 44 on every link fails the logo and every text link, which is noise,
and a gate that cries wolf is worse than no gate. The primary action is found
structurally: the largest control on the screen that is neither inline nor in
a dense row. A field is not an action.

The inline exemption (WCAG 2.5.8) stays: a sentence link is not a target.

The guide's flat "≥44px" would fail the dense rows this product deliberately ships
(`.console-nav`, `.tabs`, `.transport` are 28–32px). **The tiers stand.** The guide's
O16 (hit area may exceed the visual box) is already how the repo's dense rows work:
the hit rect is probed, not the drawn rect.

### 3.3 Box fit — the shipped Non-Slop algorithm, not a ratio against glyph boxes

Three instruments have now carried this rule, and they did not agree:

| | what it compared | what it found |
|---|---|---|
| `audit-product.mjs` (old) | `box.height / Σ(leaf element heights)` | a phone panel at 1.72× its text |
| `msh-audit.mjs` (old) | `boxArea / textArea ≤ 12` | nothing |
| both (before this change) | `box.width / text.width`, `box.height / text.height` | **445 findings on 45 healthy screens** |

The third one was wrong in two ways at once.

**A glyph box is not a line box.** A Range's client rect for a text node is the
font's content area. A 16px label in a 1.4 line-height measures 18px where it
really occupies 22.4px. Comparing a padded control to a glyph box inflates it by
about a fifth, and every button in the product fails.

**A row is not a box.** The guide's O17 says a box is "a container with border,
fill, or elevation that groups content. Data cells, unchromed list rows, table
rows, and map markers are **not** boxes". A disclosure row that spans the
column ("Read the essay", 740px wide, 100px of text) is a row; measuring its
width against its label is not stretch-to-fill.

**Decision: the algorithm is the one Non-Slop ships**, ported into
`scripts/lib/page-measure.mjs` with its provenance written on it
(`lib/render.mjs`, tuned against a measurement of 31 citizen-built apps). It
does two things a ratio cannot:

1. **It asks the browser what size the box would be if it hugged its content**
   (`width:max-content; height:auto`, measured, then restored). That is what
   "content need" means; the text's own rectangle is a proxy for it.
2. **A ratio without a meaningful absolute slack is not a finding.** A chip
   that is 4× wider than its text *and wastes 200px* is slop. A button that is
   1.7× its label because it has 6px of padding is not. Hence the 120px / 40px
   floors, and the exclusion of full-width rows.

The area-ratio budget of 12 is **retired**, not merged. It was looser than the Box's
own "boxes hug text" and was passing things the law calls a violation.

#### 3.3.1 The chip test counts LABELS, not characters

The ported `wide-chip` detector guarded itself with `b.text <= 24` — the total
character count of the box. That is a proxy for "a chip is one short label",
and it is a **language-dependent** proxy: the course's seven-tab console strip is
47 characters in English and 25 in Chinese. So the Chinese sweep read the strip
as a chip stretched across 1440px and the English sweep did not — the same
geometry, two verdicts.

**Decision:** the guard counts the box's **labels** (its text-bearing children),
not its characters, and the law lives in `scripts/lib/gate-rules.mjs`
(`chipLike`) so both instruments and the tests ask the same question:

- **≤3 labels** → the chip test applies. One label is a chip; two or three
  items stranded in a wide band are the sparse-row case Non-Slop's own detector
  calls suspicious (`row.length <= 3`).
- **4 or more labels** → a row, not a chip. The container is not the offender;
  its items are measured on their own, and a stretched item is found on the
  item.

The character count survives only as a per-label average (`text <= 24 × labels`),
so a long prose box is still not a chip. Four fixtures in
`tests/course/gate-rules.test.mjs` hold the law: it must fire on a stretched
chip, must not fire on the seven-tab strip, must still fire on three stranded
items, and must answer the same in two languages. Each was seen red.

### 3.4 Logo boxing — `STYLE.md` is the allowlist

`audit-product.mjs:342` fails B10 when any logo carries a border, shadow or
background, with no escape hatch. The owner has a protected style and the guide has
§13.3.

**Decision:** B10 keeps failing by default. The escape hatch is a per-repo allowlist
file, `docs/design/slop-allowlist.json`, in the guide's §13.3 schema:
`{pattern, selector, reason, styleAnchor, expires}`. An entry without `styleAnchor`
pointing at a `STYLE.md` section, or without an `expires` date, is ignored.
`STYLE.md` remains the source of truth; the allowlist only names which paragraph
authorises a given logo.

### 3.5 Page height — `high` stays `high`, the guide's ratio is advisory

`audit-product.mjs:376` records **any** vertical overflow at 390 as a `high` finding.
The guide's §7 gives a `viewportHeights` ratio with S1 at >10 and S0 at >20.

**Decision:** the repo's rule stands for the phone (any overflow at 390 is `high`).
The guide's ratio is measured and reported as **advisory** for every viewport,
because a dashboard or a game scene is not a marketing page and the Book's law is
"compact first", not "a number of screens".

### 3.6 One law, one implementation — `scripts/lib/`

The five decisions above used to live as numbers written into two scripts. Two
scripts with the same number in them is how a page ends up passing one gate and
failing another, and it is exactly the failure this binding was written to
prevent. So the law now lives in one place, and both instruments read it:

| file | what it holds |
|---|---|
| `scripts/lib/gate-budgets.mjs` | the budgets: the chrome band list, the chrome rule, the box-fit limits, the tap tiers, the per-screen caps, the scroll-trap limit, the viewport widths, the baseline reader, the waiver reader |
| `scripts/lib/page-measure.mjs` | the measurement: one browser-side source string that both drivers evaluate |
| `scripts/lib/gate-rules.mjs` | the classification: what a measurement MEANS, and at what severity |

`audit-product.mjs` (raw CDP) and `msh-audit.mjs` (Playwright) speak different
protocols, so the measurement is a string both of them evaluate. The rules are
ordinary imports.

`tests/course/instruments.test.mjs` asserts that both instruments really do
read all three, so the sharing cannot quietly stop being true.

### 3.6.1 Every rule must be seen red — `tests/course/gate-rules.test.mjs`

One law in one place is not enough if a rule in it cannot fail. Two rules
were found by **reading** the code, not by running it:

| rule | what it read | what happened |
|---|---|---|
| rule 32 (the phone nav) | `TAP.phone.isolated` | that budget does not exist; `90 > undefined` is `false`, so the rule could never fire and every phone nav passed |
| the report's "checks that passed" | a `checks` array shadowed by a second declaration inside the `try` | the outer array stayed empty, so every pass was printed as "none recorded" |

Both are the same failure: a rule that reads the wrong thing and therefore
answers nothing. The second is the worse of the two, because a report that
says "none recorded" reads as an absence of checks rather than as a defect.

`tests/course/gate-rules.test.mjs` holds one fixture per rule — a measurement
that must produce exactly the finding it is named for, and a neighbouring
measurement that must **not** produce it. The boundary cases are on both
sides: exactly a third of the screen passes the void rule, one pixel more
fails it. A rule with no fixture, or a fixture that has never failed, is a
rule that cannot fail.

The same reasoning applies to a re-check: `msh-audit.mjs --check` re-applies
the budgets to saved evidence, so it must use the **same ratchet key** the
run used (the surface, `stage-width`). A check that re-applies the law with
a different key is not a check of that run; it is a weaker instrument that
happens to share a file with it.

### 3.8 The shipped design-slop checker joins the release path

The repo already shipped `tools/slop-check.mjs` — the guide's own reference
checker, with its own tests. Nothing ran it. When it was finally run over
the three shipped routes, it reported **seven S1 findings** that had been
sitting unread:

| route | finding | what it was |
|---|---|---|
| intake | FM-01 ×4 | four `<select>` fields at 15px; Safari on iOS zooms the whole page when a field under 16px takes focus, and the zoomed page puts the controls out of reach |
| start | TH-01 ×3 | Thai and CJK language names in a block whose `lang` was `en`, so a screen reader pronounced them with the wrong voice |

Both were repaired — the intake fields raised to `max(1rem,16px)`, and each
language name given its own `lang` — and `scripts/slop-gate.mjs` now runs the
checker over every route as part of `npm run verify`, failing on an S0 or an
S1. The gate was seen red on a reintroduced defect before it was trusted.

S2 and the advisories are printed, not gated. The guide calls S2 a "minor
tell", and gating every tell is how a gate cries wolf.

**This product's override.** The guide's rule 9 says to run the checker
"locally (free; never spends Actions minutes)". The cost reason holds — three
routes take about thirty seconds against a thirty-five minute budget — but the
reason the rule gives does not survive contact with what happened here: run
locally and by anyone, the findings sat unread for as long as the checker
existed. The guide's own Appendix B instruction ("validate with Appendix B
fixture before trusting it") is honoured by `npm run slop:selftest`, which is
in the release path, so the checker that gates is the checker that has been
validated against its fixture. Seven S1 findings that nobody acted on are
worse than thirty seconds of Actions.

The guide's §7 chrome row and §9 tap tiers are the rules this checker
carries; the product's own measurements are in `scripts/lib/`. Two checkers
that answer the same question two ways is how a page passes one and fails
another, so the guide's checker is used for what only it can see — locale
typography, print, focus zoom — and the shared classifier owns the geometry.

### 3.7 Waivers — the owner's instrument, not a hole

`docs/design/slop-allowlist.json` holds the owner's rulings on individual
findings, in the guide's §13.3 schema:
`{pattern, selector, reason, styleAnchor, expires}`.

An entry is honoured **only** when it names a reason, points at a section of
`STYLE.md` that actually exists, and has not expired. A waiver with no reason
and no expiry is not a waiver; it is a hole with a nice shape. A waived finding
is still printed in the report, marked as waived — recorded, not hidden.

The list ships **empty**. A finding that the owner has not ruled on is not
waived, and the release path says so.

### 3.9 The geometry sweep reads every language the product ships

The MSH audit read one language per run, and the release path ran it in
English. This product ships five (th, en, zh-CN, ja, ko), and they lay out
differently — a translated label is a layout. **A PASS in English is not a PASS
on the Thai page.**

What the other languages found, on the same build and the same nine stages at
three widths:

| language | what the English sweep could not see |
|---|---|
| th | a **312px flat empty band** under the landing page at 390px — the Thai motto is one line instead of two, so the fixed-height reel left the bottom third of the screen blank (B4 void, over the limit) |
| zh-CN | the same band, plus the recap's three action buttons at **31px** in a dense row (the dense tier is 32) |
| ja | the same three recap buttons at 31px |
| ko | the same band and the same three buttons |

**Decision:** `scripts/msh-audit.mjs` sweeps **every shipped language**
(`LANGUAGES` in `scripts/lib/gate-budgets.mjs`) in the release path. Each
language writes its own evidence under `review/msh-geometry/<lang>/` with its
own baseline — Thai chrome is not English chrome, and a ratchet that compares
them is noise — and the roll-up `review/msh-geometry/verdicts.json` says which
languages were read at all. The readiness document is derived from that
roll-up, and a language that was not measured is **NOT MEASURED**, not a pass.

The cost is real and is paid: five languages take about ten minutes against
the thirty-five minute budget. It buys the two defects above, which an English
sweep would have shipped.

The product audit — the Book's ship gate on the course route — still reads
English only. That is stated in the readiness document rather than hidden.

---

## 4. What is genuinely new, and therefore what a new instrument must measure

Nine families have no instrument anywhere in this repo. They are also the families
that bite hardest here, because the product is **trilingual** (th, en, zh-CN, ja, ko),
**form-heavy**, **chart-bearing** and **ships as physical reports**.

| Gap | Why it bites this product |
|---|---|
| TH-01/02/03 Thai typography | `dist/course/course.css` sets a Thai font stack but has **no** line-height, letter-spacing or font-style rule for `:lang(th)`. `STYLE.md:47` asks for "generous line-height" and gives no number. The guide gives one: ≥1.5 body, ≥1.3 heading. |
| TH-05 rendered Thai face | A computed font stack is not the face the reader sees. The guide §18.9 requires CDP `CSS.getPlatformFontsForNode`. Nothing implements it. A missing Thai subset is **tofu**, and tofu is a hallucination of a script. |
| FM-01 iOS focus zoom | Safari zooms any focusable field under 16px and the layout bleeds. The game has a birth form and a settings dialog. |
| FM-02/03/04 labels, input mode, error state | The intake and settings surfaces are forms. Placeholder-as-label is a silent defect. |
| DV-01…DV-08 data-viz | The recap graphs and the economy screens claim numbers. A truncated axis or a missing unit is a false claim, which is law 3. |
| PR-01…PR-08 print | The owner ships A4/A5 reports and PDF handouts. Chrome and map controls must not print; Thai must not tofu in the PDF. |
| SP-03 duplicate sections | The content-wave pattern (19 `-copy.js` files, 7 `-encounters.js`) makes repeated sections a live risk. |
| SP-12 text spill | Thai strings are long and unbroken. A spilled tone mark is a clipped character. |
| SP-14 scroll sweep / traps | `msh-audit.mjs:54` measures `scrollers` and then never gates it. |
| AX-04 heading hierarchy | One h1, no skipped levels. Cheap, and the guide states it. |
| MO-07 reduced motion | The product honours `prefers-reduced-motion` in JS in 8+ places but has **no CSS media block**. |

---

## 5. Where the guide is superseded by this repo

The guide is a general law for any product. This repo already holds stricter or
different rules. Where they differ, **the repo wins** and the guide is read as
background.

| Guide | Repo | Which wins |
|---|---|---|
| ≥60% map share of the first screen (MP-01) | This is not a map product. `check-preview-freshness.mjs:13` requires the **world** to be ≥70% of the width at ≥1280; `check-control-bench.mjs:13` requires the bench ≤35% of the world height | Repo. The world is the hero (`STYLE.md:3`). |
| Top/bottom bar ≤56px (MP-02) | The Book's chrome-share band (§3.1) | Repo |
| Emoji as icons = 0 (ST-07) | `STYLE.md` keeps the owner's marks (`✓ ★ ✗ ↑↓`) | Guide §9.5 — named marks are not emoji |
| Inter and friends banned (NG-05) | `STYLE.md:22` fixes Jost (Latin) and Prompt (Thai) and says "Preserve existing Jost/Prompt roles pending an actual typography proof" | Repo, and the guide's O22 script-face exemption applies |
| ≤2 font families | `STYLE.md` names five: Jost, Prompt, Noto SC/JP/KR, and the root route loads Source Sans 3 + JetBrains Mono + IBM Plex Sans Thai | Repo for the named ones; the root route's extras are an **open item** (see the plan) |
| Map MSH (pins, centroids, depth) | Not a map product | n/a |
| "Score /100, ship ≥85" (O2) | The Book's verdict block: PASS / REVISE / BLOCK | Guide O2 — no scores, ever |

---

## 6. The ratchet rule

The Book's `msh-audit.mjs:5` says it: *"Budgets are a ratchet: lower them as screens
compact, never raise them."* This binding inherits that and adds the part that was
missing.

1. **A threshold is a finding until it has been seen red.** A new check must be run
   against a fixture with the defect planted and against a fixture without it, and
   both results recorded. A check that has never failed is not a check.
2. **A threshold is never raised to make a page pass.** If a page fails, the page
   changes or the owner writes a waiver (`{pattern, selector, reason, styleAnchor,
   expires, owner, auditor}` — the guide's §13.1 schema).
3. **A gate lands only after its baseline exists.** The nine gap families in §4 have
   no baseline yet. They land as a **report** first — they emit into
   `review/<topic>/` — and become a **gate** only once the owner has seen the
   baseline and agreed the number. A gate introduced on a page that has never been
   measured is a gate that blocks everything for no reason.
4. **The one effective path is `npm run verify`** (`package.json:11`) and its
   workflow `.github/workflows/verify.yml`. `npm run probes` is **not** in CI.
   A new gate that is not in `verify` does not exist.

---

## 7. The drop-in block

`AGENTS.md` carries the guide's block verbatim between
`<!-- slop-field-guide:v3 -->` and `<!-- /slop-field-guide:v3 -->`, with one line
added that names this binding:

> Full guide: `docs/design/SLOP-FIELD-GUIDE.md`. Binding to this product:
> `docs/design/SLOP-BINDING.md`. Read both before any UI work or review.

The markers let a script find the block and upgrade it, the same convention as
Non-Slop's `decision-geometry:v1`.

---

## 8. Provenance

Guide: "DESIGN-SLOP & LAYOUT-HALLUCINATION FIELD GUIDE — Dr Non Arkara's edition",
v2026.12-non.3, 3 December 2026. Vendored byte-for-byte; the guide's own §16 holds
its credits and provenance, including Mitchell Romney's eight giveaways and the
designers he cites, Damir Sokolovsky's unslop methods, and Dr Non Arkaraprasertkul's
MSH, glance path and kinetic grids.

This binding is Life2.0's. It is a product decision, not the guide's.
