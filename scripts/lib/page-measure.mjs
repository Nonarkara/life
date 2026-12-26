// One measurement, one implementation.
//
// `audit-product.mjs` (raw CDP) and `msh-audit.mjs` (Playwright) both ask the
// page the same questions: how much chrome, does a box fit its text, is a
// control big enough, is there a scroll trap. When two instruments answer the
// same question two ways, a page can pass one and fail another — that is
// not a tight gate, it is two gates wearing one name.
//
// This module is the browser-side source both of them evaluate. It is a
// string because one of the two drivers speaks raw CDP and needs an
// expression, and the other speaks Playwright and accepts the same string.
//
// THE BOX-FIT ALGORITHM IS NOT MINE.
//
// It is ported from the Non-Slop package (`lib/render.mjs`, the
// `stretch-to-fill` / `inflated` / `wide-chip` detectors), which is the
// shipped instrument for this law and was tuned against a measurement of 31
// citizen-built apps. Two things it does that a naive ratio cannot:
//
//   1. IT MEASURES THE BOX AGAINST ITS OWN INTRINSIC SIZE.
//      "Content need" is not the text's rectangle; it is how big the box
//      would be if it hugged its content. The checker asks the browser that
//      question directly (width:max-content, height:auto), measures, and puts
//      the box back.
//
//   2. A RATIO WITHOUT A MEANINGFUL ABSOLUTE SLACK IS NOT A FINDING.
//      A button that is 1.7× its label because it has 6px of padding is not
//      slop. A chip that is 4× wider than its text AND wastes 200px is.
//      Hence the 120px / 40px floors, and the "full-width rows are normal"
//      exclusion.
//
// The corrections below were each found by looking at the screen rather than
// at the number:
//
//  - TEXT IS MEASURED IN LINE BOXES, NOT GLYPH BOXES.
//    A Range's client rect for a text node is the font's content area. A 16px
//    label in a 1.4 line-height measures 18px where it really occupies 22.4px.
//
//  - A BOX IS A BOX (the guide's O17), and the definition is Non-Slop's:
//    a fill that differs from the parent's, three or more borders, a shadow,
//    or a gradient. Data cells, unchromed list rows and table rows are not
//    boxes.
//
//  - THE PAGE'S OWN SCROLLER IS NOT A SCROLL TRAP (SP-14).
//    `main` being 90% of the viewport in an app shell is the page scrolling.
//    A trap is a second scroller inside it.

import { chipLike } from './gate-rules.mjs';

export const measureSource = (opts = {}) => `(() => {
  const OPT = ${JSON.stringify(opts)};
  // The chip law lives in scripts/lib/gate-rules.mjs, next to the other rules,
  // and is inlined here so there is ONE implementation of it. A second copy of
  // this test is how one instrument stops seeing what the other sees.
  const chipLike = ${chipLike.toString()};
  const VW = innerWidth, VH = innerHeight, vw = VW, vh = VH;
  const docTopLimit = VH * 2;
  const PRIMARY = new RegExp(OPT.primarySource || 'a^', 'i');

  // How many labels a box holds. A chip is one; a row of tabs is many. The
  // count has to be of LABELS, not of characters: the same seven-tab strip is
  // 47 characters in English and 25 in Chinese.
  const labelCount = el => {
    let n = 0;
    for (const node of el.childNodes) {
      const s = node.nodeType === 1 ? (node.textContent || '') : (node.nodeValue || '');
      if (s.trim()) n++;
    }
    return n;
  };

  const shown = el => {
    const r = el.getBoundingClientRect(), c = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity !== 0;
  };
  // Laid out, but possibly below the fold: a control the reader reaches by
  // scrolling is still a control.
  const laid = el => {
    const r = el.getBoundingClientRect(), c = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none';
  };
  const parseC = c => {
    if (!c || c.includes('oklch') || c.includes('oklab') || c.startsWith('color(')) return null;
    const m = c.match(/[\\d.]+/g);
    if (!m || m.length < 3) return null;
    return [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1];
  };

  // ---------------------------------------------------------------- boxes
  // O17, measured the way Non-Slop measures it.
  const info = new Map(), boxes = [];
  const bandEls = OPT.bands.map(sel => ({ sel, el: document.querySelector(sel) })).filter(b => b.el);
  const bandSet = new Set(bandEls.map(b => b.el));
  const record = (el, forced) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const bg = parseC(cs.backgroundColor);
    const pbg = el.parentElement ? parseC(getComputedStyle(el.parentElement).backgroundColor) : null;
    const hasBg = bg && bg[3] > 0.05 && !(pbg && pbg[3] > 0.05 && Math.abs(bg[0] - pbg[0]) + Math.abs(bg[1] - pbg[1]) + Math.abs(bg[2] - pbg[2]) < 6);
    const bw = ['Top', 'Right', 'Bottom', 'Left'].filter(s => parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none').length;
    const bgImg = cs.backgroundImage || '';
    const isBox = hasBg || bw >= 3 || (cs.boxShadow && cs.boxShadow !== 'none') || bgImg.includes('gradient');
    const area = r.width * r.height;
    // A real box (O17) is counted as a box. A chrome band that is not a box
    // is still recorded, so its content can be measured, but it is never
    // tested as one: a header with one hairline border is not a stretched box.
    const realBox = isBox && area >= 600 && area <= VW * VH * 0.9;
    if (!realBox && !forced) return null;
    const rec = {
      el, r, cs, forced: !!forced,
      pad: { l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0, t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0 },
      rad: Math.round(parseFloat(cs.borderTopLeftRadius) || 0),
      cArea: 0, bx: [1e9, 1e9, -1e9, -1e9], text: 0, digits: false, media: 0, fs: parseFloat(cs.fontSize) || 14
    };
    info.set(el, rec);
    if (realBox) boxes.push(rec);
    return rec;
  };
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.top > docTopLimit || r.bottom < -VH) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) continue;
    record(el, bandSet.has(el));
  }
  for (const b of bandEls) if (!info.has(b.el)) record(b.el, true);

  // ---------------------------------------------------------------- content
  // Every text and media rectangle is attributed to each ancestor box, so a
  // box knows how big its own content is.
  const add = (node, rect, isText, len, digit) => {
    let p = node.nodeType === 1 ? node : node.parentElement;
    for (let d = 0; p && d < 30; d++, p = p.parentElement) {
      const b = info.get(p); if (!b) continue;
      b.cArea += rect.width * rect.height;
      b.bx[0] = Math.min(b.bx[0], rect.left); b.bx[1] = Math.min(b.bx[1], rect.top);
      b.bx[2] = Math.max(b.bx[2], rect.right); b.bx[3] = Math.max(b.bx[3], rect.bottom);
      if (isText) { b.text += len; if (digit) b.digits = true; } else b.media++;
    }
  };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let n, tcount = 0;
  while ((n = tw.nextNode()) && tcount < 6000) {
    const t = n.textContent.trim(); if (!t) continue;
    const pe = n.parentElement; if (!pe || pe.closest('script,style,noscript')) continue;
    range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter(q => q.width > 0 && q.height > 0 && q.top < docTopLimit);
    if (!rects.length) continue;
    tcount++;
    for (const q of rects) add(n, q, true, t.length / rects.length, /\\d/.test(t));
  }
  for (const m of document.querySelectorAll('img,svg,canvas,video,input,select,textarea,iframe,button')) {
    if (m.tagName !== 'svg' && m.closest('svg')) continue;
    const r = m.getBoundingClientRect();
    if (r.width > 1 && r.height > 1 && r.top < docTopLimit) add(m, r, false, 0, false);
  }

  const contentBox = b => (b && b.bx[2] > b.bx[0]) ? { w: b.bx[2] - b.bx[0], h: b.bx[3] - b.bx[1] } : { w: 0, h: 0 };

  // ---------------------------------------------------------------- chrome
  const bands = bandEls.map(({ sel, el }) => {
    if (!shown(el)) return null;
    // A block that holds the screen's own headline is what the reader came for, not a bar around it.
    if (el.querySelector('[data-rank="1"]')) return null;
    const r = el.getBoundingClientRect();
    const b = info.get(el);
    const cb = contentBox(b);
    return { sel, top: r.top, bottom: r.bottom, height: r.height, width: r.width, contentHeight: Math.round(cb.h) };
  }).filter(Boolean);
  const intervals = bands
    .map(b => [Math.max(0, b.top), Math.min(vh, b.bottom)])
    .filter(p => p[1] > p[0])
    .sort((a, b) => a[0] - b[0]);
  let chromePx = 0, end = -1;
  for (const [t, b] of intervals) {
    if (t > end) chromePx += b - t;
    else if (b > end) chromePx += b - end;
    end = Math.max(end, b);
  }
  // A band must fit its contents (THE-BOOK B2: "Top+bottom bands fit").
  const bandFit = bands.map(b => ({
    sel: b.sel, height: b.height, contentHeight: b.contentHeight,
    ratio: b.contentHeight ? +(b.height / b.contentHeight).toFixed(2) : null
  })).filter(b => b.ratio !== null);

  // ---------------------------------------------------------------- box fit
  // Ported from Non-Slop lib/render.mjs: inflated boxes, wide chips, tall
  // boxes, and the direct stretch test (how much bigger is this than its own
  // content wants to be?).
  const fat = [];
  const seen = new Set();
  const push = f => { if (!seen.has(f.key)) { seen.add(f.key); fat.push(f); } };
  for (const b of boxes) {
    if (b.text === 0 && b.media === 0) continue;
    const area = b.r.width * b.r.height;
    const fill = Math.min(1, b.cArea / area);
    const cb = contentBox(b);
    const lh = b.fs * 1.4;
    const iw = Math.max(1, b.r.width - b.pad.l - b.pad.r), ih = Math.max(1, b.r.height - b.pad.t - b.pad.b);
    const emptyW = iw - cb.w, emptyH = ih - cb.h;
    const txtOnly = b.media === 0;
    const label = (b.el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 40);
    const key = b.el.tagName + ':' + label;
    if (txtOnly && area > 6000 && fill < 0.12 && (emptyH > 4 * lh || emptyW > 12 * lh)) {
      push({ key, kind: 'inflated', label, sel: (b.el.id || b.el.className || b.el.tagName).toString().slice(0, 40), box: [Math.round(b.r.width), Math.round(b.r.height)], fill: +fill.toFixed(3), empty: Math.round(Math.max(emptyW, emptyH)) });
    }
    if (chipLike({
      labels: labelCount(b.el), text: b.text,
      width: b.r.width, height: b.r.height, contentWidth: cb.w,
      parentWidth: b.el.parentElement ? b.el.parentElement.getBoundingClientRect().width : 0
    })) {
      push({ key, kind: 'wide-chip', label, sel: (b.el.id || b.el.className || b.el.tagName).toString().slice(0, 40), box: [Math.round(b.r.width), Math.round(b.r.height)], content: Math.round(cb.w) });
    }
    if (txtOnly && emptyH > Math.max(60, 3 * lh) && cb.h < 0.4 * ih) {
      push({ key, kind: 'tall', label, sel: (b.el.id || b.el.className || b.el.tagName).toString().slice(0, 40), box: [Math.round(b.r.width), Math.round(b.r.height)], content: Math.round(cb.h) });
    }
  }
  // The direct stretch test: ask the browser how big the box would be if it
  // hugged its content, then put it back.
  const cand = boxes.filter(b => b.text > 0 && b.text <= 80 && b.r.width >= 60 && b.r.top < VH * 2 && b.r.width < VW * 0.995).slice(0, 350);
  for (const b of cand) {
    const el = b.el, st = el.style, saved = st.cssText, r0 = el.getBoundingClientRect();
    st.setProperty('width', 'max-content', 'important'); st.setProperty('min-width', '0', 'important');
    st.setProperty('max-width', 'none', 'important'); st.setProperty('flex', 'none', 'important');
    st.setProperty('height', 'auto', 'important'); st.setProperty('min-height', '0', 'important');
    st.setProperty('align-self', 'flex-start', 'important'); st.setProperty('justify-self', 'start', 'important');
    const r1 = el.getBoundingClientRect(); st.cssText = saved;
    const wR = r0.width / Math.max(1, r1.width), hR = r0.height / Math.max(1, r1.height);
    if (r1.width < 20 || r1.height < 12) continue;
    const wHit = wR >= 2 && r0.width - r1.width >= 120, hHit = hR >= 1.6 && r0.height - r1.height >= 40;
    if (!wHit && !hHit) continue;
    const isStat = b.digits && b.text <= 30;
    const parentW = el.parentElement ? el.parentElement.getBoundingClientRect().width : VW;
    if (!isStat && parentW <= 480) continue;
    const label = (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 40);
    push({
      key: el.tagName + ':' + label, kind: 'stretch',
      label, sel: (el.id || el.className || el.tagName).toString().slice(0, 40),
      box: [Math.round(r0.width), Math.round(r0.height)], content: [Math.round(r1.width), Math.round(r1.height)],
      widthRatio: +wR.toFixed(2), heightRatio: +hR.toFixed(2),
      waste: [Math.round(r0.width - r1.width), Math.round(r0.height - r1.height)]
    });
  }
  fat.sort((a, b) => (b.waste ? b.waste[0] : 0) - (a.waste ? a.waste[0] : 0));

  // ---------------------------------------------------------------- caps
  const fontSizes = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!laid(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > docTopLimit) continue;
    // The other record tabs wait beside this one, cut off by its panel. They are other screens.
    if (r.left >= innerWidth || r.right <= 0) continue;
    fontSizes.push(Math.round(parseFloat(cs.fontSize)));
  }
  const sizes = [...new Set(fontSizes)].sort((a, b) => a - b);
  // The hierarchy step is TITLE:BODY, not max:min (the guide §7 row "Type step
  // title:body | ≥1.5×"). A screen whose focal point is the world, not a
  // title, has no title:body step to measure — and that is not a failure.
  const headings = [...document.querySelectorAll('h1,h2,h3')].filter(el => {
    const r = el.getBoundingClientRect(), c = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && r.bottom > 0 && r.top < docTopLimit;
  }).map(el => ({ tag: el.tagName, size: Math.round(parseFloat(getComputedStyle(el).fontSize)), text: (el.innerText || '').trim().slice(0, 30) }));
  const titleSize = headings.length ? Math.max(...headings.map(h => h.size)) : null;
  // The body size is the size most of the page's text is set in.
  const weight = new Map();
  for (const el of document.querySelectorAll('body *')) {
    if (!laid(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    const own = [...el.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim()).map(n => n.nodeValue.trim().length).reduce((a, b) => a + b, 0);
    if (!own) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > docTopLimit) continue;
    const s = Math.round(parseFloat(cs.fontSize));
    weight.set(s, (weight.get(s) || 0) + own);
  }
  const bodySize = weight.size ? [...weight.entries()].sort((a, b) => b[1] - a[1])[0][0] : null;
  const shadows = new Set([...document.querySelectorAll('body *')]
    .map(el => getComputedStyle(el).boxShadow).filter(s => s && s !== 'none')).size;
  const radii = new Set([...document.querySelectorAll('body *')]
    .map(el => getComputedStyle(el).borderRadius).filter(r => r && r !== '0px')).size;
  const pills = boxes.filter(b => b.rad > 0 && b.rad >= b.r.height / 2 - 1 && b.r.height < 44).length;
  const gradients = [...document.querySelectorAll('body *')]
    .filter(el => /gradient/.test(getComputedStyle(el).backgroundImage)).length;

  // ---------------------------------------------------------------- targets
  const controls = [...document.querySelectorAll('button,a[href],select,summary,input,textarea,[role=button],[role=tab]')]
    .filter(laid).filter(e => !e.closest('svg'));
  const tapList = controls.map(e => {
    const r = e.getBoundingClientRect();
    // DENSE is structural: a dense row is a HORIZONTAL strip of sibling
    // controls — a tab bar, a toolbar, a row of chips. A vertical list of
    // seventeen section headers is not a dense row, however many siblings it
    // has. So: at least three siblings, and at least three of them sitting on
    // the same line (their tops within a few pixels of each other).
    const siblings = e.parentElement
      ? [...e.parentElement.querySelectorAll('button,a[href],select,summary,input,textarea,[role=button],[role=tab]')]
          .filter(s => { const sr = s.getBoundingClientRect(); return sr.width > 0 && sr.height > 0; })
      : [];
    const onOneLine = siblings.length >= 3
      ? siblings.filter(s => Math.abs(s.getBoundingClientRect().top - r.top) <= 4).length
      : 0;
    const type = (e.getAttribute('type') || '').toLowerCase();
    const label = (e.innerText || e.getAttribute('aria-label') || e.getAttribute('title') || '').replace(/\\s+/g, ' ').trim();
    return {
      t: label.slice(0, 28),
      w: Math.round(r.width), h: Math.round(r.height), area: Math.round(r.width * r.height),
      dense: onOneLine >= 3 || !!e.closest(OPT.dense),
      siblings: siblings.length, onOneLine,
      // A field is not an action: a slider, a checkbox and a text input are
      // controls, but they are never the screen's primary action.
      actionable: !['INPUT', 'SELECT', 'TEXTAREA'].includes(e.tagName) && !!label,
      // A disclosure header is not an action either.
      primaryCandidate: !['INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY'].includes(e.tagName) && !!label,
      inline: e.tagName === 'A' && !!e.closest('p,li,details,.method,.fine,.hint,.focus-source,.langs'),
      tag: e.tagName.toLowerCase(),
      sel: (e.id || e.className || e.tagName).toString().slice(0, 40)
    };
  });
  // The screen's PRIMARY ACTION (THE-BOOK rule 33: one primary action per
  // screen, verb + object, sized to its label). It is found by what the
  // control SAYS — the repo's existing convention for the primary action —
  // and the largest of those wins. A back button, a disclosure header and a
  // field are not the primary action.
  const primaryCandidates = tapList.filter(c => c.primaryCandidate && !c.inline && !c.dense && PRIMARY.test(c.t));
  primaryCandidates.sort((a, b) => b.area - a.area);
  const primary = primaryCandidates.length ? primaryCandidates[0].t : null;
  for (const c of tapList) c.primary = c.t === primary && !c.dense && !c.inline;

  // The HERO: the largest visible picture on the screen. When the world is
  // the hero, the type is not the focal mechanism and the type-step rule is
  // advisory (STYLE.md: the world is the hero; THE-BOOK rule 5: "Something
  // must win" — it can win by being the world).
  const hero = [...document.querySelectorAll('canvas,img,svg.picture,video')]
    .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < docTopLimit && r.bottom > 0; })
    .map(el => { const r = el.getBoundingClientRect(); return (r.width * r.height) / (VW * VH); })
    .reduce((a, b) => Math.max(a, b), 0);

  // ---------------------------------------------------------------- scroll
  // The tabs lie side by side in a strip: one that is off to the side is not on this screen.
  const beside = e => { const r = e.getBoundingClientRect(); return r.right > 1 && r.left < innerWidth - 1; };
  const scrollables = [...document.querySelectorAll('body *')].filter(e => {
    const c = getComputedStyle(e);
    return /(auto|scroll)/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 2 && laid(e) && beside(e);
  });
  const docScrolls = document.scrollingElement && document.scrollingElement.scrollHeight > document.scrollingElement.clientHeight + 2;
  let pageScroller = null;
  if (docScrolls) pageScroller = document.scrollingElement;
  else pageScroller = scrollables.find(e => !scrollables.some(o => o !== e && o.contains(e))) || null;
  const scrollers = scrollables.filter(e => e !== pageScroller).map(e => ({
    e: (e.id || e.className || e.tagName).toString().slice(0, 30),
    client: e.clientHeight, scroll: e.scrollHeight,
    share: +(e.clientHeight / vh).toFixed(2), inner: true
  }));

  // ---------------------------------------------------------------- void
  const painted = 'header,.world-head,.world-bottom,.console-nav,.console-actions,.console-panel,.deck-panel,canvas,h1,h2,p,button';
  let voidBand = null;
  for (let y = 0; y < vh; y += 12) {
    let ink = false;
    for (const el of document.querySelectorAll(painted)) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= y && y <= r.bottom && r.width > 40) { ink = true; break; }
    }
    if (!ink) { if (!voidBand) voidBand = { from: y, to: y }; else voidBand.to = y; }
    else if (voidBand) voidBand = null;
  }

  // ---------------------------------------------------------------- overlap
  const blocks = [...document.querySelectorAll('h1,h2,p,dd,li,button,label')].filter(shown).filter(e => !e.closest('summary'));
  const overlap = [];
  for (let i = 0; i < blocks.length && overlap.length < 6; i++) {
    for (let j = i + 1; j < blocks.length && overlap.length < 6; j++) {
      const a = blocks[i], b = blocks[j];
      if (a.contains(b) || b.contains(a)) continue;
      const sa = getComputedStyle(a), sb = getComputedStyle(b);
      if (sa.position === 'static' && sb.position === 'static') continue;
      const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
      const w = Math.min(x.right, y.right) - Math.max(x.left, y.left);
      const h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
      if (w > 6 && h > 6) overlap.push([(a.innerText || '').slice(0, 18), (b.innerText || '').slice(0, 18)]);
    }
  }

  return {
    vw, vh,
    chrome: { px: Math.round(chromePx), share: +(chromePx / vh).toFixed(3), bands: bands.map(b => ({ sel: b.sel, h: Math.round(b.height) })), bandFit },
    boxes: { count: boxes.length, fat },
    caps: { fonts: sizes.length, sizes, shadows, radii, pills, gradients, headings, titleSize, bodySize },
    taps: tapList,
    scrollers, pageScroller: pageScroller ? (pageScroller.id || pageScroller.className || pageScroller.tagName).toString().slice(0, 30) : null,
    voidBand, overlap, hero: +hero.toFixed(3)
  };
})()`;
