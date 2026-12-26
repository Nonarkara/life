// The boarding-pass law, measured on the rendered first screen.
//
// The law is docs/design/COMMUNICATION-HIERARCHY.md. The rank checks follow
// Axiom's `.qa/hierarchy-check.mjs`; the empty-space, covered-text and
// contrast checks read the SCREENSHOT, because a gate that reads boxes cannot
// see a caption that has the colour of the sky behind it.
//
// Runs in the page: `rankSource` before the screenshot, `pixelSource` after it.

export const VOID_MAX = 1 / 3;      // the owner's law: no void over a third of a first screen
export const VOID_BUDGET = 1 / 4;   // this product's own, tighter: its widest gap today is about a fifth
export const TEXT_CONTRAST = 4.5;   // WCAG 2.2 AA, normal text

const helpers = `
  const VW = innerWidth, VH = innerHeight;
  const top = document.querySelector('dialog[open]');
  const label = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList[0] ? '.' + el.classList[0] : '');
  const seen = el => { if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true })) return false; for (let p = el; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < .05) return false; if (/inset\\(50%\\)|inset\\(100%\\)/.test(c.clipPath)) return false; } return true; };
  // The part of a rectangle its scrolling ancestors let the reader see.
  const clip = (el, r, fold = true) => { let b = !fold ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(VW, r.right), b: Math.min(VH, r.bottom) };
    for (let p = el; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const q = p.getBoundingClientRect(); b = { l: Math.max(b.l, q.left), t: Math.max(b.t, q.top), r: Math.min(b.r, q.right), b: Math.min(b.b, q.bottom) }; } if (c.position === 'fixed') break; }
    return b.r - b.l > 1 && b.b - b.t > 1 ? b : null; };
  const lines = [];
  { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (w.nextNode()) { const n = w.currentNode, text = n.textContent.trim(), el = n.parentElement; if (!text || !el || el.closest('script,style,noscript,option,svg') || !seen(el)) continue;
      range.selectNodeContents(n); for (const r of range.getClientRects()) { const b = r.width > 2 && r.height > 4 && clip(el, r); if (b) lines.push({ el, text, r, b, size: parseFloat(getComputedStyle(el).fontSize) }); } } }
  // Under a modal the browser answers every hit with the dialog, wherever it stands: ask its rectangle instead.
  const under = (el, x, y) => { if (top && !top.contains(el)) { const q = top.getBoundingClientRect(); return x > q.left && x < q.right && y > q.top && y < q.bottom ? top : null; }
    const hit = document.elementFromPoint(x, y); return hit && hit !== el && !el.contains(hit) && !hit.contains(el) ? hit : null; };
  // Rows waiting under a bar that sticks to the foot of their own scroller are the next page, not a fault,
  // unless a slice of one shows above the bar.
  const waiting = (l, hit) => { for (let p = hit; p; p = p.parentElement) if (getComputedStyle(p).position === 'sticky' && !p.contains(l.el) && p.parentElement && p.closest('.life-plan,main,dialog')?.contains(l.el)) return l.r.top >= p.getBoundingClientRect().top - 6; return false; };
  const off = el => !!el.closest(':disabled,[aria-disabled=true],[inert]');`;

export const rankSource = () => `(() => {${helpers}
  const scope = top || document.body;
  const sizeOf = el => Math.max(0, ...lines.filter(l => el.contains(l.el)).map(l => l.size));
  const ranked = [...scope.querySelectorAll('[data-rank]')].filter(seen).map(el => { const r = el.getBoundingClientRect();
    return { rank: +el.dataset.rank, sel: label(el), size: sizeOf(el), on: r.height > 0 && !!clip(el, r) && r.top >= -1 && r.top < VH, text: el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 40) }; });
  const loud = lines.filter(l => scope.contains(l.el) && !l.el.closest('[data-rank]')).map(l => ({ sel: label(l.el), size: l.size, text: l.text.slice(0, 40) })).sort((a, b) => b.size - a.size).slice(0, 6);
  // A number is not a sentence: a segment with digits or signs and no word or currency beside it.
  const codes = []; for (const l of lines) { if (l.el.closest('[data-rank],.console-nav,svg')) continue;
    const parts = l.text.split(' · '); if (parts.length > 1) for (const p of parts) if (/^[^\\p{L}฿%]*\\d+[^\\p{L}฿%]*$/u.test(p) && !/^\\d{4}(–\\d{4})?$/.test(p.trim())) codes.push({ sel: label(l.el), text: p.trim() }); }
  // Text somebody else is sitting on, and text cut through by its scroller.
  const covered = [], cut = [];
  for (const l of lines) { const cx = (l.b.l + l.b.r) / 2, cy = (l.b.t + l.b.b) / 2, hit = getComputedStyle(l.el).pointerEvents === 'none' ? null : under(l.el, cx, cy);
    if (hit && waiting(l, hit)) continue;
    if (hit) covered.push({ sel: label(l.el), by: label(hit), text: l.text.slice(0, 40) });
    // Sideways too: "฿5,402" for ฿5,402,452 is not a shorter figure, it is a wrong one. A strip that scrolls sideways may run on.
    { const c = clip(l.el, l.r, false); const dots = o => o.textOverflow === 'ellipsis' && o.overflowX !== 'visible' && !/flex|grid/.test(o.display); let p = l.el, runs = false; for (; p && !runs; p = p.parentElement) { const o = getComputedStyle(p); runs = /auto|scroll/.test(o.overflowX) && p.scrollWidth > p.clientWidth + 1 || dots(o); }
      if (!runs && c && (c.r - c.l) / l.r.width < .95) { cut.push({ sel: label(l.el), shown: +((c.r - c.l) / l.r.width).toFixed(2), text: l.text.slice(0, 40) }); continue; } }
    const c = clip(l.el, l.r, false), shownShare = c ? (c.b - c.t) / l.r.height : 0; if (shownShare < .8) cut.push({ sel: label(l.el), shown: +shownShare.toFixed(2), text: l.text.slice(0, 40) }); }
  for (const el of document.querySelectorAll('select')) { if (!seen(el)) continue; const r = el.getBoundingClientRect(), b = clip(el, r); if (!b) continue; const hit = under(el, (b.l + b.r) / 2, (b.t + b.b) / 2); if (hit) covered.push({ sel: label(el), by: label(hit), text: 'select' }); }
  const sizes = {}; for (const l of lines) sizes[l.size] ??= label(l.el) + ' ' + l.text.slice(0, 20);
  return { ranked, loud, codes, covered, cut, sizes };
})()`;

export const pixelSource = png => `(async () => {${helpers}
  const img = new Image(); img.src = 'data:image/png;base64,${png}'; await img.decode();
  const c = document.createElement('canvas'); c.width = VW; c.height = VH; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, VW, VH);
  const px = g.getImageData(0, 0, VW, VH).data, S = 10, W = Math.floor(VW / S), H = Math.floor(VH / S), flat = [];
  for (let y = 0; y < H; y++) { const row = []; for (let x = 0; x < W; x++) { const lo = [255, 255, 255], hi = [0, 0, 0];
    for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) { const o = ((y * S + j) * VW + x * S + i) * 4; for (let k = 0; k < 3; k++) { const v = px[o + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } }
    row.push(Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) <= 16); } flat.push(row); }
  // The largest rectangle of the first screen on which nothing at all is drawn.
  let best = { area: 0 }; const run = Array(W).fill(0);
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) run[x] = flat[y][x] ? run[x] + 1 : 0;
    const st = []; for (let x = 0; x <= W; x++) { const h = x < W ? run[x] : 0; let s = x; while (st.length && st.at(-1)[1] >= h) { const [sx, sh] = st.pop(); const area = sh * (x - sx); if (area > best.area) best = { area, x: sx * S, y: (y - sh + 1) * S, w: (x - sx) * S, h: sh * S }; s = sx; } st.push([s, h]); } }
  const lum = v => { const f = v.map(n => (n /= 255) <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const faint = [];
  for (const l of lines) { if (off(l.el) || l.b.r - l.b.l < 6) continue; if (under(l.el, (l.b.l + l.b.r) / 2, (l.b.t + l.b.b) / 2)) continue;
    const col = getComputedStyle(l.el).color.match(/[\\d.]+/g).map(Number), ch = [[], [], []];
    // A line of one Chinese character is mostly ink, so a short line is read with the ground beside it.
    const pad = l.b.r - l.b.l < 40 ? 10 : 0;
    for (let y = Math.ceil(l.b.t); y < l.b.b; y += 2) for (let x = Math.max(0, Math.ceil(l.b.l) - pad); x < l.b.r + pad; x += 2) { const o = (Math.min(VH - 1, y) * VW + Math.min(VW - 1, x)) * 4; for (let k = 0; k < 3; k++) ch[k].push(px[o + k]); }
    if (!ch[0].length) continue; const bg = ch.map(a => a.sort((p, q) => p - q)[a.length >> 1]), al = col[3] ?? 1, fg = bg.map((b, k) => col[k] * al + b * (1 - al)), A = lum(fg), B = lum(bg), ratio = (Math.max(A, B) + .05) / (Math.min(A, B) + .05);
    const need = l.size >= 24 || l.size >= 18.66 && +getComputedStyle(l.el).fontWeight >= 700 ? 3 : 4.5;
    if (ratio < need) faint.push({ sel: label(l.el), ratio: +ratio.toFixed(2), text: l.text.slice(0, 40) }); }
  return { void: { ...best, share: +(best.area * S * S / (VW * VH)).toFixed(3) }, faint };
})()`;

const once = (rows, key) => [...new Map(rows.map(r => [key(r), r])).values()];
export const classifyBoarding = (b, vw) => {
  const out = [], add = (rule, what, e) => out.push({ severity: 'high', rule: 'boarding pass · ' + rule, what, evidence: e ? JSON.stringify(e) : '' });
  if (!b?.ranked || !b.void) { add('run', `the hierarchy was not measured at ${vw}px`); return out; }
  const r = [...b.ranked].sort((x, y) => x.rank - y.rank);
  if (r.filter(x => x.rank === 1).length !== 1) add('one entry point', `${r.filter(x => x.rank === 1).length} elements are rank 1; the screen needs exactly one`);
  if (new Set(r.map(x => x.rank)).size < 2) add('ranked answer', 'the screen never says what comes second');
  for (const x of r) if (!x.on && x.rank <= 3) add('first screen', `rank ${x.rank} ${x.sel} "${x.text}" is not on the first screen`);
  for (const x of r) for (const y of r) if (x.rank < y.rank && y.size > x.size + .5) add('size follows rank', `rank ${y.rank} ${y.sel} (${y.size}px) is larger than rank ${x.rank} ${x.sel} (${x.size}px)`);
  // Rank 1 must also stand apart: two equally loud things are no entry point.
  const one = r.find(x => x.rank === 1);
  if (one) for (const y of r) if (y.rank > 1 && y.size > one.size / 1.15) add('one entry point', `rank ${y.rank} ${y.sel} (${y.size}px) is as loud as rank 1 (${one.size}px)`);
  const floor = Math.min(...r.map(x => x.size).filter(Boolean));
  for (const l of once(b.loud, l => l.sel)) if (l.size > floor + .5) add('nothing outshouts an answer', `unranked ${l.sel} "${l.text}" is ${l.size}px, louder than the smallest answer (${floor}px)`);
  for (const c of once(b.codes, c => c.sel + c.text)) add('a code is not a sentence', `${c.sel} prints "${c.text}" with no word beside it`);
  for (const c of once(b.covered, c => c.sel)) add('covered', `${c.sel} "${c.text}" is under ${c.by}`);
  for (const c of once(b.cut, c => c.sel)) add('cut', `${c.sel} "${c.text}" is sliced: ${Math.round(c.shown * 100)}% of the line shows`);
  for (const f of once(b.faint, f => f.sel)) add('faint', `${f.sel} "${f.text}" has ${f.ratio}:1 contrast against what is drawn behind it`);
  if (b.void.share > VOID_BUDGET) add('empty space', `${Math.round(b.void.share * 100)}% of the first screen is one empty rectangle (${b.void.w}×${b.void.h} at ${b.void.x},${b.void.y})`, b.void);
  return out;
};
