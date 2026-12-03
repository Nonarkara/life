// One classification, one severity.
//
// The measurement is in `page-measure.mjs`; this file says what a measurement
// MEANS. Both instruments run it, so "B3 fails at 390" means the same thing
// in `audit-product.mjs` and in `msh-audit.mjs`.
//
// Severity follows THE-BOOK:
//   high   — a B-fail (§5.6), a ship-basics fail (§6.4), a page error, a
//            missing named region, a scroll trap, a phone tap fail.
//   medium — a cap (§6.2) or a ratchet breach.
//   low    — a reading, an advisory, or a count the law leaves open.
//
// There are no scores and no percentages of quality. A finding is a rule, a
// place, and a number.

import { CHROME, BOX_FIT, TAP, CAPS, SCROLL, chromeReference, isPhone, isWaived } from './gate-budgets.mjs';

const round2 = n => Math.round(n * 100) / 100;

// The chrome reference (guide §7, PROPOSED, scoped to content sites) is
// REPORTED, not gated. It is returned so the instrument can print it beside
// the measurement; it never becomes a finding.
export const chromeReferenceFor = vw => chromeReference(vw);

// MSH-02's chip test, as a law, so both instruments and the tests ask the
// same question.
//
// "A chip is a short label in a box much wider than it." Two guards keep that
// from firing on things that are not chips:
//
//   - HOW MANY LABELS the box holds. A chip is one. A row of a few items is a
//     sparse row, and Non-Slop's own detector calls ≤3 items in a wide row
//     the suspicious case. A row of four or more is a row: its items are
//     measured on their own, and the container is not the offender.
//
//   - HOW LONG the labels are. The ported detector used the total character
//     count alone, which is a language-dependent proxy: the same seven-tab
//     strip is 47 characters in English and 25 in Chinese, so only the
//     Chinese one was measured as a chip. The count is now per label, so the
//     same geometry is judged the same in every language.
//
// `b` carries: labels (how many labels the box holds), text (total
// characters), width, height, contentWidth and parentWidth.
export const chipLike = b =>
  b.labels >= 1 && b.labels <= 3 && b.text > 0 && b.text <= 24 * b.labels &&
  b.height < 56 && b.width > Math.max(3 * b.contentWidth, b.contentWidth + 140) &&
  b.parentWidth > 0 && b.width > 0.5 * b.parentWidth;

// Classify one viewport's measurement.
//   m      — the object `page-measure.mjs` returned
//   vw     — the viewport width it was taken at
//   base   — the recorded baseline (or null: the ratchet is not armed)
// Returns { findings: [...], reported: {...} }.
export const classify = (m, vw, base = null, waivers = [], ratchetKey = null) => {
  const findings = [];
  const add = (severity, rule, what, evidence = '') => findings.push({ severity, rule, what, evidence });

  // A measurement that measured nothing is a failed run, not a clean screen.
  if (!m || !m.chrome) {
    add('high', 'run', `nothing was measured at ${vw}px — refusing to report a clean screen`);
    return { findings, reported: { chrome: null } };
  }

  // ---------------------------------------------------------------- chrome
  const share = m.chrome.share;
  if (share > CHROME.ceiling) {
    add('high', 'B2 chrome cost', `the chrome bands take ${Math.round(share * 100)}% of the ${vw}×${m.vh} screen (ceiling ${Math.round(CHROME.ceiling * 100)}%)`,
      JSON.stringify(m.chrome.bands));
  }
  // THE-BOOK B2: "Top+bottom bands fit; sticky offsets counted."
  // The same absolute-slack rule as every other ratio here: a band that is
  // 1.6× its content but only wastes 20px is not a finding; a band that
  // wastes half a screen is.
  for (const b of m.chrome.bandFit || []) {
    if (b.ratio > BOX_FIT.maxHeight) {
      const slack = b.height - b.contentHeight;
      add(slack >= 40 ? 'high' : 'low', 'B2 chrome cost',
        `the "${b.sel}" band is ${b.ratio}× the height of its own content`,
        JSON.stringify(b));
    }
  }
  // THE-BOOK rule 32: the phone nav stays slim.
  // CHROME.phoneNavMax — not TAP.phone.isolated, which does not exist.
  // A guard that reads an undefined budget can never fire, and a guard that
  // can never fire is worse than no guard: it looks like a rule on the page.
  if (isPhone(vw)) {
    for (const b of m.chrome.bands || []) {
      if (b.sel === '.console-nav' && b.h > CHROME.phoneNavMax) {
        add('high', 'rule 32 phone nav', `the phone console nav is ${b.h}px tall (the slim-nav limit is ${CHROME.phoneNavMax}px)`,
          JSON.stringify(b));
      }
    }
  }
  // The ratchet: the chrome must not grow past what this product agreed to.
  // A baseline belongs to the SURFACE it was measured on. The landing page
  // and the review stage are different surfaces, and the chrome of one says
  // nothing about the other — comparing them is how a ratchet becomes noise.
  const key = ratchetKey ?? String(vw);
  const agreed = base?.chrome?.[key];
  if (agreed !== undefined && share > agreed * (1 + CHROME.growth)) {
    add('medium', 'B2 chrome ratchet', `the chrome on ${key} is ${Math.round(share * 100)}% of the screen, past the recorded ${Math.round(agreed * 100)}% by more than ${Math.round(CHROME.growth * 100)}%`,
      JSON.stringify({ now: share, agreed }));
  }

  // ---------------------------------------------------------------- box fit
  // MSH-02: "text ≪ its box; control/chip/stat >2× content width or >1.6×
  // content height", measured on bordered/filled boxes, visual box only.
  // The kinds come from the ported Non-Slop detectors.
  for (const f of m.boxes?.fat || []) {
    const name = f.label || f.sel;
    const what =
      f.kind === 'stretch'
        ? `the box "${name}" is ${f.widthRatio}× its content width and ${f.heightRatio}× its content height, wasting ${f.waste[0]}×${f.waste[1]}px`
        : f.kind === 'wide-chip'
          ? `the chip "${name}" is ${f.box[0]}px wide for ${f.content}px of text`
          : f.kind === 'tall'
            ? `the box "${name}" is ${f.box[1]}px tall for ${f.content}px of content`
            : `the box "${name}" is mostly empty (${Math.round((f.fill || 0) * 100)}% filled, ${f.empty}px of slack)`;
    add('high', 'B3 box fit', what, JSON.stringify(f));
  }

  // ---------------------------------------------------------------- caps
  const caps = m.caps || {};
  const sizes = caps.sizes || [];
  // MSH-07 / guide §7: "Type step title:body | ≥1.5×". A screen whose focal
  // point is the world rather than a title has no title:body step to measure,
  // and that is not a failure — it is the rule not applying.
  const titleSize = caps.titleSize ?? null;
  const bodySize = caps.bodySize ?? null;
  const step = (titleSize && bodySize) ? +(titleSize / bodySize).toFixed(2) : null;
  if (step !== null && step < 1.5) {
    // When the world is the hero, the type is not the focal mechanism and the
    // step is advisory. THE-BOOK rule 5: "Something must win" — it can win by
    // being the world, and STYLE.md says the world is the hero here.
    const hero = m.hero ?? 0;
    add(hero >= 0.35 ? 'low' : 'high', 'B7 hierarchy',
      `${vw}px: the title is ${titleSize}px and the body is ${bodySize}px — a ${step}× step${hero >= 0.35 ? ` (advisory: the world is the hero at ${Math.round(hero * 100)}% of the screen)` : ' (it must be 1.5×)'}`,
      JSON.stringify({ headings: caps.headings || [], hero }));
  }
  if ((caps.fonts || 0) > CAPS.fonts) add('medium', '§6.2 type scale', `${vw}px: ${caps.fonts} type sizes (cap ${CAPS.fonts})`, JSON.stringify(sizes));
  if ((caps.boxes || 0) > CAPS.boxes) add('medium', '§6.2 box soup', `${vw}px: ${caps.boxes} boxes on the screen (cap ${CAPS.boxes})`);
  if ((caps.shadows || 0) > CAPS.shadows) add('medium', '§6.2 shadows', `${vw}px: ${caps.shadows} distinct shadows (cap ${CAPS.shadows})`);
  if ((caps.pills || 0) > CAPS.pills) add('medium', '§6.2 pills', `${vw}px: ${caps.pills} pill shapes (cap ${CAPS.pills})`);
  if ((caps.radii || 0) > CAPS.radii) add('low', '§6.2 radius', `${vw}px: ${caps.radii} radii in use (one radius system)`);
  if ((caps.gradients || 0) > 0) add('medium', '§6.2 gradients', `${vw}px: ${caps.gradients} decorative gradients`);

  // ---------------------------------------------------------------- targets
  // The owner's three tiers: floor 24 everywhere; a dense row keeps 32; the
  // screen's primary action gets 44. The 32 and 44 tiers are phone rules.
  const phone = isPhone(vw);
  for (const c of m.taps || []) {
    if (c.inline || !c.w || !c.h) continue;
    if (c.h < TAP.floor || c.w < TAP.floor) {
      add(phone ? 'high' : 'medium', 'AX-02 tap target',
        `"${c.t}" is ${c.w}×${c.h} — under the ${TAP.floor}px floor`, JSON.stringify(c));
      continue;
    }
    if (!phone) continue;
    const need = c.primary ? TAP.phone.primary : c.dense ? TAP.phone.dense : TAP.floor;
    if (c.h < need || c.w < need) {
      add('high', 'AX-02 tap target',
        `"${c.t}" is ${c.w}×${c.h} — ${c.primary ? 'the primary action' : c.dense ? 'a dense row' : 'a control'} needs ${need}×${need}`, JSON.stringify(c));
    }
  }

  // ---------------------------------------------------------------- scroll
  for (const s of m.scrollers || []) {
    if (s.share > SCROLL.maxInnerShare) {
      add('high', 'SP-14 scroll trap', `the inner scroller "${s.e}" owns ${Math.round(s.share * 100)}% of the screen (limit ${Math.round(SCROLL.maxInnerShare * 100)}%)`,
        JSON.stringify(s));
    }
  }

  // ---------------------------------------------------------------- void
  if (m.voidBand && (m.voidBand.to - m.voidBand.from) > m.vh / 3) {
    add('high', 'B4 void', `a flat empty band of ${m.voidBand.to - m.voidBand.from}px on the first screen (a third of ${m.vh}px is the limit)`,
      JSON.stringify(m.voidBand));
  }

  // ---------------------------------------------------------------- overlap
  for (const o of m.overlap || []) {
    add('high', 'SP-04 occlusion', `"${o[0]}" overlaps "${o[1]}"`, JSON.stringify(o));
  }

  // A waiver is the owner's ruling, and it is recorded, not hidden: a waived
  // finding is still listed, with the reason it was waived.
  const waived = findings.filter(f => isWaived(f, waivers));
  const live = findings.filter(f => !isWaived(f, waivers));

  return {
    findings: live,
    waived,
    reported: {
      chrome: {
        px: m.chrome.px, share, vh: m.vh,
        // The content-site reference, reported beside the measurement.
        reference: chromeReferenceFor(vw),
        referenceNote: chromeReferenceFor(vw) === null ? 'the guide states no figure for this width' : 'guide §7, content-site figure (PROPOSED) — reported, not gated'
      },
      boxes: m.boxes?.count ?? null,
      fonts: caps.fonts ?? null,
      pageScroller: m.pageScroller ?? null
    }
  };
};

export { round2 };
