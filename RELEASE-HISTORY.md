# Current release and integration record

> **This file is the release HISTORY.** It was hand-kept, release by release,
> and it says so: each section below describes the release it was written for.
> The CURRENT state of a build — what the gates say about it, whether the host
> serves it, what is still unverified — is derived, and it lives in
> [RELEASE-READINESS.md](RELEASE-READINESS.md), which
> `node scripts/release-readiness.mjs` writes from the gates themselves.
> A hand-written current-state file goes stale the moment the code moves and
> nothing notices; that is why the current state is derived and the history
> is not.

See [INTEGRATION-STATUS.md](INTEGRATION-STATUS.md) for the canonical integration
inventory and latest source/build evidence. Historical sections below describe
specific releases; their former open items and test counts are not the current
state. Do not use an older handoff as a merge target without ancestry/diff review.

Current audit evidence: [integration review](review/integration-oct28/REVIEW.md).

---

# 2524 — 26 December 2026 · Every life begins in 1981, and the pick makes the story (live · build `f74f75573b3f`)

The owner played the reading-order build and said it was boring. Measured over simulated lives, the
five-year pick changed the next question in 7% of chapters. The owner then renamed the game.

- **Name.** 2524 replaces Life2.0 on every route, card and language. `scripts/name-guard.mjs` now fails on the old name.
- **One year.** New lives start in 1981; the birth-year choice left the setup page. Older saves, shared births and
  the July 1997 episode keep their own year.
- **Picks.** `dist/course/picked-scenes.js`: what is put first at 15, 20 and 25 always opens its own scene five years
  later, and its answers come back ten or more years on. Measured over 250 lives: 747 of 747 picks opened their scene.
  A calling that is due at the same age follows it instead of being lost.
- **Why this, why now.** The line above a scene's title says which pick or which age it comes from.
- **The years ahead.** Each chapter names its time in things: payphones, internet shops, a screen in every hand.
- **What this costs.** Fewer different scenes before twenty than when births came from eight eras. The variety
  test asks for the same 90 scenes through thirty-five instead of through twenty.
- **Childhood.** Fourteen scenes of 1991 and 1996 for ages ten and fifteen; a sample of lives now meets 12 different scenes
  at ten and about 32 at fifteen. A separate reviewer read them and its findings are fixed.
- **Thai years (after that build; not yet deployed).** The Thai game counts every year in พ.ศ.; dates inside English source credits and version stamps stay as written.
- **Almanac.** It lists the two sourced lives born in 1981 and only what this player has found; its blank rows are gone.
  The other fourteen sourced lives still open from their links and saves.
- **Thai and Korean.** The Thai play header, plan and year panel count in B.E. Korean particles after a character's name follow the name's last sound.
- **Review.** An independent review blocked the first build (the setup page could not start a life), then asked for
  revisions. Its findings were fixed afterwards; the reviewer has not seen those last fixes.

# Reading order — 25 December 2026 · The boarding-pass law (not committed, not deployed)

The owner played wave 3 and found it "still spatially hallucinated". The gates had passed because they
measured whether boxes fit, never whether a screen had an order, whether its text could be read on the
picture, or how much of it was empty; and the plan fixtures had no birth year, so they were not the
screens a player sees.

- **Law and check.** `docs/design/COMMUNICATION-HIERARCHY.md`; `scripts/lib/boarding-pass.mjs`, applied by
  `npm run msh` to twelve screens, three widths and five languages.
- **Header.** Numbers carry words. Money is rounded instead of clipped. The rates, headlines and climate
  lines that ran past on a tape are listed in the World record.
- **Plan.** Question, three answers, way on. Recorded health and wellbeing are drawn under them on a wide screen.
- **Questions.** A painted question stands in the plan's column; a short one takes the corner the model leaves empty.
- **After an independent review (REVISE).** Paintings are paired with scenes by hand, so a buffalo no longer
  stands in a hospital ward. One-storey shops lost the upstairs windows that floated over their roofs, and the
  old school hall has rooms under it. The plan ends where its words end and the town fills the rest. The record
  opens on its verdict. The World and You records say each thing once. The birth card leads with place and year.
- **After the second and third reviews.** Outcome drawings chosen by category are gone; only authored ones stay.
  The way on is held at the panel's foot when the words outgrow the window. The 1997 episode follows the same
  panel rule. The third review passed build `6eb06ee6d916`; three 320 px phone fixes and plainer CV lists came
  after it and were checked by the builder and the gate only.
- **Leftovers.** Neighbours live on every floor of the cut-open tower. All three answers clear the way on at the
  largest text on a 320 px phone. A tapped answer says its sentence at every text size. You shows one figure per
  skill. World leads with the year and tells a downturn once, in the news and its chart. The flood bill names
  the sum and the household account that pays it, and half a repair costs half. Every line of that question
  now names the household. At extra text the dares show above the way on, and a chosen answer never hides under it.
- **The waiting screen**: on a slow load the first flat drawing of the world appears after a quarter second, says
  "Drawing your town…", and the town comes through it in pixel blocks. A quick load never shows it; with motion off it
  is a plain change. The office has a typewriter until 1995.
  Closed shophouses have one roof. Nobody on the street wears the violet stage costume. The hospital painting shows its cot only in the scene about a baby.
- **Before school, last picture, record, setup, cover.** Each declares one entry point and what follows it.

# Wave 3 — 25–26 December 2026 · Whole model, dares, fewer boxes (live)

Build `052ca67f7591`, made on the Studio on branch `studio/wave3-play-and-frame`
(`c4fa384`) from `a744e55`, promoted to `main`, re-verified (`798/798` unit tests,
`29/29` browser probes), and deployed live to `https://life.nonarkara.org/`.

- **The world:** the town is cut as a whole block and the camera fits all of it.
  Buildings, goals and furniture on the edge are kept whole or left out with
  whatever rests on them. The block holds home and school from age 5.
- **Play:** each chapter offers two optional dares (kept +4 wellbeing, broken −2),
  settled in the chapter story and counted in the recap. The person goes to the
  place the chosen plan names. Simulated percentages appear only after choosing.
- **Interface:** one column beside the world from 1000 px; on phones the plans come
  first and the main action stays at the foot.

**Verified on this build:** 798 unit tests, 29 of 29 browser probes, product audit
and five-language geometry audit with no high or medium findings, slop gate with no
S0 or S1. An independent agent reviewed renders in five passes and gave PASS on the
fifth; the foot-bar spacing, the 768 link margin and the phone height cap changed
after that pass and were checked by the builder and the gate only.

**Not verified:** motion and touch on real devices, native reading of the new Thai,
Chinese, Japanese and Korean copy, and whether a first-time player enjoys it.

**Known and left:** upright windows through a sloping Chiang Mai roof, a lamp post
through one office awning, the job menu shortened in English at 320 px, and the
flood repair text saying "everything you have" while the cost is ฿30,000.

---

# Current state — 25 December 2026 · Orchestrated Wave 1 & Wave 2 release ready for Studio handoff

Build `25bb3d1773f1` (`f96f248`), live at `https://life.nonarkara.org/`. This
orchestration pass synchronized local `main` to `origin/main` after confirming
that every older branch (`codex/*`, `cursor/*`, `wip/*-2026-12-21`,
`studio-backup/2026-12-17`) is superseded and 38–312 commits behind `f96f248`,
and that `/Users/nonarkara/Projects/life/hindsight` (`5eab260`) is already
merged.

**Integrated through `f96f248` (Dec 18–22):**
- Open-ending world view on recap (`13140ad`, `5eab260`)
- Studio Wave 1 (`558a0fd`): Thai grounding, sheltered workplace, crisp cel-3D
  polish, anime encounter plates, ending CTA, and Actions-light CI
- Studio ops & narrow-screen readability (`6d1052d`, `f059bbd`, `ec98b6d`)
- Studio Wave 2 (`f96f248`): Thai cultural cues, pivot anime plates, era arc,
  and recap balance fix

**Verified on build `25bb3d1773f1`:**
- `npm run build` → `out/build.json` = `25bb3d1773f1` (matches live host)
- `npm test` → `776/776` passing (`0` fail)
- `npm run slop:selftest` → `3/3` passing (`0` fail)
- `node scripts/i18n-guard.mjs` → `614` translation calls checked, `0` unserved
- `npm run name` → `246` shipped files scanned, `3` routes checked, `0` failures
- `npm run check:slop` → `OK` (`P0 0 · P1 0 · P2 1`; `69` pre-existing backlog on evidence/source art)
- `LIFE_PROBE_JOBS=2 node scripts/probes.mjs` → `29/29` browser probes passing (`423.1s`)
- Stored hardware MSH/product-audit JSONs on disk remain from Wave 1 (`31db8905da6e`); run `studio-ops/studio-verify.sh` on the Mac Studio after pull to refresh hardware MSH and product-audit receipts for `25bb3d1773f1` (GitHub Actions `verify.yml` also runs the full gate on push).
- Live Playwright check across `/?lang=th`, `/course/`, `/course/?lang=th`, `/course/?chapter=motorbike`, and `/course/july-1997.html?lang=th` → `0` page/console/WebGL errors, `0` failed requests, `0` broken images, `0` horizontal overflow
- `review/deploy-receipt.json` refreshed to `state: "current"` (`local == remote == 25bb3d1773f1`)

**Studio pickup:** pull `origin/main` in `/Volumes/Data/Projects/life/prototype`
and run `studio-ops/studio-verify.sh` before starting generative-AI content
experiments (new question sets, ad hoc models, backgrounds, and context scenes).

---

# Current state — 18 December 2026 · A finished life opens on the world it was lived in

Build `acfc222d9ce7`. The owner's direction for this pass is the game as a
serious game: pictures that tell the story and move the reader, not decoration.

**The ending had no picture.** A finished life opened on a page of prose, a
line chart and a timeline; the world the life was actually lived in sat behind a
button. It now opens on that world — full screen, the place the life ended, with
the record one control away. Every probe that reads the record closes the world
first, exactly as a player does (`tests/fixtures/recap-record.mjs`), and the two
probes that own the ending's contract now assert the new default.

**The chrome ratchet said no, and the threshold did not move.** With the world
open, the recap's bands measured 151px at 390 (17.9% of the screen against an
agreed 14.1%), 89px at 1024 (11.6% against 8.7%) and 89px at 1440 (9.9% against
8.0%) — three blocking findings in every language. Re-baselining would have
raised the threshold to make a page pass, so the chrome was cut instead:

| surface | before | after |
| --- | --- | --- |
| recap-390 | 151px (17.9%) | 73px (8.7%) |
| recap-1024 | 89px (11.6%) | 48px (6.3%) |
| recap-1440 | 89px (9.9%) | 48px (5.3%) |

Two causes, both real. The exit control had been appended inside the time
transport, so at 390 it wrapped to a second row and the header grew from 53px
to 97px. And two bands around a picture the reader came to look at are one band
too many: the app header now steps aside while the ending world is open, and the
world's own band carries the caption, the replay keys, the course view and the
exit. **The subtraction is real and deliberate:** while the ending world is
open, the brand, the age and measures, and Settings / New life / Music are not
on screen. They return when the world closes, which is one control away.

A defect fell out of the change: `balanceRecap` reads `offsetHeight`, so the
record was being balanced while it was hidden behind the world. It is now
rebalanced when the world closes, immediately and again on the next frame.

**Verified on `acfc222d9ce7`:** 773 unit tests, 29 of 29 probes, product audit
PASS (0 high, 0 medium), MSH `BUDGETS_PASS` in en, th, zh-CN, ja and ko, design
slop S0/S1/S2 = 0, readiness PASS with 0 blocking. **Not done:** the independent
B1–B18 walk still has no verdict (the auditor must not be the builder), the four
non-English packs are not certified by native readers, motion feel has not been
judged on real hardware, and this build is not deployed — the host still serves
`790d2e1c9e51`.

---

# Previous state — 18 December 2026 · Orchestration after the multi-agent drift

Build `790d2e1c9e51`, commit `86089cd`, level with `origin/main`. Five days of
other agents' work landed while this session was away — a world-rendering
overhaul, a storytelling pass, co-operative loan and Pattani scenes, place
names that fit on phones. The tree builds what the host serves.

**Everything committed as evidence was stale.** The MSH captures and verdicts
and the product audit named `3febb843aa7e`, the deploy receipt `f9ea2cc8019f`,
the walk sheet `08670d63e353`. A receipt reading `state: current` is not a
fresh receipt. All four now name `790d2e1c9e51`.

**A property that had only ever been proved by hand is now a gate.**
`tests/fixtures/first-visit-*-probe.mjs` — five probes, one per shipped
language — start from an empty browser at 390×844 and play a whole life to its
ending. They fail on any console error, page error, failed request or 4xx/5xx,
require the page to really be in the language asked for, and require the
finished life's transport to be hidden. Each red was seen before the green: a
dead transport at the recap (the defect fixed on 13 December), a console
error, a 404, and an app that stops answering clicks.

**The share promise had never been pressed.** `verify-result-sharing.py`
compares deployed bytes; nothing in the release path touched the button.
`tests/fixtures/shared-life-probe.mjs` presses Copy, takes whatever the UI
actually produced — the clipboard, or the manual fallback when copying fails —
opens that link in an empty browser, and requires the same birth **and** the
road the sharer took. That road is the `them` parameter: age at death, three
measures, and every pivot choice. Seen red two ways: a link that opens a fresh
life, and a link that drops the road.

**Five PRs closed, none merged.** #2, #3 and #7 are superseded — main carries
their fixes by other routes, checked file by file rather than by title. #5
conflicts with the merged world overhaul. #6's product half is already main as
`01c4fd2`; its one unmerged piece is the standalone pixel chapter, which would
need its own audit lane before it could ship. Every closing comment records
what was and was not carried, and the branches are kept.

**The walk sheet was wrong twice, and is right now.** Its claim that the
edition appears in both a top band and a footer was first "corrected" away,
because the printed strings are lowercase in source and uppercased by CSS and a
case-sensitive search found nothing. The correction was itself false. The
landing route does say the edition twice — `Life2.0 · CHAIR SESSION SERVICE ·
SCREEN EDITION 2026` above and `LIFE2.0 · SCREEN EDITION 2026 · V2026.1`
below — and the sheet now says so, with the source strings named so the next
search cannot miss them. The course console has no footer and no edition line.

Open, and not the builder's to close: the edition is still said twice on the
landing route, which is the two-bands-saying-one-thing shape this project has
ruled against before.



Build `08670d63e353` (commit on `main` after `0a09b94`). Codex's claims
verified independently: live bytes byte-identical at all three URLs, 756
tests and 23 probes reproduced, and the save-side rewind cutoff design
holds — refused rewinds leave the checkpoint shelf byte-identical under
every writer refusal kind. A blind audit plus rendered probes found:

- Guide → intake dropped a URL-chosen language on the conditions sheet's
  link (and on every intake link when a saved life exists): the rewrite in
  `manual.js` covered only the overview/bar actions, and only when no saved
  life waited. All internal entry links (intake/course/study) now carry the
  explicit language. The entry probe now clicks the conditions link and
  pins the saved-life overview href.
- After a pack failure at startup, re-choosing the same language never
  retried (announce only on change) and Settings showed the failed language
  while rendering English. Announce now fires whenever the pack is missing;
  the select syncs to the rendered language on open. Probe covers
  abort → English at the deadline → re-pick → Thai, and a pack slower than
  4s landing afterwards.
- `keepPoint` trusted a failed read as an empty shelf: one transient read
  failure wiped every kept review, and a refused verification read after a
  landed write pruned records that had stored fine. A keep that cannot read
  now refuses; a landed write is believed.
- A stale pre-branch tab could overwrite the branched shelf and silently
  lose the branch's own new reviews; `keepPoint` now refuses when the shelf
  belongs to another branch. A fresh keep inside a branch (turning-point
  restore) zeroed the back-count while tagging the record with the branch
  id, defeating the save-side count; it now carries the branch backs.
- `goBack`/`forgetAfter` threw on denied reads and missing
  `crypto.getRandomValues` where every sibling degrades; they now refuse
  cleanly / degrade the branch id. `rewindTo` computes the stale-review
  message from point existence, so a kept-but-invalid review no longer
  borrows the "no longer kept" text.
- `save-recovery-probe` now asserts the abandoned ages stay unavailable
  after reload (mutation-proven: removing the cutoff fails it, where the
  old probe passed).

Verified on `08670d63e353`: 760/760 tests, i18n-guard 603/0, name-guard
243/0, probes 23/23, product audit PASS (0 high, 0 medium), MSH audit PASS
all five languages (0 blocking), class geometry 7/7, slop S0/S1/S2 = 0,
readiness PASS.

Accepted, unchanged: the 4s entry deadline is the definition of
"unavailable" (a slower pack flips English→chosen on arrival, coherently);
cross-tab check-then-set windows in `saveSession` are synchronous turns in
real tabs and cannot interleave mid-write; `keepCurrentPoint`'s ownership
guard remains string-matched only (no fixture drives a stale tab through a
journey advance).

---

# Current state — 14 December 2026 · Independent audit of the Gemini overnight ship

Build `c40f6831627a` (commit on `main` after `15871e6`). Gemini's ship
(`15871e6`, build `3f58cc92f0b8`) was verified independently: served bytes
byte-identical to the local build, all suites green. A blind adversarial
audit of the merge (`6b117c9`), the storage-recovery PR (#12) and the i18n
fix found seven defects, fixed here:

- Desktop landing tabs: the long labels shown at ≥391px ("Conditions & care",
  "Record & research") and the heading "A life, stage by stage" were English
  in all four languages; the new test covered only the phone short labels and
  `i18n-guard` never scanned `dist/start`. Entries added in all packs, the
  guard now scans `dist/start` (603 calls), and the boundary test pins both
  label sets. zh short "Care" was 说明 ("explanation"); now 关怀.
- Boundary guard residuals: hyphen/apostrophe/digit/underscore neighbours and
  punctuation-led keys still rewrote inside longer tokens
  ("Car-like" → "รถยนต์-like", "210 / 10 points" relabelled). The guard now
  covers every non-whitespace key edge with the word class `words()` defines,
  and uses a capture group instead of a lookbehind (Safari <16.4 throws when
  constructing one; `translate()` has no catch).
- A corrupt checkpoint point (legacy shape, no seed) threw inside
  `encodeBirth` at startup (`metFor` unguarded in `game.js`), bricking a
  valid save. Malformed points are now dropped at decode, `encodeBirth`
  refuses a non-integer seed in both branches, and `pointsFor` treats an
  unreadable kept birth as an empty record.
- A refused rewind whose restore write was itself refused (quota) silently
  lost the later kept review and spent the back-count. Restore now verifies
  and degrades by pruning earliest reviews first.
- A stale rewind pick showed the storage-failure message; it now says the
  review is no longer kept, distinguished by point existence at the call site.
- The Mitr poster override could displace bank/director (sourced-history)
  scenes; it now yields to them like the other protected kinds.
- Probe harness: default concurrency 4→2 (the 180s kills Gemini hit by hand),
  and a suite-timeout kill now retries once like a navigation timeout.

Verified on `c40f6831627a`: 755/755 tests, i18n-guard 603/0, name-guard
243/0, probes 22/22 at default concurrency, product audit PASS (0 high,
0 medium), MSH audit PASS in all five languages (0 blocking), class geometry
7/7, slop gate S0/S1/S2 = 0, readiness PASS. Every new test was seen red on
the code it replaces.

Still open, unchanged: the `validStory` Mitr exception intentionally admits
legacy pendings from unknown-year saves (restricting it would orphan them);
HTML text in `dist/start`/`dist/intake` is pinned by tests for the nav and
heading, not by the guard's `.js` scan; lookbehind literals remain in
`kin.js` and friends (pre-existing, no stated browser floor).

---

# Current release — 29 November 2026 · Offline play

Build `7ede9041d37a` adds an optional offline download in Settings for ordinary
lives and July 1997. The probe covers interruption, retry, tab closure, offline
reload, episode replay, and recovery of an independent ordinary save. Hosted
Chromium and WebKit passed. Independent visual review verified fit, focus and
retry in Thai Extra. See
[INTEGRATION-STATUS.md](INTEGRATION-STATUS.md) for rollout scope and [PLAYTEST.md](PLAYTEST.md)
for the physical phone, native Thai, and M3 pacing checks.

---

# Previous state — 29 November 2026 · Road-stop and recap follow-through

Build `95099ffbbd0a` was the verified release tree. It keeps Advance reachable
in Thai Extra, makes the stop picker visible on its first tap, and credits stops
after play. The recap retains an open Life Card across late localization and
restores the route before Score on a phone. The two affected paths now have
rendered regression checks in the required CI smoke suite.

Preflight evidence includes 660 unit tests, seven class geometry gates,
5,400 simulated lives with zero invalid or unfinished runs, and independent
visual review at 390 × 844, 844 × 390, 1024 × 768, and 1440 × 900.
Dependency and secret scans were clean across the installed lockfile and the
commits under review, respectively.

---

# Earlier release — 29 November 2026

Build `df9781431b9a` is live at https://life.nonarkara.org (Cloudflare Pages project
`life`, branch `main`). 659 tests and 17/17 browser probes pass (`46.8s` wall-clock,
down from `373.5s`).

This release builds on the 28 November two-stack recap (`2755f3e`): it closes the
`school-preview` live timeout and slow-network birth-card stall, removes the
remaining S-curve and ML-jargon widgets/copy from `ending.js` and `life-plan.js`,
connects dealt CV life goals and Tokaido Thai road stops (`#chapter-stop`) into
ordinary adult chapter play, and fixes five gameplay/narrative defects surfaced by
a full birth-to-80 phone playthrough (92 unmapped `connection`/`school`/`study`
encounter badges previously defaulting to `MONEY`, repeated back-to-back household
TB/fever popups, undated mid-chapter market/league prompts, age-20 `three-roads`
calling collisions, and the `฿0` log discontinuity in `lifeArc` twist selection).

Measured on the served tree: 659/659 tests pass, 17/17 browser probes pass,
geometry gates pass 7/7, `i18n-guard` checks 582 calls with 0 unserved,
`event-gap` reads 995/0, `pack-coverage` reads 264/0, and live `audit-product.mjs`
reports 0 high, 0 medium.

Not certified, and carried forward as open work: touch input on a physical phone;
frame rate on M3 hardware; multi-person human playtesting (including native Thai
copy review).

---

# Historical state — 28 November 2026

Build `94392fd375fe` is live at https://life.nonarkara.org (Cloudflare Pages project
`life`, branch `main`, deployment `5e9cf136`, source `5283b2f`). 656 tests pass.

This release audits the commercial-polish release that shipped before it — the
Almanac, the 16 sourced historical lives, the July 1997 episode — by running
the closing screens in Thai, and fixes what the run found. The audited release
passed its own gates (652/652 tests, 7/7 geometry, the MSH budgets, the truth
prover); its guard simply could not see these faults, because a dictionary-level
test cannot see a sentence the product assembles from pieces.

What the run found on the closing screens: the record of a life was assembled
from English sentences the dictionary never held (89 of 995 event strings across
60 played lives); the console printed the literal word `road-list` on the page,
because a class name was passed where the text belongs; the road not taken was
named by its machine id ("instead of accept — money +0 ฿"); the console's reader
kept the accessible name "History" while its button read Thai; and the canonical
lives' source labels, the childhood skill labels and the ending's metric names
never reached the dictionary at all. All fixed at the composition site and in the
dictionary: 106 new phrases in Thai, Simplified Chinese, Japanese and Korean,
8502 in all.

Three guards, each of which can fail: `scripts/i18n-guard.mjs` checks that every
translation the product asks for is one the four packs can serve and that no
string reaches the screen without a route into the dictionary;
`tests/course/i18n-closing.test.mjs` reads the closing sentences in four
languages; `tests/course/i18n-narrative.test.mjs` plays lives and reads every
record they show. `scripts/event-gap.mjs` measures the same gap from outside, so
it can be watched rather than argued about.

Measured on the served tree: 656/656 tests pass, 17/17 browser probes pass, the
geometry gates pass 7/7, the MSH audit passes its budgets on hardware, the truth
prover passes 4/4 on the live build, and a sweep of a whole life at the recap
reads **0 English words** across the recap and all eight console sections, where
the previous build showed 8, a machine id and a class name printed as text. The
new surfaces read 0 as well.

Since that release the recap itself has been rebuilt, and `ending.js` has its
DOM test. The recap was read in one grid whose rows both columns shared: the
verdict stood in the left column beside a score column 1,794 px tall, so the
left half of the screen was empty from y=627 to y=2,109 — about 40 % of the
width, for a full screen and a half. Now the life stands on the left, its
numbers on the right, each an independent stack, and the lessons, the full
record and the collection run as a full-width band under them. The collection,
46 silhouettes of what you found, leaves the narrow column it was a ribbon in.
When a long verdict or a many-stop life makes the two stacks disagree, the map
of the life leaves them and takes the full width of the band, where a timeline
of the life belongs anyway. Measured on rendered pixels across five lives at
1024 and 1440, the two stacks now end within 8–141 px of each other, most lives
under 40, against 188–1,467 px before.

`tests/fixtures/ending-dom-probe.mjs` reads the tree the player reads: the two
stacks and the law that they end together, the verdict beats, the metric names
in the reader's language, the aria-label on every point of the chart, the
goals, and the machine names that must never reach the page.

Not certified, and carried forward as open work: touch input on a real phone;
frame rate on M3 hardware; human playtesting. A person's name inside a narrative
sentence stays in Latin on purpose, and a research citation names its source in
the language it was published in, with the page label translated.

Evidence for this release is in [INTEGRATION-STATUS.md](INTEGRATION-STATUS.md), the
28 November 2026 section, and in `review/audit/`.

---

# Current state — 26 November 2026

Build `105baccb8325` is live at https://life.nonarkara.org (Cloudflare Pages project
`life`, branch `main`). 645 tests pass.

This release audits the Thai localization by running the product, and fixes what the
audit found. The dictionary was already complete — every regional household phrase,
every place, every family name, in Thai, Simplified Chinese, Japanese and Korean — but
the sentence the product assembles from those pieces came out half Thai and half
English, because the engine filled a template at the first "in" it found and because
its fallback stitched translated fragments into untranslated ones. The engine now tries
every reading of a template and lets the dictionary choose, and it refuses to show a
sentence with English inside it: one whole sentence or the other.

The guard is now the sentences themselves — every province, every household, four
languages, plus every label a day can print — because a test of the dictionary cannot
see a fault the engine makes. Measured on the served tree: 645/645 tests pass, the
truth prover passes 4/4 on hardware, the MSH audit passes its budgets on hardware, and a
sweep of a real life in Thai reads 0 English words where the previous build showed 5
visible ones and a hybrid birth card.

Not certified, and carried forward as open work: touch input on a real phone; frame
rate on M3 hardware; human playtesting; the 1024 recap screen still leaves about 40% of
its width empty for a full screen; five Playwright probes in `tests/fixtures/` still run
in no script and `ending.js` still has no DOM test.

Evidence for this release is in [INTEGRATION-STATUS.md](INTEGRATION-STATUS.md), the
26 November 2026 section.

---

# Current state — 19 November 2026

Build `ecd5511e8cf8` is live at https://life.nonarkara.org (Cloudflare Pages project
`life`, branch `main`, deployment `f48151db`). 598 tests pass.

This release is the audit of six days of pooled agent work, followed by the fixes that
measurement could prove. It carries: the intake entry view down from 7,602 kB to
1,078 kB and the published output from 85 MB to 54 MB; the ending panel no longer
prints rows of zeros; the "Latest event" disclosure hugs its words instead of spanning
1,004 px; the preview server no longer drops module imports under parallel browser
connections; the SpriteCast receipts and the classroom proof now tell the truth
instead of asserting work that never ran.

Not certified, and carried forward as open work: touch input on a real phone; frame
rate on M3 hardware; human playtesting. (The browser probes in `tests/fixtures/` that
once ran in no script now run with `npm run probes`: a fresh build, a local server, real
Chrome; 7 of 7 pass on 23 November 2026, including a job offer read and answered in Thai.) The "dead rectangle" once reported in the childhood stage was
closed as an artefact of the audit itself: the audit rendered through a software
rasteriser, and on the real GPU the region is painted artwork. The audit now renders on
hardware by default, records the renderer that drew the frame in `geometry.json`, and
prints a warning when it has to fall back to software.

Evidence for this release is in [INTEGRATION-STATUS.md](INTEGRATION-STATUS.md), the
19 November 2026 section, with rendered pixels under `review/msh-nov20b/` (local build)
and `review/msh-live/` (live site).

---

# Release — 12 November 2026: a different life, a camera you can move

Published source a036c2f, build 5b11e4b3887b, Cloudflare Pages deployment
303074a8 (https://303074a8.life-5wz.pages.dev).
Live at https://life.nonarkara.org/course/ .

453 tests pass. The next life is drawn as a different household, class and era
from the one just lived (300 varied draws, no collision, no failure); the
ending offers "Start a different life" beside "Live this birth again"; the
diorama has a player-controlled camera; answers open callings; the tour
caption names the person before the place. Replaying a life keeps the house
you were born in, including for saves from before the birth-class system,
which used to come back in another one. Browser checks at 390 and 1440 and
against the live site reach age 0 with no console warning or error; both public
hosts serve this build.

Not certified: touch input on a real phone, frame rate on M3 hardware, human
playtesting, the camera on tablet widths.

---

# Historical release — 28 October 2026: reviewed MiniMax continuation

Codeafb8334 (main repair418ada2), buildb02dbd45afdc, deployment97ffbdab.
Live:https://life.nonarkara.org/course/ and canonical Pages.
227tests pass; independent source/pixel review closes inspected findings.
23exactassetdigests match both hosts in3consecutivepasses. Actual public
settings/profile/navigation/save verification has no console warnings/errors.
Preserves172approved images and world-first composition; finishes palette pinning
and fixes lifecycle/navigation/period units/contrast/geometry. Sparse and dense
console states fit; full evidence and MSH receipts are in review/minimax-final.
Physical touch and M3hardware performance are not certified.

---

# Historical release — 28 October 2026: cockpit completion

Implementation e766951 (console repair1791a8a), build4ba7e74e270f.
Cloudflare deployment https://a70ec66f.life-5wz.pages.dev .
Live at https://life.nonarkara.org/course/ .

220tests pass with no failures or skips; independent cockpit and standing-art
review cleared. Current financial plan, cash runway, signed/elapsed chart and
five-language controls repaired. Six panels fit the measured laptop viewports;
phone editing task comes first. Full geometry, negative fixture and exact public
asset receipts are in review/deck-release.

Art scope is two accepted male standing poses. The46-request batch and corrected
walking cycle remain unfinished. Broader3D quality, M3performance and human
playtesting are not certified by this release.

---

# Historical release — 27 October 2026: shipping repair

Published implementation8ef5303, builda3525000e796, Cloudflare deployment745f3c8f.
Live at https://life.nonarkara.org/course/ .

Preserves Gemini's30 questions, shared projection engine and childhood scenes.
Repairs simultaneous effort commitment theft, default phone forecast occlusion,
repeated forecast attributes, enlarged Thai number wrapping, swim entry/exit
orientation and school bike teleport/desk clipping. Unsupported swimming/falling
art keeps3D. Saved-life schema and existing history remain intact.

213 tests pass. Independent source and pixel review cleared the bounded repair.
Eight actual geometry cases pass; the prior oversized layout fails an isolated
negative fixture. 13 assets match on three checks per public host. Public browser
retained the existing age15 life and฿1,498; question navigation and childhood
scene fixtures worked without warning/error logs. See review/shipping-oct27/RELEASE.md,
geometry.json, geometry-falsification.json, screenshots and public-assets.json.

This is not a certification of every artwork, hardware FPS or real-human playtest.
Older release records below are historical.

# Previous release — 26 October 2026: World Overhaul & Inhabited Life

Published source 7f79c4c, build 67ec0f7a1bef, Cloudflare Pages deployment 7d9267ca (canonical preview https://7d9267ca.life-5wz.pages.dev and immutable https://6a396e1a.life-5wz.pages.dev).
Live at production custom domain https://life.nonarkara.org/course/ .
This release completes the World Overhaul Plan (phases 1–7):
- Diverse birth regions across Thailand (Khlong Toei, Khon Kaen, Bang Na, Pak Phanang, Samut Prakan, Sukhumvit) and adult relocations abroad (Boston, London, Tokyo, Singapore).
- Region conservation law: exactly one region at every age, preserved across pay, cost, housing and Three.js environments.
- Articulated character diversity: sex roles, skin tone ranges, clothing, regional neighbour variants.
- Phone hero presentation: 3D world takes 57% of screen height (481px / 844px), exceeding the >= 55% constraint, with single-line 40px Thai header with enlarged text.
- Owner's Reference Life: childhood with grandparents in Isan, Bangkok schooling, college, Boston master's, London studies, living-apart partnership caring for parents, low-poly 3D dog adoption at porch/walkway, long novel project, and return to birth home.
- Ending subway-style Route Map and 4-part Ikigai contentment readout.
145 tests pass (0 failures). 3 consecutive SHA-256 byte-matching asset checks across canonical and custom domains. Live browser Chrome CDP headless verification at 390x844, 1024x768, and 1440x900 passed with 0 runtime errors.
Evidence: review/world-overhaul/README.md and review/world-overhaul/*.png.
The earlier records below are retained as history.

## Previous release — 25 October 2026

Published source bc278f9, build45c8e88b629d, Pagesbfcbfe4c. The current release
adds conserved portfolio holdings, shared economic-world history, compact money
controls, Palette material roles and the first inhabited-biography scene milestone.
121tests pass; independent source/rendered review, actual public startup/trades/save
retention and3matching asset probes per host completed.
Evidence: review/biography/PUBLIC-RELEASE.md and review/economy/public-assets.json.
The earlier records below are historical; their deployment/engine gaps are
superseded only by the named evidence above. Overall product superiority and
exhaustive original-game study remain unproven and unfinished.

## Personal console release —25 October 2026

Build `b58148524e8e`: OCEAN/Condition/Five-year goals, compact single-owner HUD,
phone console tabs, original CC0 Music/Mute, effective-age independent residences
and city work, richer miniature districts, and corrected cutaway shader
invalidation.105 tests pass. Real browser chapter30–35, public preparation,
responsive dimensions, five language controls, enlarged Thai, birth containment
and remaining limits are recorded in `review/personal-console/README.md`.
Ikigai is a completed-priority follow-through game proxy, not a psychological test.
Code `dc3c25c` pushed; deployment https://7092d5c4.life-5wz.pages.dev. Canonical
alias then custom domain each pass three consecutive complete served asset hashes
(`review/personal-console/public-assets.json`). Existing/fresh public browser
reloads report offline; public pixel/saved-life verification remains pending.
Local responsive UI and chapter workflow are verified, not substituted for that
missing public browser check. Earlier releases below are retained as history.

## Public graphics release —25 October 2026

Build `befd48c0d958` adds the locally bundled Three.js world, record-based routines,
articulated actors, furniture support, dock-aware framing, architectural cutaways,
compact desktop dock and Settings pause. 78 tests pass. Independent source and
responsive still review cleared this bounded update. Browser workflow, evidence
versions and remaining limits: `review/visual-upgrade/README.md`.

Shipped code: `fc31ca5`; public build: `befd48c0d958`; immutable deployment:
https://1ad434bf.life-5wz.pages.dev. Three consecutive byte-matching boot/bundle/CSS
probes passed on the canonical alias, then https://life.nonarkara.org. The boot
imports the versioned bundle. Bundle SHA-256:
`253cc65ccba0251e6146836ec04865ef3c9e32c474d95caf5438e76cddc457fd`.
An existing custom-domain browser retained its saved age-15 life and now shows a
visible `world-renderer` with the legacy canvas hidden. Pause, overview and return
to 3D were exercised. Reduced-motion screenshots match byte-for-byte while the
unpaused review stays static; the preference was restored. Normal motion resumed
and the caption reached walking home. No warning/error logs were captured.
A fresh alias-origin random intake reached the newborn/family scene with both
parents visible. Evidence: public-3d-verified.png and public-opening.png.
The prior published status below is retained as history.

## Current status —25October2026

Public URL https://life.nonarkara.org is live on Cloudflare Pages. This supersedes
older DNS/private-hosting blockers retained below as history. Buildde58e8f2adc5
contains optional six-needs priorities and completed-chapter evidence;71tests pass.
The direct Pages alias and custom domain report that build, public game bundle
matches local output, and a public birth→10connectionfocus→15sharedstudy walkthrough
shows one recordedsharedmoment. This does not prove full-game completion.

Remaining: shared economic world/investments, relocation, explicit inaction/default
outcomes, richer reciprocal relationships, native editorial review, full art/motion
work and repeated human playtests. Detailed sequence: DISCUSSION-IMPROVEMENTS.md.

# Life 2026 v1 — release evidence and remaining work

23 October 2026. The full objective remains a free public game at
life.nonarkara.org, rooted in the author's novel and stronger through play than
its inspirations. A private review build is progress, not achievement of that goal.

Verified in this build:
- Black womb/countdown opening followed by an inhabited family scene.
- Annual childhood chapters, authored household means and school decisions.
- Previous-year viewing without rewriting outcomes; no allocations before ten.
- Five-year effort reviews; age-gated education/work routes and real cash/learning effects.
- Original character world, coherent daily routines, pause and time speeds.
- Resource histories, named event symbols, modeled comparison and replay.
- English, Thai, Chinese, Japanese and Korean phrase coverage; Thai route UI exercised.
- Independent source and screenshot review at phone/tablet/desktop; rendered work/return frames.
- 49 simulation/translation/path tests pass. Browser opening, memory viewing and independent-work loss exercised.

Not yet achieved:
- Public custom-domain deployment, anonymous access and live-domain verification.
- Exhaustive original-game exploration: two complete original lives studied (91 and32); more branches remain.
- Comprehensive event deck, relationships, family formation, disease/care, recovery and late-life systems.
- Calibrated financial, health or psychological modeling; current values are authored game tuning.
- Whole-life repeated human playtests proving the game compelling and stronger than the original.
- Native editorial review of all five languages, enlarged-text checks across every state.
- Full animation-quality and actor avoidance verification across all scenes.
- Longer-term engine/graphics progression beyond this Canvas edition.

Evidence: review/v1/childhood-source-review.md and its referenced screenshots.
Files named failed-startup-* document the fault, never a visual pass.

24 October increment:62tests pass. Personal ledger/budget, funded purchases,
reserve transfer, housing/commute and evidence-derived CV added; nativeUI flow15
allowance→book/comics/class→budget25%→20project→reserve transfer→near-workhousing
verified. Tablet document1024x768 fits exactly; Thai extra phone inner scroll reaches
last help while world/navigation persist. Screenshots in review/console; dock
replaces owner-rejected oversized half-screen panel. This is not full-game or
public-domain approval. Inherited opportunity/network/admissions mechanics remain
specified rather than implemented. Graphic change is a bounded Canvas refinement.


28October console-height correction:code1c51ae0,buildd62ccb2bf959,deployment261afa50.
228tests,independent review,six-case geometry/restored-failure proof and actual
public UI pass. Canonical and custom domain match25assets in3consecutivepasses.
Dense row22.3%shorter;world+146.55px at1440×900. One action integratedwide,
fallbacknarrow/otherstates; full methods accessible, fonts/saves preserved.
MSH captured+recalled. Evidence:review/console-height/REVIEW.md. This acceptance
covers console height; broader art quality, hardwareFPS and player testing are
not newly certified by this release.

## Round 3 preview verification

Use the Node version in `.node-version` and install from the lockfile with `npm ci`.
For the pinned browser, run `npx playwright install chromium` and set
`LIFE_BROWSER_CHANNEL=chromium`. Locally the probes also accept Chrome via
`LIFE_BROWSER_CHANNEL=chrome`. Run `npm run verify` for build, units, geometry,
and recovery smoke. Run `npm run probes` before serving a release candidate.
The runner prints its verified build identity and rejects a rebuild mid-run.
After preview deploy, run `LIFE_PROBE_BASE=<preview origin> node scripts/probes.mjs`
against that same build. The runner checks the hosted stamp before and between probes.

For an opening comparison, run `BASE=<preview origin> node scripts/measure-opening.mjs`
on each candidate in the same conditions. Output is JSON Lines with cold and warm
measurements for each first-visit path. Thai runs report when a choice is usable
and when Thai text is visible. Chromium records completed encoded transfers across
the landing, intake and course navigations. Timings describe the test profile.
Record actual phone timings and rendered review separately.

Deploy only to the candidate branch, check the served build and critical assets,
and retain the previous immutable deployment for rollback. Reopen representative
older and candidate-written saves during the preview rollback check. Publish to
production after approval of the release evidence.
