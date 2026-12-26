**Protected choice (owner, 10 November 2026):** the pixel finish on the 3D world (pixel grid, dithered palette, ink edges in `render-post.js`) is deliberate and overrides the workspace's no-pixel rule, for this project only. It is laid over the current figures and movement, never instead of them.

**Top design law:** `_reference/DESIGN-PRINCIPLES.md` and `_reference/ULTIMATE-DESIGN-SYSTEM-CANON.md` in the workspace root. The world is the hero; the interface is as small as its words.

# Life — style decisions

## Core
A person begins as the centre of a family. Their visible world expands as they grow, while daily life continues around them. Decisions bend a visible life path; the recap compares the intended path with the life actually lived.

## Tension
The world must feel inhabited while the person remains readable. More awareness means more places, not a smaller unreadable sprite or a larger interface. The owner likes the current palette and rejects space-filling rectangular controls.

## Styles
- Pixel art supplies legible silhouettes, limited material colours and the owner's supplied COURSE MAP reference. The current Canvas drawing is a geometric prototype, not finished pixel art.
- Bauhaus supplies alignment, proportion and functional grouping for controls and charts. Controls occupy the space their task needs.
- Surrealism supplies the metaphorical proximity of institutions and the expanding childhood world. It does not excuse incoherent furniture, broken paths or accidental character overlap.

## Deliberate break
The scene may use a miniature, game-like visual language; controls and statistics remain readable live HTML rather than imitation bitmap lettering. Geography may compress metaphorically, but movement must respect the visible floor and destinations.

## Ground
Keep the owner-approved warm paper, dark green ink, vegetation, water and terracotta materials. Amber marks player agency. These colours are not claimed as a verified Wada plate. Preserve existing Jost/Prompt roles pending an actual typography proof; do not copy Palette's fonts merely to resemble Palette.

**Typography proof — owner ruling, 4 December 2026.** One pipeline, one Latin voice, one Thai voice: **Jost** for Latin (display and text), **Prompt** for Thai, the region Noto faces for Chinese, Japanese and Korean. The manual used to load a second, render-blocking font stylesheet for Source Sans 3, JetBrains Mono and IBM Plex Sans Thai — a second pipeline and two more Latin voices for one product. The Latin body is now Jost as it is everywhere else, and the specification lines fall back to the system mono rather than pulling a third family over the wire. Every route loads the same non-blocking loader, `dist/course/fonts.js`; no route may add a render-blocking font link. The guide's O22 cap counts the Latin voice (display + text) and does not count script-coverage faces; this product now spends one of its two.

One product name, and it is the motto: **2524 — What if you could live your life all over again?** (owner ruling, 26 December 2026; it retires Life2.0.) It is the document title on the manual, the setup page and the game, the name in every language's translation pack, and the social card's title. "A playable life", "A life is waiting for you" and "Session order" are not names of this product and do not appear in its metadata.

## Composition and time
The growing world leads; the current decision follows; linked resource histories support reflection. At birth the family fills the view. The camera reveals school, neighbourhood and work with age. The retro course reference governs overview and recap, not a permanently distant opening scene.

Use compact attached controls, adjacent point adjustments, selected underlines and a label-sized main action. Transparent touch targets and visible keyboard focus remain necessary. Separate groups by alignment, spacing or a rule where warranted; do not manufacture panels to fill available width.

Motion communicates a routine: breakfast, journey, activity, return and rest. Age and vocation change the destination and pose. Pause freezes simulation and movement together. Avoid decorative drifting and endless walking loops. Route tests prove constraints; only live viewing can judge the feel.

At narrow widths, deliberately recompose the world, decision and histories. A desktop screenshot or absence of overflow is insufficient evidence. Review real captures at 390, 1024 and 1440, and exercise the live game before claiming motion approval.

## Evidence and limits
The ten-point distribution is a game constraint, not a biological law. Health, wellbeing and cash are simulated values. No unsupported medical causality, creativity bonuses from drugs, or fabricated demographic precision. Charts must describe their units and time basis.

## Palette study receipt — 23 October 2026
Read the newer remote Palette tree at `cc80399` without merging over its local edits. Relevant additions: DESIGN-STYLES.md (Core → Tension → 2–3 styles → deliberate break → geometry check), ANTI-SPATIAL-HALLUCINATION.md (relationships and image roles), REMEDIES.md §6 (arrange, do not fill), FIGMA-PRINCIPLES.md (proximity and proportion), STYLE.md and the design-brief/lint guidance. Palette-specific product rules are not automatically rules for this game.

Two compositions considered: a form with a thumbnail world, and an inhabited world with compact attached decisions. The owner's feedback selects the second. No new decorative style layer is justified by this study.


## Manual, language and mood extension
Intent: explain play through four original line diagrams across a flat two-page manual; compact navigation remains attached to the task. At phone widths, pages follow in reading order rather than being squeezed into columns. It is inspired by assembly-manual communication, not copied IKEA artwork.

Colour relationships: improving periods use green / cream / carmine (Wada plate122); difficult periods use Lincoln Green / Ochraceous Salmon / Brown (plate121). Relationships cross-checked against Palette data/colors.json and the wada-colour-chords field guide. Device colours in events.js are authored material reconstructions, not exact printed swatches. Land and vegetation carry the scene; roofs supply a bounded warm interval; UI paper/ink and amber agency remain stable. Mood is explicitly named, never communicated through colour alone. Numeric history does not change with the palette. Cash axes remain adaptive.

Native-script handling: document lang, Prompt for Thai, region-specific Noto SC/JP/KR, real400/600 weights, generous line-height, stored text scaling. Chinese currently means Simplified Chinese. Five-language editorial text is implemented; native-reader certification remains outstanding. Settings are shared by manual and game and stored only in this browser.

**One line-height for every non-Latin script — 1.35 (owner ruling, 4 December 2026).** The manual's display headings ran at Latin's 1.04 in Chinese, Japanese and Korean, which sets CJK glyphs shoulder to shoulder; Thai already had its 1.35. All four scripts now hold 1.35 on the display headings, so a translated label is a layout and the layout is the same in every language.

##3D presentation —25October2026
The owner requested a substantial graphics upgrade. The default world now uses
locally bundledThree.js, with the olderCanvas rendition retained as fallback.
Rounded human proportions, grounded furniture, material light and contact shadows
replace enlarged polygon sprites; this remains a deliberately stylized miniature.
The camera reserves the dock's actual width, follows the person after6 and shows
closer activities on phones. Foreground buildings become cutaways only while
obstructing actual head/torso anchors. Place labels sit toward building corners
to avoid covering the person's task. Existing Palette chords and liveHTML type
remain; graphics never fabricate achievements or change recorded outcomes.

## Three instruments — 25 October 2026
The owner wants compact information with clear ownership: OCEAN / Condition /
Five-year goals form three bounded instruments below the world. Current action
is a content-height dock,254px for ordinary planning, wider only for denser records.
Point editing uses ten discrete slots, one label and one value; starting radar
is a disclosure. Never duplicate the moved HUD or goals inside the action panel.
At720px and below, one selected personal console occupies the lower band.
Use live viewport geometry before naming screenshot sizes; a native preview
wrapper can stay the old size after a viewport request. Whole monetary values
and /100 values must not split; enlarged type can scroll within a named panel.
New districts inherit the existing Palette mood chords; displayed age filters
palette history so future events cannot darken earlier years.

## Inhabited biography and Palette241 — 25 October2026
Core: recognize an ordinary life through a recurring room and carried objects.
Tension: architectural detail must describe use; extra geometry cannot substitute
for persistent consequences. References: KMUTT Tirapas shophouse field study;
Unpacking developer's recurring possessions; Japanese-animation separation of
painted backgrounds and cel figures (technique reference, no artist imitation).
Material chord241, verified in Palette colors.json: Red Orange / Dark Medici Blue /
Pale Lemon Yellow / Isabella Color. Authored screen reconstructions assign cream
to plaster/paper, cool blue-green to shutters/foliage/shadow, ochre to wood and
red-orange to one recurring school case. Existing bright122/difficult121 moods
remain. UI amber still means agency, and charts keep actual units/labels.
The first all-toon pass flattened and darkened the room; rejected during actual
pixel review. Final backgrounds use diffuse Lambert material with contact shadows;
figures use a cached three-step cel ramp. No bloom/postprocessing or art assets.
Shared case appears from school age and follows the actual residence; bought
books/comics, independent workspace and recorded remembrance use elapsed evidence.
No real school achievement, photo, religion or psychological narrative is inferred.
The street is fictional soi-inspired architecture, not a survey of the birthplace.
/study is a clearly labelled fixture comparison with the actual renderer and no
access to the player's save. Adult commute duration changes routine boundaries
from the existing financial commute model, without changing earnings/outcomes.

## World and chapter controls — 26 November 2026

The column grid leads from the inhabited world to one chapter choice and its
advance action. The advance, watch and detailed planning controls occupy one
group. The chapter receipt sits below them. On wide screens the year and its
rates sit alongside. In the recap, the path and score have room beside the
verdict, with the same reading order in the document and on a phone.

Adapted from [Inkline Town by Sandro Maglione](https://github.com/SandroMaglione/inkline-town/tree/2a0fe9a71a612339c6c1d0dc528cf9bc0b146842),
particularly the way its phone HUD keeps the active task beside the town and
folds secondary controls. Life uses its existing renderer, controls and records.

## World finish — 16 December 2026
The owner asked for a more artistic, more communicative picture that costs the device less.
- The canvas is the pixel grid (`render-post.js` `setSize`); CSS enlarges it with `image-rendering: pixelated`. Refined to a crisp architectural cel-print cell (`Math.max(1, Math.round(dpr * 0.9))`) with 24 tonal levels and subtle ink blend (`0.38`) so faces, desks, and Thai rooms stay sharp and readable while preserving the ink-edged print feel.
- Amber arrowhead over the head = the player, drawn through furniture and at every zoom. Nothing else in the world carries one.
- Night is moonlight blue everywhere a lamp does not reach; lamplit rooms and windows stay warm.
- Ink is one continuous line on the darker side of an edge. Ground is a broad soft wash; walls darken at the foot. No textures.

## Reading order — 25 December 2026
The boarding-pass law binds every screen: `docs/design/COMMUNICATION-HIERARCHY.md`. One question, its answers, the way on, then quiet; a number carries its word; spare room goes to the world or the answers.
- Text sizes on the play screens are 12, 14, 16, 18, 20 and 28 (22 on a phone). Ranked text is 16 or more.
- A question with a painting stands in the plan's own column, so the world never jumps. A short question takes the empty corner beside the model.
- On a wide screen the world has the whole table. The plan lies on it, as tall as its own words, and the camera stands the model clear. Answers are never stretched.
- An answer says what it means in a sentence, on phones too. Its skills are named without points; points belong to "Adjust the plan".
- A painting is paired with its scene by hand in `encounter-plate.js`. No match by words, and none when unsure.
- The record opens on its verdict. A score carries its word, and long spans are told in years.
- The birth card leads with where and when; the map marks the place.
- "Your life so far" beside the plan draws recorded health and wellbeing only. It is drawn only once a life has bent (four records, ten points of movement); two level lines say nothing. It uses the record page's own hand: thin ink lines and an amber dot at the present age. One drawing in the plan, never two.
- The year's rates and the news ticker left the header. The rates, the figures and the news stand in the World record as a line of type, a list and one small drawing: no number tiles, no repeated sparklines.
- At the largest text a wide screen keeps each answer's sentence and drops its skill names. A phone gives the town its share first: the sentence appears when an answer is tapped, before anything is lived.
- An opened building is lived in: every cut floor holds the things of one household, standing on its floor.

## 2524 — 26 December 2026
The owner renamed the game and changed what it is about: every life begins in B.E. 2524 (1981).
- Nobody chooses a birth year. The family, the place and the luck differ; the years are shared. Lives already saved, shared births and the July 1997 episode keep their own year.
- The generation is the subject: people who learned to wait on paper and were then asked to answer on a screen. A scene turns on a thing of its year (a cassette, a phone card, a charger nobody sells), and never explains that it does.
- The pick makes the story. What is put first at 15, 20 and 25 opens its own scene five years later, always. What is done there comes back ten years on or later, and the line above the title says whose doing it was.
- An answer shows what it costs in money or place before it is chosen. What it does to a person is told afterwards, in one or two plain sentences, with no moral.
- History is background to somebody's evening. It is never a disaster to be played through.
