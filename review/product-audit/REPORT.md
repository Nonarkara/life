# Product audit · the Book's ship gate

Base: http://127.0.0.1:59992 · build 08670d63e353 · 2026-12-15T02:23:41.069Z

Verdict: **PASS** (0 high, 0 medium)

Auditor: the automated product audit (`scripts/audit-product.mjs`), run against the built page.
Builder ≠ auditor: the page was built by other agents; this gate walks it, and a human walk is still required.

The budgets and the geometry measurement are shared with `scripts/msh-audit.mjs` (`scripts/lib/`), so one quantity has one answer.

## The five measurements per viewport (THE-BOOK §5.6)

| Viewport | Chrome cost (share / content-site reference) | Task visibility | Geometry | Hierarchy | Preservation |
| --- | --- | --- | --- | --- | --- |
| 1440 | 9% / 12% | 0 below the fold | no void | no title on screen | 7 kept, 2 on screen |
| 1024 | 10% / 12% | 0 below the fold | no void | no title on screen | 7 kept, 3 on screen |
| 390 | 13% / 18% | 0 below the fold | void 0px | no title on screen | 7 kept, 3 on screen |

The chrome reference is the guide §7 content-site figure (PROPOSED, scoped to content sites). It is reported, not gated; the gate is the Book's fit rule, the 56px phone nav, the ceiling and the ratchet.

## Findings

- none.

## Checks that passed

- B1 first-screen task passes at 1440  
  [{"label":"Play","top":4},{"label":"Answer 1 question →","top":799}]
- B10 logos unboxed passes at 1440
- B13 ship basics passes at 1440  
  {"noAlt":0,"unlabelled":0,"lang":"en","viewport":"width=device-width,initial-scale=1","title":"Life choices"}
- B1 first-screen task passes at 1024  
  [{"label":"Play","top":4},{"label":"Answer 1 question →","top":603}]
- B10 logos unboxed passes at 1024
- B13 ship basics passes at 1024  
  {"noAlt":0,"unlabelled":0,"lang":"en","viewport":"width=device-width,initial-scale=1","title":"Life choices"}
- B1 first-screen task passes at 390  
  [{"label":"Play","top":12},{"label":"Answer 1 question →","top":532}]
- B10 logos unboxed passes at 390
- B13 ship basics passes at 390  
  {"noAlt":0,"unlabelled":0,"lang":"en","viewport":"width=device-width,initial-scale=1","title":"Life choices"}

## Advisories

- **low** · performance · one view costs 24 requests and 4062 kB of code (3344 kB over the wire). Baseline 4183 kB.  
  {"weight":{"requests":24,"decoded":4159947,"transferred":3424553},"baseline":{"build":"4693c957dc98","when":"2026-12-03T17:38:45.343Z","decodedBytes":4283863,"requests":23,"chrome":{"390":0.134,"1024":0.095,"1440":0.086},"note":"Recorded from review/product-audit/report.json by `node scripts/audit-product.mjs --write-baseline`. The chrome figures are the band union at each width; the weight is the decoded size of one view."},"dom":{"nodes":1209,"buttons":117}}
- **low** · performance · browser schedules about 61 animation callbacks per second (not renderer FPS)  
  {"frames":121,"ms":2000}

## Unverified

- The feel of motion on real hardware; only a live browser can judge it.
- Native-reader certification for Thai, Chinese, Japanese and Korean.
- Whether the history content is right: a wrong date is the real risk, and that is a human review.
- An independent human walk of B1–B18 on the built page.
