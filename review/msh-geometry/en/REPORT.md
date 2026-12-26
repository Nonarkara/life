# MSH audit — en

Build 29851efdf3ae · 2026-12-26T15:03:48.356Z · renderer ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max, Unspecified Version)

The budgets and the measurement are shared with `scripts/audit-product.mjs` (`scripts/lib/`).

## The run

renderer: ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max, Unspecified Version) (hardware)
landing-390 · chrome 84px (10%, content-site ref 18%) · boxes 1 · fonts 5 · scroller document
landing-1024 · chrome 58px (8%, content-site ref 12%) · boxes 4 · fonts 5 · scroller document
landing-1440 · chrome 58px (6%, content-site ref 12%) · boxes 3 · fonts 5 · scroller document
intake-390 · chrome 48px (6%, content-site ref 18%) · boxes 4 · fonts 5 · scroller document
intake-1024 · chrome 69px (9%, content-site ref 12%) · boxes 3 · fonts 7 · scroller document
intake-1440 · chrome 69px (8%, content-site ref 12%) · boxes 5 · fonts 7 · scroller document
birth-390 · chrome 74px (9%, content-site ref 18%) · boxes 2 · fonts 5 · scroller document
birth-1024 · chrome 58px (8%, content-site ref 12%) · boxes 2 · fonts 5 · scroller document
birth-1440 · chrome 58px (7%, content-site ref 12%) · boxes 2 · fonts 5 · scroller document
childhood-390 · chrome 73px (9%, content-site ref 18%) · boxes 2 · fonts 5 · scroller document
childhood-1024 · chrome 57px (7%, content-site ref 12%) · boxes 1 · fonts 6 · scroller document
childhood-1440 · chrome 57px (6%, content-site ref 12%) · boxes 1 · fonts 6 · scroller document
review15-390 · chrome 134px (16%, content-site ref 18%) · boxes 27 · fonts 5 · scroller console-plan
review15-1024 · chrome 102px (13%, content-site ref 12%) · boxes 21 · fonts 6 · scroller document
review15-1440 · chrome 108px (12%, content-site ref 12%) · boxes 3 · fonts 6 · scroller document
question-390 · chrome 78px (9%, content-site ref 18%) · boxes 3 · fonts 5 · scroller document
question-1024 · chrome 58px (8%, content-site ref 12%) · boxes 2 · fonts 5 · scroller document
question-1440 · chrome 58px (7%, content-site ref 12%) · boxes 2 · fonts 6 · scroller document
encounter-390 · chrome 78px (9%, content-site ref 18%) · boxes 2 · fonts 5 · scroller document
encounter-1024 · chrome 58px (8%, content-site ref 12%) · boxes 1 · fonts 5 · scroller document
encounter-1440 · chrome 58px (7%, content-site ref 12%) · boxes 1 · fonts 6 · scroller document
review40-390 · chrome 134px (16%, content-site ref 18%) · boxes 28 · fonts 5 · scroller console-plan
review40-1024 · chrome 102px (13%, content-site ref 12%) · boxes 23 · fonts 6 · scroller document
review40-1440 · chrome 108px (12%, content-site ref 12%) · boxes 5 · fonts 6 · scroller document
real10-390 · chrome 134px (16%, content-site ref 18%) · boxes 27 · fonts 5 · scroller console-plan
real10-1024 · chrome 102px (13%, content-site ref 12%) · boxes 21 · fonts 6 · scroller document
real10-1440 · chrome 108px (12%, content-site ref 12%) · boxes 3 · fonts 6 · scroller document
real45-390 · chrome 134px (16%, content-site ref 18%) · boxes 23 · fonts 5 · scroller console-plan
real45-1024 · chrome 102px (13%, content-site ref 12%) · boxes 23 · fonts 6 · scroller document
real45-1440 · chrome 108px (12%, content-site ref 12%) · boxes 5 · fonts 6 · scroller document
recap-390 · chrome 0px (0%, content-site ref 18%) · boxes 2 · fonts 3 · scroller document
recap-1024 · chrome 0px (0%, content-site ref 12%) · boxes 2 · fonts 3 · scroller document
recap-1440 · chrome 0px (0%, content-site ref 12%) · boxes 2 · fonts 3 · scroller document
record-390 · chrome 86px (10%, content-site ref 18%) · boxes 0 · fonts 7 · scroller HTML
record-1024 · chrome 66px (9%, content-site ref 12%) · boxes 0 · fonts 7 · scroller HTML
record-1440 · chrome 72px (8%, content-site ref 12%) · boxes 1 · fonts 7 · scroller HTML


## Findings

- **low** · B7 hierarchy — landing-390: 390px: the title is 28px and the body is 28px — a 1× step (advisory: the world is the hero at 62% of the screen)  {"headings":[{"tag":"H1","size":28,"text":"What if you could live your li"}],"hero":0.616}
- **low** · B7 hierarchy — childhood-390: 390px: the title is 22px and the body is 16px — a 1.38× step (advisory: the world is the hero at 62% of the screen)  {"headings":[{"tag":"H2","size":22,"text":"Your first small choices"}],"hero":0.617}
- **low** · B7 hierarchy — encounter-390: 390px: the title is 22px and the body is 16px — a 1.38× step (advisory: the world is the hero at 56% of the screen)  {"headings":[{"tag":"H1","size":22,"text":"One baht of gold"}],"hero":0.556}