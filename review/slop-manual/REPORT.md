# Slop check — the families this repo has no other instrument for

Target: http://127.0.0.1:55024
Widths: 390, 1024, 1440
Generated: 2026-12-03T16:17:34.051Z

**S0 0 · S1 3 · S2 6 · advisory 9**

- **S1 TH-01** @390 `dl>dd:nth-child(8)` — {"text":"English · ไทย · 中文 · 日本語 · 한국어","lang":"en"}
  - lang on the block: lang="th" or lang="zh-Hans"
- **S2 PR-01** @390 `styles` — {"atPage":false}
  - an @page size for the printed report
- **S2 PR-02** @390 `styles` — {"printMedia":false}
  - a @media print block: hide chrome, light tokens, keep the map
- **S1 TH-01** @1024 `dl>dd:nth-child(8)` — {"text":"English · ไทย · 中文 · 日本語 · 한국어","lang":"en"}
  - lang on the block: lang="th" or lang="zh-Hans"
- **S2 PR-01** @1024 `styles` — {"atPage":false}
  - an @page size for the printed report
- **S2 PR-02** @1024 `styles` — {"printMedia":false}
  - a @media print block: hide chrome, light tokens, keep the map
- **S1 TH-01** @1440 `dl>dd:nth-child(8)` — {"text":"English · ไทย · 中文 · 日本語 · 한국어","lang":"en"}
  - lang on the block: lang="th" or lang="zh-Hans"
- **S2 PR-01** @1440 `styles` — {"atPage":false}
  - an @page size for the printed report
- **S2 PR-02** @1440 `styles` — {"printMedia":false}
  - a @media print block: hide chrome, light tokens, keep the map

## Advisory
- TH-CENSUS @390 `thai text nodes` — {"count":5,"sample":[{"sel":"dl>dd:nth-child(8)","lang":"en","ratio":1.5},{"sel":"div>button:nth-child(3)","lang":"th","ratio":1.5},{"sel":"div>button:nth-child(4)","lang":"zh-cn","ratio":1.5},{"sel":"div>button:nth-child(5)","lang":"ja","ratio":1.5},{"sel":"div>button:nth-child(6)","lang":"ko","ratio":1.5}]}
- SP-12 @390 `span#reel-age` — {"spillBottom":5,"lines":1,"clips":false}
- SP-12 @390 `div>h1.motto:nth-child(1)` — {"spillBottom":4,"lines":2,"clips":false,"note":"tight leading: the lines nearly touch"}
- TH-CENSUS @1024 `thai text nodes` — {"count":5,"sample":[{"sel":"dl>dd:nth-child(8)","lang":"en","ratio":1.5},{"sel":"div>button:nth-child(3)","lang":"th","ratio":1.5},{"sel":"div>button:nth-child(4)","lang":"zh-cn","ratio":1.5},{"sel":"div>button:nth-child(5)","lang":"ja","ratio":1.5},{"sel":"div>button:nth-child(6)","lang":"ko","ratio":1.5}]}
- SP-12 @1024 `span#reel-age` — {"spillBottom":6,"lines":1,"clips":false}
- SP-12 @1024 `div>h1.motto:nth-child(1)` — {"spillBottom":7,"lines":3,"clips":false,"note":"tight leading: the lines nearly touch"}
- TH-CENSUS @1440 `thai text nodes` — {"count":5,"sample":[{"sel":"dl>dd:nth-child(8)","lang":"en","ratio":1.5},{"sel":"div>button:nth-child(3)","lang":"th","ratio":1.5},{"sel":"div>button:nth-child(4)","lang":"zh-cn","ratio":1.5},{"sel":"div>button:nth-child(5)","lang":"ja","ratio":1.5},{"sel":"div>button:nth-child(6)","lang":"ko","ratio":1.5}]}
- SP-12 @1440 `span#reel-age` — {"spillBottom":8,"lines":1,"clips":false}
- SP-12 @1440 `div>h1.motto:nth-child(1)` — {"spillBottom":10,"lines":3,"clips":false,"note":"tight leading: the lines nearly touch"}

## Unverified

- The page was not clicked through. A finding here is a measurement, not a review.
