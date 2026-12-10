// One law, one place.
//
// Every instrument in this repo reads its budgets from here. A number written
// in two scripts is a number that will drift, and two answers for one
// quantity is how a page ends up passing one gate and failing another.
//
// Precedence (docs/design/SLOP-BINDING.md §5, top to bottom):
//   STYLE.md  →  THE-BOOK.md  →  DESIGN-RULES.md  →  the field guide.
// Where the guide is PROPOSED and scoped to another kind of site, it is
// reported, not gated. Where the guide is HARD, it is gated exactly as written.
//
// The three laws of AGENTS.md are unchanged by any of this: no rule here
// invents a fact, invents a threshold to make a page pass, or lets an
// instrument report a clean screen it never measured.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------- chrome (CH-01 / B2)
//
// The guide §7 row, verbatim: "Fixed+sticky chrome, content sites | ≤18%
// viewport height phones, ≤12% desktop (≈150px @844, ≈108px @900) | PROPOSED".
//
// That row is scoped to CONTENT SITES and is marked PROPOSED. Life2.0's routes
// are app shells (a world and a console), so the figure is the content-site
// reference and it is REPORTED, not gated. Inventing an app-shell share
// threshold would be inventing a third law.
//
// The gate is the Book's own chrome law, which is about FIT, not share:
//   - THE-BOOK §5.6 B2 — "Top+bottom bands fit; sticky offsets counted".
//   - THE-BOOK rule 32 — "Phone chrome stays thin … Slim nav ≤56px".
//   - the ratchet — the band must not grow past what this product agreed to.
//   - a ceiling — a catastrophic regression is still a failure.
//
// The guide states NO tablet figure. None is invented: the tablet tier is
// gated by the fit rules and the ratchet, and the phone/desktop references are
// reported beside it.
export const CHROME_BANDS = [
  'header',
  '.world-head',
  '.world-bottom',
  '.console-nav',
  '.console-actions',
  '.personal-console .tabs'
];
export const CHROME = {
  // The repo's long-standing ceiling for "gigantic stacked identity+title+status".
  ceiling: 0.35,
  // guide §7, reported as the content-site reference.
  reference: { phone: 0.18, desktop: 0.12 },
  // THE-BOOK rule 32.
  phoneNavMax: 56,
  // The ratchet: growth past the recorded baseline by more than this is a finding.
  growth: 0.10
};
export const isPhone = vw => vw <= 430;
export const chromeReference = vw => (isPhone(vw) ? CHROME.reference.phone : vw >= 1024 ? CHROME.reference.desktop : null);

// ---------------------------------------------------------------- box fit (B3 / MSH-02)
//
// THE-BOOK §6.2 row 9 and the guide's O16 agree: ≤2× the width and ≤1.6× the
// height the content needs. O17 defines what a box is: "a container with
// border, fill, or elevation that groups content. Data cells, unchromed list
// rows, table rows, and map markers are not boxes."
//
// The ratio is measured against the LINE BOX the text occupies, not the glyph
// box: a Range's client rect for a text node is the font's content area, so a
// 16px label in a 1.4 line-height measures 18px where it really occupies
// 22.4px. Comparing a box to a glyph box inflates every padded control by
// about a fifth and turns the whole product into a false positive.
export const BOX_FIT = { maxWidth: 2, maxHeight: 1.6 };

// ---------------------------------------------------------------- tap targets (AX-02)
//
// THE-BOOK §6.4: "tap-targets | ≥44×44 CSS px on phone | FAIL".
// The guide §7 qualifies it: "<24px fail; ≥44px **primary** touch".
// The owner's ruling (10 Nov 2026) makes it a three-tier system:
// "an isolated primary action gets 44 px; a dense row of text controls keeps
// 32 px; nothing interactive sits below 24 px".
//
// So the tiers are:
//   floor 24  — every interactive control, at every width (the guide's hard
//               fail; a target below it is hard to hit with a thumb).
//   32        — a control in a dense row (a strip of sibling controls).
//   44        — the screen's primary action: the one focal control (THE-BOOK
//               rule 33, "One primary action per screen").
//
// The 44 tier is NOT applied to every isolated control. The owner's ruling
// scopes it to the primary action, the guide's own row says "primary touch",
// and a blanket 44 on every link would fail the logo and every text link —
// which is noise, and a gate that cries wolf is worse than no gate.
export const TAP = {
  phone: { primary: 44, dense: 32 },
  floor: 24
};
// A control inside a row, tab strip or toolbar is dense.
export const DENSE = '.console-nav,.tabs,.transport,.world-tools,.plan-steps,.plan-seg,.plan-row,.plan-card,.plan-strip,.allocation-row,.event-list,.graphs,.snapshot-stats,.money-pane';

// The screen's PRIMARY ACTION is found by what the control says (THE-BOOK
// rule 33: "verb + object"), not by how big it is — the largest control on a
// screen is often a back button or a disclosure header, and neither is the
// thing the reader is being asked to do. This is the repo's existing
// convention for the primary action (the same pattern B1 uses).
export const PRIMARY_ACTION = /^(answer|commit|choose|begin|continue|start|play|draw|send|next|submit|review|see|read|open|choose)\b/i;

// ---------------------------------------------------------------- per-screen caps (§6.2)
export const CAPS = { fonts: 8, boxes: 15, shadows: 3, pills: 5, radii: 1 };

// ---------------------------------------------------------------- scrollers (SP-14)
export const SCROLL = { maxInnerShare: 0.5 };

// ---------------------------------------------------------------- widths
// THE-BOOK §5.6 names three viewports and the guide's SP-04/SP-12 rules name
// 320 as a phone width to prove.
export const VIEWPORTS = [[390, 844], [1024, 768], [1440, 900]];

// ---------------------------------------------------------------- languages
// The five languages this product ships. The geometry sweep reads every one of
// them: Thai, Chinese, Japanese and Korean lay out differently, and the same
// geometry can be slop in one language and clean in another. The Chinese sweep
// found a 312px void under the landing page and a 31px tap target on the recap
// that the English sweep could not see at all.
export const LANGUAGES = ['en', 'th', 'zh-CN', 'ja', 'ko'];

// ---------------------------------------------------------------- waivers
//
// The owner's instrument for ruling on a finding without editing code (the
// guide's §13.3 schema):
//   { pattern, selector, reason, styleAnchor, expires }
//
// An entry is honoured only when it names a reason, points at a section of
// STYLE.md that actually exists, and has not expired. A waiver with no
// reason and no expiry is not a waiver; it is a hole with a nice shape.
export const ALLOWLIST_FILE = 'docs/design/slop-allowlist.json';
export const readAllowlist = (file = ALLOWLIST_FILE) => {
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'));
    const entries = Array.isArray(raw) ? raw : (raw.entries || []);
    return entries.filter(e => e && e.pattern && e.selector && e.reason && e.styleAnchor && e.expires);
  } catch {
    return [];
  }
};
export const validWaivers = (entries, styleText, today = new Date()) => entries.filter(e => {
  if (!styleText.includes(e.styleAnchor)) return false;
  const expires = Date.parse(e.expires);
  return Number.isFinite(expires) && expires >= today.getTime();
});
// A finding is waived when its rule is the entry's pattern and the element it
// names is the entry's selector.
export const isWaived = (finding, waivers) => waivers.some(w =>
  w.pattern === finding.rule && String(finding.evidence || '').includes(w.selector));
// The waivers that are actually in force: complete, anchored in STYLE.md, and
// not expired.
export const loadWaivers = (file = ALLOWLIST_FILE, styleFile = 'STYLE.md') => {
  try {
    return validWaivers(readAllowlist(file), readFileSync(styleFile, 'utf8'));
  } catch {
    return [];
  }
};

// ---------------------------------------------------------------- the baseline// A gate lands only after its baseline exists (SLOP-BINDING.md §6.3). The
// baseline is the set of numbers this product has already agreed to: the
// weight of a view, and the chrome share at each width. Until it is recorded,
// those two are readings and not gates, and the instruments say so.
export const BASELINE_DIR = 'review/product-audit';
export const readBaseline = (dir = BASELINE_DIR) => {
  try {
    return JSON.parse(readFileSync(join(dir, 'baseline.json'), 'utf8'));
  } catch {
    return null;
  }
};

// The ratchet test for one width. Returns null when it passes (or when there
// is no baseline yet, which the caller reports as "not armed").
export const chromeGrew = (baseline, vw, share) => {
  const agreed = baseline?.chrome?.[String(vw)];
  if (agreed === undefined) return null;
  return share > agreed * (1 + CHROME.growth)
    ? { agreed, now: share }
    : null;
};
export const weightGrew = (baseline, decodedBytes) => {
  if (!baseline?.decodedBytes) return null;
  return decodedBytes > baseline.decodedBytes * (1 + CHROME.growth)
    ? { agreed: baseline.decodedBytes, now: decodedBytes }
    : null;
};
