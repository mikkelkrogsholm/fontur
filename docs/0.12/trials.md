# Fontur 0.12 development trials

Local development only. Commit `0124c65` is the frozen engine. Run
`bash tests/trial012.sh 00` with that engine and the new test harness
before measuring a new two-digit trial. The four manifests in the script
identify twenty distinct source files by SHA-256. Only KONTUR outlines
enter the sheet engine. The other drawings serve as local scoring references.
The twenty designs are a development set. They cannot establish accuracy
on unseen families.

Targets are equal-weight design means of 76% for withheld capitals,
65% for all supported reference lowercase letters including accented forms,
70% for extras and 99.85% SVG to TTF agreement at 448 px for the compact set.
The separate Latin export score is diagnostic. Each trial rebuilds Blood,
packages the offline application, runs both measurement suites on four sets
of five and checks geometry in all expanded fonts. Run
`bash tests/weights012.sh NN` against the matching current build for
five-weight checks. Points count outline points, sizes are bytes.
See [individual results](results.md). Reference fonts and proofs stay local.

## Decisions

* 00 freezes the original twenty results. The lowest scores include the
  italic serif and oblique sans cases.
* 01 shares vertical scale, contrast and rounded stroke evidence across the
  three construction paths. The lowercase mean rises by 0.38 percentage
  points. Keep as the architectural base. Uprights improve more than
  diagonal letters. Capital and extra scores are unchanged.
* 02 repeats 01 after removing implicit copying and adding two unit tests.
  Identical summaries. All 100 weight exports pass geometry and progression.
* 03 fits arch terminals and narrows slanted rounds. The lowercase mean
  reaches 55.987%. Keep provisionally. The wider diagonal helps v and x
  but k loses 12 points. Separate its stem from the full-width diagonals.
  Five designs remain below their baseline lowercase mean.
* 04 measures both T and O contrast for x-height and restores the
  stemmed k to the arch width. Keep. The mean for k rises from 42% to
  56%. Lowercase improves against 00 on 17 of 20 designs. FreeSansOblique
  loses 4.3 points. Its lowercase o is offset from the advance center
  by about 48 units at a cap height of 700. The SVG route currently
  centers the supplied shapes and drops that spacing information.
  All 80 exports from four extreme slider combinations per design pass
  strict checking with `bash tests/extremes012.sh 04`.
* 05 fits tabular figures to stroke contrast and the relative T and O
  widths. 19 designs improve on extras. The mean is 67.3765% with
  unchanged point count. FreeMonoBold loses 1.5 points and hyphen loses
  six points overall. Keep the numbers and revisit hyphen. The 80
  slider exports pass strict checking. The offline sample tests,
  three-engine sheet import, project and browser suites passed during
  development. Repeat on the selected build.
* 06 fits shape families before drawing, keeping stroke widths independent
  of the new spans. Capitals reach 74.6875%, extras 67.9235%. S, L, V and
  Z improve substantially. M and J regress where the extra span moves
  the stems away from the reference. Revisit those recipes. The hyphen
  has recovered. All 80 slider exports pass.
* 07 increases the clearance and size of lowercase accents. The lowercase
  mean reaches 58.862%. Keep. 15 designs improve compared to 06. Heavy
  upright and italic lose 2.3 and 2.7 points respectively. Both have a
  shorter reference x-height than inferred. All 80 extreme exports and
  100 weights pass.
* 08 reads N at mid-height and uses the two stem thicknesses and their
  separation for M and W. J recovers its previous span. The capital mean
  reaches 75.875%, with M up from 53% to 70%. All 20 designs now beat
  the frozen capital score. Keep.
* 09 repeats 08 with explicit copy semantics and additional geometry
  tests. Identical results. All 80 extreme exports pass.
* 10 bounds the N-based span and uses round aspect and overshoot to
  fit the lowercase body. The mean is 59.514% and regular geometry is
  valid. Reject as a whole. Narrowing the italic serif arch reduced
  overlap and the second shoulder of m crossed itself twice in the
  80-export stress suite (slanted Display at width 65). Keep 09 as the
  last passing comparison until that adjustment has been removed.
* 11 removes the slanted projection adjustment and fits Ø to O. Ø rises
  from 74% to 84%. All designs now beat 00 on extras. The same two m
  failures persist, ruling out projection as the cause. The change in
  x-height exposed coincident tangents at the middle stem. A new
  directional test detects the degenerate join across all 1,220
  combinations of 61 widths and 20 designs. Only two of 80 extreme
  fonts failed the independent contour check. Hold for a structural fix.
* 12 separates the two outside tangents of m. All 1,220 tangent checks
  pass, but two extreme cases still fail. The new full contour sweep
  detects nine bad widths. The second counter crosses both outside
  edges just above the junction. Reject. The directional test alone
  cannot establish contour validity.
* 13 adds up to six units of clearance on the counter side of the
  middle stem. Keep. All 1,220 tangent checks, 1,220 sampled m contours
  and 80 complete stress exports pass. Relative to 09 this accepts the
  revised optical model without the serif narrowing, the redesigned
  marks and the fixed join. Capitals and extras improve on 00 in
  20/20 designs. Lowercase improves in 19/20. FreeSansOblique still
  trails the frozen version by 4.8 points.
  The subsequent family check identified one weight tie for Ø in a
  slanted serif. Three adjacent points coincide where the slash meets
  a quadratic split. Hold 13 from selection pending the weight fix.
* 14 takes crossbar evidence from R. E and H improve, C loses three
  points. Keep the crossbars. The capital goal is met at 76.245%.
  Quantizing slash cuts within one unit of the split removes a
  zero-length segment in Ø. All 100 weight exports pass with strict
  increases in ink. Full QA passes, including 80 extreme exports, 34
  presets, the 1,220 joins and project and outline round trips in
  Chromium, Firefox and WebKit. Offline samples match the library.
* 15 applies O compression to figures, adjusts the hyphen and restores
  the earlier C aperture. Capitals reach 76.398% and extras 69.141%.
  Lowercase remains at 59.6365%. Keep. 100 weights and 80 settings pass.
* 16 rebalances the spiral, question hook and comma. Reject. A 0.05
  point gain on extras conceals a 15-point loss for @ in upright Mono
  and a worse question mark on average. No change in points. All 80
  stress exports pass. Return to 15 and change strategy.
* 17 shears generated lowercase letters and their accents around a
  shared writing axis. Keep. All eight slanted designs improve and
  upright results are unchanged. Lowercase reaches 60.690%. Total
  lowercase advances shrink by 0.9–8.1% for the slanted faces. The
  largest spacing change is in slanted Mono. All 80 extreme and 100
  family exports pass. The compact scores match 15.
* 18 fits the counters of a and g to the two different strokes,
  accounts for italic contrast and adjusts the e crossbar. Keep.
  Lowercase reaches 61.006% with roughly seven fewer Latin points
  than 17. 100 weights and 80 settings pass. Cursive construction is
  still uncertain when the only drawings are capitals.
  Frozen-workshop migration passes in Chromium, Firefox and WebKit.
  The test saves a supplied lock, a generated lock and an accepted pen
  edit on 00, reopens on 18, saves again and compares paths, advances
  and provenance after the second load.
* 19 fits 2, 5, 6 and 9 to the structure of R. All 20 extra scores
  improve against 18, reaching 69.888% with no additional points.
  Retain. 100 weights and 80 settings pass.

* 20 varies 1, 4 and 7 together. Reject. The gain for 7 was outweighed
  by the loss for 4. Extras fell from 69.888% to 69.859%.
* 21 keeps only the diagonal and beam improvements for 7. Extras reach
  70.0565% and capitals 76.398%. The compact proof is 99.8605%. The
  100 weights, 80 settings, 34 presets and 1,220 joins pass. WebKit
  emitted one ResizeObserver notification during the migration suite
  under concurrent load. The unchanged standalone migration suite
  passed on rerun in all three engines.

* 22 estimates cell width from the dispersion of the original spans
  and stroke contrast. Lowercase reaches 61.549% with major gains for
  two monospaced faces. The additional slab terminals cost an average
  of 4.85 points per Latin font compared to 21. Slanted Mono loses
  0.5 points and FreeMonoBold m loses 21 points despite an 8.4-point
  overall gain in that face. Keep for the next comparison. All 80
  settings, 100 weights, 34 presets and 1,220 joins pass.

  The full offline and browser suite passes on 22, including
  migration from the frozen build in all three engines.
* 23 raises ascenders and modifies the upright arch span. Reject.
  The lowercase mean falls to 61.3055%. The upright serif gains 2.4
  points but the slab loses 3.2 and one bold italic serif loses 2.7.
  All 80 stress exports pass. Restore 22.

* 24 uses one bowl span for b, d, p and q and narrows e to allow
  for its beam. Keep. The mean gain is 0.0745 points. Upright Serif e
  gains 16 points and slanted Mono b gains 20. Slab loses one point
  overall. No point-count change. Strict geometry passes on 20 designs,
  80 slider combinations, 34 presets and 100 weight exports. Offline,
  migration, joins and the three browser suites pass.
* 25 recovers the local origin in an explicitly transformed row when
  T, O and three straight stems agree on a baseline shear. Otherwise
  preserve the centered frame. Keep. FreeSansOblique improves from
  28.45% to 47.09%, with the other 19 unchanged. Its mean lowercase
  advance grows 9.1%. All three browser probes pass. Separate checks
  with different sheet spacing lift Garuda Oblique from 31.81 to 63.85,
  Sawasdee Bold Oblique from 28.27 to 48.06 and Umpush Oblique from
  39.99 to 61.42. DejaVu Sans Oblique and its bold monospaced counterpart
  remain unchanged. These additional checks do not enter the benchmark.
* 26 gives the oval full confidence at a smaller margin and trims
  padding. Keep. FreeSansOblique reaches 55.16%, though ľ drops 25 and
  ĵ drops 15 points. Its mean advance is now 12.7% wider than 24 as
  ink must remain inside the projected frame. Check text spacing in
  future reviews. The three supplemental improvements hold at 64.28,
  47.68 and 61.53. The other two stay unchanged. All 20 primary designs
  now beat the frozen engine on lowercase, capitals and extras.
* 27 balances the side bearings of asymmetric forms before composing
  accents. Keep. The mean rises to 64.1305%, led by j, k and r. The
  long s loses up to 33 points in upright serif designs and the fixed
  cell r shifts too far. Four designs lose up to 0.4 points against 26.
* 28 tapers the bearing adjustment where a foot or a fixed cell already
  balances the arm. Keep. Upright Serif recovers 34 points on long s,
  upright Mono gains 17 on r. The trade-off is a 26 point loss on the
  italic Serif f against 27, still above 26. The mean reaches 64.2395%.
  No new points for either trial.
* 29 measures O above and below the writing line separately on an SVG
  sheet. Weight the adjustment by agreement of the two projections and
  leave fixed cells alone. Keep. Mixed Noto Serif gains 4.4 points and
  upright Serif gains 2.1. The largest loss is 0.6 on a bold italic
  serif. All five additional oblique checks improve against 26. The 80
  stress exports and three browser origin tests pass.
* 30 fits y to v and widens w. Reject. The gain for slanted Narrow y
  (+19 points) comes with a loss on slanted Serif w (−16). The mean
  falls from 64.791% to 64.776%. Restore 29.
* 31 separates the contribution of the feet from upper lift. Keep
  provisionally. The mean is 64.979%, below target. Slab loses 3.1
  points while upright Serif gains 1.9 and slanted Display gains 2.1.
* 32 preserves the wider upright slab body and avoids applying the
  italic contraction twice. Keep. Slab recovers 3.1 points, and the two
  italic serif designs recover 0.8–0.9 points. All four thresholds
  pass on six drawings alone. All 84 Blood tests, 100 weight exports,
  80 settings, 34 presets, 1,220 joins, offline packaging, project
  migration and the three browser suites pass.
* 33 ranks lowercase families by their structural features and remaining
  editable bases. It proposes related width changes when there is a
  measurable difference. The six-letter results match 32 exactly.
* 34 rejects collapsed reference boxes before inferring width and adds
  a slanted derivative test. Keep. All 87 Blood tests pass. Neither
  the six-letter results nor the separate seven-letter comparison changes.
* 35 adds an opt-in preview and atomic group acceptance to the offline
  workshop. All main measurements, comparison sheets and independent
  seven-letter scores match 34. Reviewing the imported n exposed a
  limitation. Its acute and tilde forms inherited width but not stroke.

* 36 reuses the fitted base under compatible marks and translates each
  mark in the upright frame. The six-letter scores and proof sheets
  match 32 byte for byte. The independent seven-letter result is
  unchanged because it excludes the directly supplied base and its
  accented forms. All 20 guided fonts pass strict geometry.

## Current selection

Trial 36 (`68d14f0`) is the local workshop. There have been 34 distinct
candidates, two repeat builds and the baseline. The supplied path
and advance checks pass on every trial.

| Measure | 0124c65 | Trial 36 | Target |
| --- | ---: | ---: | ---: |
| Withheld capitals | 71.7625% | 76.398% | 76% |
| Lowercase | 53.4555% | 65.223% | 65% |
| Extras | 63.1525% | 70.0565% | 70% |
| Compact export at 448 px | 99.857% | 99.8605% | 99.85% |
| Compact points | 1103.55 | 1102.75 | |
| Compact SVG bytes | 13087.4 | 13149.6 | |
| Compact TTF bytes | 5514.6 | 5513.4 | |
| Latin points | 9981.25 | 9978.9 | |
| Latin SVG bytes | 105622 | 105849.95 | |
| Latin TTF bytes | 39961.8 | 40004.4 | |

All four targets are met. Lowercase is 0.223 percentage
points above target. Any future guided results must be reported
separately from this KONTUR-only benchmark.

## Reproduction and safeguards

Use `python3 tests/ledger012.py {00..36}` to refresh the measured rows
from the local run directories. The two repeated builds (02 and 09)
are included for reproducibility. `python3 tests/originals012.py {00..36}`
checks the exact six supplied packet records, including advances, in all
twenty designs against 00. Every comparison passed. On the current
build, `bash tests/qa012.sh NN` runs the five-weight, geometry, browser,
offline, migration and arch checks. It asserts the HTML, Wasm and ZIP
remain unchanged for the duration.

## Guided experiment

The default recommendation is n. Its two stems and shoulder show how
wide an arch should be. An o or v can become more useful when fewer
editable arches remain. Ranking is a design heuristic. It does not
establish an optimal seventh glyph across every possible source.

A single SVG is fitted to the predicted height. It supplies proportions,
not independent x-height evidence. Related edits transfer the change in
width after removing the slant. They leave the curve sequence of related letters intact.
Direct accent derivatives can reuse the new outline when the base
can be verified and the marks are clear. Dotted i and j are excluded.
Ignore width differences below 1% or two units. Limit a proposal to ±16%,
dampen the change for other family members and skip unsafe contours.

Run `node tests/guided012.cjs 36` with the matching build. A separate
local fixture supplies n directly from the reference outlines. The scorer
excludes n and its accented forms on **both** sides, leaving 120 letters
per design. It compares exported fonts using Pillow and FreeType at a
nominal 112 px cap. Use only the difference within this table. The main
benchmark uses Chromium. All 20 guided fonts pass strict geometry.

| Design | Six drawings | With n | Difference in points |
| --- | ---: | ---: | ---: |
| upright/Heavy | 76.0754% | 76.2347% | +0.1593 |
| upright/Narrow | 68.6100% | 68.9032% | +0.2931 |
| upright/Slab | 71.2231% | 71.2231% | +0.0000 |
| upright/Serif | 60.7038% | 60.2689% | -0.4349 |
| upright/Mono | 64.0991% | 65.7777% | +1.6786 |
| slanted/Heavy | 75.2711% | 75.2711% | +0.0000 |
| slanted/Narrow | 61.6344% | 62.1799% | +0.5455 |
| slanted/Serif | 56.0395% | 56.0064% | -0.0330 |
| slanted/Display | 60.8575% | 59.5503% | -1.3072 |
| slanted/Mono | 64.5372% | 65.3553% | +0.8181 |
| validation/Ubuntu-M | 65.6183% | 65.3845% | -0.2338 |
| validation/FreeMonoBold | 60.4785% | 61.7107% | +1.2322 |
| validation/LiberationSerif-BoldItalic | 62.6023% | 63.1566% | +0.5543 |
| validation/Lato-Italic | 64.5543% | 64.8765% | +0.3222 |
| validation/FreeSansOblique | 55.6663% | 55.6229% | -0.0434 |
| mixed/NotoSerif-Regular | 61.9185% | 62.1475% | +0.2290 |
| mixed/NotoSansDisplay-Bold | 75.2384% | 75.2384% | +0.0000 |
| mixed/LiberationSans-Regular | 63.9432% | 64.8644% | +0.9212 |
| mixed/UbuntuMono-R | 58.5617% | 59.3307% | +0.7691 |
| mixed/Lato-Bold | 72.8508% | 73.2965% | +0.4457 |
| **Mean** | 65.0242% | 65.3200% | +0.2958 |

Twelve improve, three stay unchanged and five decline. Slanted Display
loses 1.31 points. Review the suggestions before applying a group.

## Final verification

Trial 36 passes all 88 Blood tests and the complete QA suite. Across
20 sources, the 120 supplied records are unchanged and each of the
three reconstruction scores improves on every design compared with 00.
The five weights per design retain 350 mappings, with no weight ties
or reversals. The 80 settings, 34 presets and 1,220 joins also pass.

Chromium, Firefox and WebKit pass migration, offline export and the
separate guided review. The latter covers a stale lock, a protected
drawing, an existing revision, saved alternates, exact reuse of n under
the tilde, discard, grouped acceptance and reopening. The contextual
export retains its extra glyph and calt feature. The standard export
passes strict contour checks in all three engines.

See [the local workshop guide](workshop.md) to try it.

## Release build 0.12.0

Run 37 updates the workshop version label. The WebAssembly module, all
20 design measurements and the separate guided comparison are identical
to trial 36. The 120 supplied records match the frozen baseline. The
staged library passes its browser checks at desktop and mobile widths.
