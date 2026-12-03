# MSH audit — th

Build b2f12d73acaa · 2026-12-03T19:34:18.426Z · renderer ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max, Unspecified Version)

The budgets and the measurement are shared with `scripts/audit-product.mjs` (`scripts/lib/`).

## The run

renderer: ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max, Unspecified Version) (hardware)
landing-390 · chrome 87px (10%, content-site ref 18%) · boxes 3 · fonts 6 · scroller document
landing-1024 · chrome 61px (8%, content-site ref 12%) · boxes 4 · fonts 6 · scroller document
landing-1440 · chrome 61px (7%, content-site ref 12%) · boxes 4 · fonts 6 · scroller document
intake-390 · chrome 48px (6%, content-site ref 18%) · boxes 4 · fonts 7 · scroller document
intake-1024 · chrome 69px (9%, content-site ref 12%) · boxes 3 · fonts 7 · scroller document
intake-1440 · chrome 69px (8%, content-site ref 12%) · boxes 5 · fonts 7 · scroller document
birth-390 · chrome 94px (11%, content-site ref 18%) · boxes 2 · fonts 4 · scroller childhood-memory
birth-1024 · chrome 62px (8%, content-site ref 12%) · boxes 2 · fonts 4 · scroller childhood-memory
birth-1440 · chrome 62px (7%, content-site ref 12%) · boxes 2 · fonts 4 · scroller document
childhood-390 · chrome 119px (14%, content-site ref 18%) · boxes 3 · fonts 5 · scroller document
childhood-1024 · chrome 87px (11%, content-site ref 12%) · boxes 3 · fonts 4 · scroller document
childhood-1440 · chrome 87px (10%, content-site ref 12%) · boxes 2 · fonts 4 · scroller document
review15-390 · chrome 146px (17%, content-site ref 18%) · boxes 37 · fonts 7 · scroller console-plan
review15-1024 · chrome 114px (15%, content-site ref 12%) · boxes 41 · fonts 7 · scroller console-plan
review15-1440 · chrome 124px (14%, content-site ref 12%) · boxes 6 · fonts 4 · scroller document
question-390 · chrome 113px (13%, content-site ref 18%) · boxes 5 · fonts 5 · scroller document
question-1024 · chrome 85px (11%, content-site ref 12%) · boxes 4 · fonts 5 · scroller document
question-1440 · chrome 89px (10%, content-site ref 12%) · boxes 5 · fonts 5 · scroller document
encounter-390 · chrome 113px (13%, content-site ref 18%) · boxes 5 · fonts 5 · scroller document
encounter-1024 · chrome 85px (11%, content-site ref 12%) · boxes 4 · fonts 5 · scroller document
encounter-1440 · chrome 89px (10%, content-site ref 12%) · boxes 5 · fonts 5 · scroller document
review40-390 · chrome 146px (17%, content-site ref 18%) · boxes 38 · fonts 6 · scroller console-plan
review40-1024 · chrome 114px (15%, content-site ref 12%) · boxes 37 · fonts 6 · scroller console-plan
review40-1440 · chrome 124px (14%, content-site ref 12%) · boxes 8 · fonts 4 · scroller console-plan
recap-390 · chrome 122px (14%, content-site ref 18%) · boxes 0 · fonts 8 · scroller MAIN
recap-1024 · chrome 67px (9%, content-site ref 12%) · boxes 0 · fonts 7 · scroller MAIN
recap-1440 · chrome 72px (8%, content-site ref 12%) · boxes 1 · fonts 7 · scroller MAIN


## Findings

- **low** · B7 hierarchy — childhood-390: 390px: the title is 16px and the body is 11px — a 1.45× step (advisory: the world is the hero at 58% of the screen)  {"headings":[{"tag":"H2","size":16,"text":"การตัดสินใจเล็กๆ ครั้งแรก"}],"hero":0.578}
- **low** · B7 hierarchy — childhood-1024: 1024px: the title is 16px and the body is 12px — a 1.33× step (advisory: the world is the hero at 65% of the screen)  {"headings":[{"tag":"H2","size":16,"text":"การตัดสินใจเล็กๆ ครั้งแรก"}],"hero":0.65}
- **low** · B7 hierarchy — childhood-1440: 1440px: the title is 16px and the body is 12px — a 1.33× step (advisory: the world is the hero at 90% of the screen)  {"headings":[{"tag":"H2","size":16,"text":"การตัดสินใจเล็กๆ ครั้งแรก"}],"hero":0.903}
- **low** · B7 hierarchy — question-390: 390px: the title is 17px and the body is 12px — a 1.42× step (advisory: the world is the hero at 51% of the screen)  {"headings":[{"tag":"H2","size":17,"text":"ค่าเรียนมหาวิทยาลัยแพงเกินกว่า"}],"hero":0.514}
- **low** · B7 hierarchy — encounter-390: 390px: the title is 17px and the body is 14px — a 1.21× step (advisory: the world is the hero at 54% of the screen)  {"headings":[{"tag":"H1","size":17,"text":"ทองหนึ่งบาท"}],"hero":0.537}