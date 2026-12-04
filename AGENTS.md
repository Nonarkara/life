# The three laws of Life2.0 (owner, 10 November 2026)

These outrank every plan in this repo. A change that breaks one is a defect, whatever else it adds.

1. **Better than the viral one.** Better graphics, a better story, or a deeper mirror; ideally all three. Every life is built as a story: it builds, a big twist drops it, and it comes back round to a reckoning before the end. Choices are the platform for what follows, so a decision must be able to send a life completely astray.
2. **No two lives alike.** Hundreds of players must never get the same life. One decision branches to a different route. Guard: `npm test` plays hundreds of lives and fails if any two match, if lives share too many scenes on average, or if any scene outside childhood reaches too many lives. Measure before claiming variety.
3. **No hallucination, spatial or factual.** Every screen has one place for the eye to start and a clear order after it. The verdict is the title; nothing competes with it. A page that does not know where to start also lies about its content, its economy and its use of the screen. Prove it on a rendered screenshot at 390 x 844 and 1440 x 900. Facts carry a source or are not stated.

# Life — permanent design constraints

**Read `THE-BOOK.md` first. It is canon.** Non's design scripture — MSH, anti-slop, glance path,
hierarchy, kinetic grids, spatial honesty and the ship gate. Load it before designing,
building, reviewing or shipping any interface, map, deck or visual; walk B1–B18 before you
merge and name an auditor who is not the builder. `STYLE.md` protects deliberate style and
never waives the ship basics.

Read `context.md` and `DESIGN-RULES.md` before changing any interface.
For work from another agent or checkout, read `INTEGRATION-STATUS.md` first.
Verify ancestry and actual diffs; historical handoff reports must not overwrite later repairs.
Apply the anti-slop-design skill. The owner's current direction preserves the
palette and mood; it rejects redundant information and invented spatial demand.

Treat the rules in DESIGN-RULES.md as release requirements, not suggestions.
Preserve the live world, charts, controls, saved lives and multilingual access.
Do not call a source scan, build or automated test a visual approval.

**Measure the tree that is actually served.** The build writes a new `out/` by
renaming, so a preview server already running on 4219 can keep serving the
previous build's directory, and a render or a probe then measures stale bytes.
After `npm run build`, restart the server and assert the subject exists before
measuring it. The build id in `build.json` is a content hash of the output:
compare it with the live `build.json` to prove which tree is deployed.

<!-- slop-field-guide:v3 -->
## Design slop & layout hallucination (Non's law)
Edition: Dr Non Arkara's edition · linkedin.com/in/drnon · canonical Nonarkara/Non-Slop.
Full guide: `docs/design/SLOP-FIELD-GUIDE.md`. Binding to this product:
`docs/design/SLOP-BINDING.md`. Read both before any UI work or review.
Precedence: human task & contrast > repo STYLE.md > Non-Slop MSH.md / ANTI-SPATIAL-HALLUCINATION.md > this guide > framework defaults.
Slop = a default nobody chose. Style = a choice somebody made. Never strip Non's voice, humour, colour or signature.
Three "spatial hallucinations": layout MSH (unjustified space), geometry faults (overflow/occlusion), map MSH (invented lat/lng). Never mix.
1. Render it. Geometry is never judged from source. Capture 320, 390, 768, 1024, 1440 (+1920 --wide).
2. Finding = pattern ID + selector + measurement (or file:line, or screenshot region). "Looks generic" is not a finding.
3. Compact first: task fits first screen; scroll only for interesting detail; symbols over prose; boxes fit content (≤2× width, ≤1.6× height).
4. Map/data: map ≥60% first screen, top/bottom bars ≤56px each, nothing covers map on load.
5. Logos sit directly on the page surface: no box, border, chip, pill, shadow or backing panel, ever.
6. Eight giveaways banned unless STYLE.md names them (NG-01…08, Romney specimens §6.2). Banned faces: NG-05. House: Jost/Josefin Sans/League Spartan; Thai Prompt/Kanit.
7. Subtract before add: ≤15 boxes, ≤3 shadows, one radius system, ≤5 pills, ≤8 type sizes, no emoji icons, no decorative gradient/glass, no first-load modal.
8. Thai/Chinese first-class: lang per block, Thai line-height ≥1.5, no tracking/italics on Thai/CJK, grapheme-safe truncation, ~1.5× English length for Thai.
9. Run `node tools/slop-check.mjs <url> [--map] [--wide] [--shots]` locally (free; never spends Actions minutes). Reference build: Appendix A; validate with Appendix B.
10. Builder ≠ auditor. Different agent (msh-auditor) reports Verdict PASS/REVISE/BLOCK, auditor, URL, widths, langs, findings, kept-on-purpose, unverified.
11. Never invent data/proof, rename product, reorder sections, or "fix" by deleting earned content. Handwriting credited "Dr Non's own handwriting".
12. No scores, quotas or AI-likeness percentages. Evidence + independent reviewer decide. Repairs follow runbooks (§17); measurements follow §18.
13. Resolutions O16–O23: hit-area ≠ visual box; script faces don't count toward ≤2 families; data cells aren't boxes; consent = slim band; shipped-locale stress = real (S1).
<!-- /slop-field-guide:v3 -->

**This product's overrides.** `docs/design/SLOP-BINDING.md` binds the guide to
`THE-BOOK.md`, `DESIGN-RULES.md` and `STYLE.md`. It resolves the chrome-cost, tap-target,
box-fit, logo-boxing and page-height definitions that two instruments measured two ways,
and names which existing instrument governs each rule. Read it before adding a check —
this repo already owns the instruments, and a new report format is itself slop.

**The budgets live in one place: `scripts/lib/`.** `gate-budgets.mjs` holds every
number, `page-measure.mjs` holds the one measurement both instruments take in the
browser, and `gate-rules.mjs` holds what a measurement means. `audit-product.mjs` and
`msh-audit.mjs` both import all three. Never write a threshold into a script; two
scripts with the same number in them is how a page passes one gate and fails another.

**Every driver is classified in `scripts/instruments.json`** — gate, release record,
reporter or tool — and `tests/course/instruments.test.mjs` checks that the
classification is true of the code: a gate must be able to fail, a release record
must prove its capture is current or say it is superseded, and a gate that claims to
run in the release path must really be called by `npm run verify`. A driver that
silently exits 0 is a gate that does not exist.

**The shipped design-slop checker runs in the release path.** `scripts/slop-gate.mjs`
runs `tools/slop-check.mjs` over every shipped route and fails on an S0 or an S1.
It did not used to run at all, and the findings it reported — an intake form that
made iOS zoom on focus, and Thai and CJK text in an English block — sat unread in a
directory nobody opened. A checker whose findings nobody sees is a reporter
wearing a gate's name. S2 tells and advisories are printed, not gated: the guide
calls them tells, and gating every tell is how a gate cries wolf.

**The one effective path is `npm run verify`.** A gate that is not in that script, and
in `.github/workflows/verify.yml`, does not exist. It runs the build, the tests, the
slop checker's own tests, the i18n guard, the browser probes, the product audit and
the MSH audit — and the workflow calls nothing else, so a pull request runs exactly
what a push runs.

**The geometry sweep reads every language this product ships.** Thai, Chinese,
Japanese and Korean lay out differently, and an English sweep does not speak for
them: the Chinese sweep found a 312px void under the landing page and a 31px tap
target on the recap, both invisible to the English sweep on the same build.
`scripts/msh-audit.mjs` therefore sweeps all five (`LANGUAGES` in
`scripts/lib/gate-budgets.mjs`), each language with its own baseline under
`review/msh-geometry/<lang>/`, and the roll-up `review/msh-geometry/verdicts.json`
says which languages were read at all. A language nobody looked at is **NOT
MEASURED**, never a pass.

**A translated label is a layout, so no measurement may be language-dependent.**
The chip test used to count *characters* to decide whether a box was a chip: the
same seven-tab strip is 47 characters in English and 25 in Chinese, so only the
Chinese one was measured as a chip stretched across the screen. It now counts
*labels* — the box's text-bearing children — and the law lives in
`scripts/lib/gate-rules.mjs` (`chipLike`), so both instruments and the tests ask
the same question. One label is a chip, two or three stranded items are a sparse
row, four or more is a row whose items are measured on their own.

**Every rule must be seen red.** `tests/course/gate-rules.test.mjs` holds a fixture
for each rule in `scripts/lib/gate-rules.mjs`: a measurement that must produce exactly
the finding it is named for. A rule with no fixture, or a fixture that has never
failed, is a rule that cannot fail — and a guard that cannot fail is worse than no
guard, because it reads like a rule on the page. (Two such rules were found by
reading the code, not by running it: the phone-nav rule read a budget that did not
exist, and a shadowed array left the report's "checks that passed" permanently
empty.) Read the rule you are about to trust; the number it reads must exist.

**Local evidence and deployed evidence never overwrite each other.**
`review/product-audit/` is the local gate's evidence; `review/product-audit-live/`
is the deployed site's. A local run must never write over the record of what was
published.

**A generator writes only the file it owns.** `RELEASE-READINESS.md` is derived
by `node scripts/release-readiness.mjs`; `RELEASE-HISTORY.md` is hand-kept,
release by release, and no script may write it. Two tests hold that line, and
both are seen red on a clobbering write before they are trusted.


<!-- non-slop:start -->
## Design quality: Non-Slop
Before any UI, page, dashboard, deck or visual work, read `.non-slop/AGENTS.md` and follow it.
`STYLE.md` lists this repo's deliberate choices: it wins over every generic rule, and nothing listed there is stripped.
Check with `node .non-slop/bin/non-slop.mjs scan .` (and `render <url>` when Playwright is installed). A different agent or person reviews; never self-review.
<!-- non-slop:end -->
