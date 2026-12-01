# First-time phone playtest

Run each path with three people who have never played Life2.0. Assign one path per
person. Use real phones and include Safari on iPhone, Chrome on Android and at
least two players who normally play in Thai. Budget 15 minutes for July 1997 and
20 for ordinary play. A moderator can record notes by participant number. Ask
permission before recording the screen or keeping a direct quote.

| Path | Start with | Observe |
| --- | --- | --- |
| July 1997 | [Episode](https://life.nonarkara.org/course/july-1997) | First choice, family promise, crisis arrival, age-25 review and whether the player returns to the job offer |
| Ordinary play | [New life](https://life.nonarkara.org/intake/) | First choice, first chapter commitment, what the player sees at the next review and whether they choose to continue |

Use a fresh browser profile or a private tab for each participant. Record the
build, device, browser, language and text size. Say “Open this and play as you
would on your own.” Stay silent while the player chooses. After 60 seconds
without purposeful progress, note the last screen and action before offering
help. End the uncoached portion at that point. If the player reaches a review,
give them a moment to choose what to do next before asking questions.

Ask after the session:

1. What did you choose? What were you trying to make happen?
2. What happened later? What, if anything, did your earlier choice change?
3. Was there a point where you wanted to do something and could not find how?
4. If you went back, what would you try? What would make that worth playing?

Write one row per session. Keep observed behavior and the player's own explanation
in separate columns. Avoid prompting for the response you expected.

| Participant and setup | First choice (seconds) | First stall or help | Review reached | Consequence in player's words | Voluntary replay or continuation |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## Ordinary replay follow-up

After recording the uncoached result, use the [1975 riverside birth](https://life.nonarkara.org/intake/?birth=5-fl75-13141)
to observe the school decision and its age-25 review. Ask the player what each
route gave them and what the household still had to cover. If time permits,
replay from the ending and let the player discover the remembered answer before
choosing. Record this follow-up separately from the first-time session.

## Thai language review

Have a native Thai reader play July through both branches in order. Ask them to
read each scene as they would in a game, then flag the exact wording and proposed
replacement. Prioritize the relationship between the two job choices, the
mother's register, what the envelope commits, the distinction between wage and
household contribution, the calendar year and the 1997 wording, and the narrative
voice in replay. Include Settings in this pass. Reviewing translated keys alone
misses meaning and line breaks in context.

## Offline and pacing checks

On each phone, separately test Settings in a normal browser tab. Choose **Download
for offline play**, wait for the ready message, close the tab fully, turn on
airplane mode, and reopen the bookmarked page. Resume a decision and reload
again. Repeat in ordinary play. Record whether the browser retained the download
and save. Private mode, cleared site data or a storage eviction can remove them.

Measure active rendering separately from interface timing. On an M3 Mac with
Chrome installed, build this checkout and run the command below with the browser
at its default zoom. Record the model, display refresh rate and browser version
with the output. Run three times with the Mac on power and other heavy apps closed.
The probe samples world paints while reviewing a life with motion on, then checks
that pausing stops them.

```sh
npm ci
npm run build
VERBOSE=1 LIFE_PACING=1 LIFE_BROWSER_CHANNEL=chrome node scripts/probes.mjs world-motion
```
