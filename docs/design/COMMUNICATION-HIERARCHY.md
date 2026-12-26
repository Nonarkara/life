# Communication hierarchy: the boarding-pass law

Owner's law, brought into this project on 25 December 2026 after a play session found the screens
"still spatially hallucinated". Sources, both the owner's: Axiom `COMMUNICATION-HIERARCHY.md` and
Miaoshen `MSH-AUDITOR.md` §6. Restated here for this game.

A bad boarding pass gives the machine's record to a person: every field printed at one weight, codes
without words, and the one thing the traveller needs lost among them.
**A machine reads a record. A person reads an answer.**

## The rules

1. **Order by the reader's questions.** Write the question the person arrives with. Its answer is rank 1.
2. **Three ranks, then quiet.** Rank 1 is one element. Rank 2 is what can be answered. Rank 3 is the way on.
3. **Size follows rank.** Rank 1 is at least 1.15× the next. Nothing unranked is larger than the smallest rank.
4. **A number carries its word.** "Health 59", never "+59". No icon stands alone for a fact.
5. **Do the arithmetic.** Say "Live to age 50", not "+5 years". Say ฿5.4M in a bar; the Money record keeps the exact figure.
6. **Nothing is covered, sliced or faint.** A clipped figure is a wrong figure. Text holds 4.5:1 against what is really drawn behind it.
7. **Empty space has a job.** No flat empty rectangle over a third of a first screen; this game holds itself to a quarter. Give spare room to the world or the answers. Do not invent a panel to fill it, and do not stretch an answer to fill it either: a panel ends where its words end, and the world shows beneath it.
8. **Rules and credits are not headlines.** They stay available, in the quietest size.

## Each screen's question

| Screen | The person asks | Rank 1 | Rank 2 | Rank 3 |
|---|---|---|---|---|
| Cover | What is this? | The motto | Begin a session | |
| Setup | Who will I be? | Who will you become? | Draw a life | |
| Before school | What is happening to me? | The lesson | What it means | |
| Plan | What do I decide now? | Your next five years | The three answers | Live to age N |
| Question | What is being asked? | The question | The answers | |
| Last picture | What became of this life? | The verdict | Read your life record | |
| Record | Why did it go that way? | The verdict | Replay this childhood | The score |

The world is the hero of every play screen and is not a rank: ranks order what is *read*.

## Tests by eye

- **Shuffle:** if two items could swap places and nobody would notice, they have no order.
- **Inversion:** cover rank 1. If the screen still opens on something loud, that thing is misranked.
- **Three seconds:** look, look away, say what the screen wants from you.
- **Arithmetic:** nobody should have to subtract, convert or decode.

## The check

Ranks are declared in the page with `data-rank`. `scripts/lib/boarding-pass.mjs` reads the declared
ranks, type sizes and clipping from the live page, and contrast and empty space from the screenshot's
pixels. `npm run msh` applies it to every screen, width and language. All its findings are high.
`tests/boarding-pass.test.mjs` proves each rule can fail. To see a real screen go red:

```bash
MSH_INJECT='#age{font-size:40px!important}' UI_LANG=en node scripts/msh-audit.mjs /tmp/red real45
```

The sweep includes lives with a birth year, a place and a class. Earlier fixtures had none, so for a
month it passed plan screens that no player meets. It does not judge taste: a pass is not a
visual approval, and a different person or agent still looks at the renders.
