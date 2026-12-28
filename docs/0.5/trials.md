# Fontur 0.5 Latin trials

## Goal

Generate the frozen 350-code-point repertoire from the KONTUR raster and the default controls. Cover U+0020–U+007E, U+00A0–U+00FF, U+0100–U+017F and `ȘșȚțẞ–—‘’‚“”„•…‹›€−∞≠≤≥≈√™‰†‡←→`. Export 348 drawing records and both blank spaces. Generate genuine lowercase, including æ, ø and å. Preserve all 46 original packet records byte for byte and retain their exact exported outlines and advances. Check rendering and disclose shared mappings and duplicate outlines. Use up to 20 measured trials.

Use the same [five designs](../../tests/designs/five.json) throughout. The five regular upright files in [validation-05.json](../../tests/designs/validation-05.json) have different SHA-256 fingerprints from every prior fixture. Four have all 350 reference mappings and Rasa lacks U+017F. The files are reserved for independent validation of the selected candidate.

## Benchmark

`tests/latin.cjs` uses Chromium and Python 3 with fontTools. Set `FONTUR_FONTS` if the reference fonts live outside `/usr/share/fonts/truetype`. The benchmark repeats the existing KONTUR raster and calls `buildGlyphs` with `[128, 28, 90, 82, 51, 511]`. The only inputs to the generator are the extracted raster, its segments, the KONTUR labels and the controls. When present, `expandLatin(packet)` receives the original packet and returns `{packet, glyphs}` with an `Int32Array` and a glyph `Map`. The returned packet must contain every original record verbatim. It may add a partial repertoire. The full result goes directly to `trueType`. If the hook is absent, the benchmark exports the original 46 records.

The report counts Unicode cmap entries, inked mappings, packet drawings, distinct exported outlines, shared glyph IDs and duplicated outlines. Space and NBSP have separate entries for mapping, width and blankness. It records points and TTF/SVG bytes. The two benchmark SVGs use different repertoires and serialization, so compare Latin SVG sizes with other Latin runs. The 46 packet records and their TTF drawings and advances are fingerprinted and checked against 00.

Lowercase fidelity uses alpha overlap at a common 112 px cap height with a shared baseline and centered advances. The report includes each Unicode lowercase letter, ASCII and Danish subscores, and the overall mean. A missing drawing or a case alias contributes zero to genuine lowercase fidelity. The visible mean separately scores exported aliases as they appear and counts missing glyphs as zero. Unsupported reference glyphs have null scores and are excluded from the applicable denominator. At a 448 px cap height each drawn packet glyph is checked against its TTF rendering. The soft hyphen gets an isolated proof using its exported outline at a temporary private-use code point, since browsers hide U+00AD in unbroken text. The raw TTF retains its original mapping.

Inspect `latin-words.png` across the five designs, the per-design coverage sheets and the existing `compare.png` and `extras.png`. Mixed words use each font's actual individual advances at the displayed size. Orange identifies a case alias. Missing characters are marked and have zero advance. Only actual cmap mappings are eligible for drawing. References stay in the local font directory. Raw exports, specimen sheets and logs stay local under `build/05/NN` and `build/05/NN/latin`.

```sh
NN=00
mkdir -p "build/05/$NN"
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
node tests/measure.cjs "build/05/$NN" --extended
node tests/extended.cjs "build/05/$NN/measure.json" docs/0.4/release.json docs/0.3/00.json --complete --reproduce
node tests/latin.cjs "build/05/$NN"
```

For each trial, set `NN` to its number, run both benchmarks and review all five rows and specimens. Record the hypothesis, results, material letter-level changes and the decision against both 00 and the best accepted candidate. Keep the best revision recoverable and change strategy after three unproductive attempts. Count only changed candidates measured on all five designs. For independent validation, pass `tests/designs/validation-05.json` as the second argument to the Latin benchmark.

## 00 · Fontur 0.4 baseline

The uncached build passed 24 Blood tests with zero lint findings. The [existing benchmark](00.json) reproduced the [0.4 release](../0.4/release.json) apart from runtime. All five TTFs, all five SVGs, `compare.png` and `extras.png` matched the local 0.4 release artifacts byte for byte. The independent contour and TTF checks passed for all five Latin exports, which also match the five existing TTFs byte for byte.

Every face in the [Latin baseline](00-latin.json) maps 76 of 350 code points. Those include 46 distinct ink drawings, 29 lowercase aliases to capitals and U+0020 at advance 290. NBSP is absent. All five references support the entire frozen repertoire. Genuine lowercase fidelity is 0% on each design. The specimens show the exported forms as all caps.

| Design | Points | TTF bytes | Latin SVG bytes | Visible lowercase | Visible ASCII lowercase | Visible Danish lowercase | TTF/path overlap at 448 px |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Heavy | 1037 | 5296 | 11631 | 7.83% | 33.45% | 39.02% | 99.91% |
| Narrow | 1057 | 5360 | 11647 | 5.47% | 23.65% | 24.71% | 99.86% |
| Slab | 1235 | 5796 | 12992 | 8.19% | 35.75% | 34.21% | 99.88% |
| Serif | 1277 | 5988 | 13330 | 4.52% | 19.60% | 20.03% | 99.81% |
| Mono | 1009 | 5224 | 11108 | 7.68% | 33.05% | 36.02% | 99.87% |

The lowest 448 px overlap for any individual outline was 99.60%. An isolated synthetic fixture verified partial expansion, including a drawn lowercase, retained aliases, missing glyphs and the soft-hyphen proof. Trial 00 is the starting selection. It consumes no measured trial.

## 01 · First lowercase families and expanded TrueType mapping

Infer the lowercase proportions, weight, contrast, shoulders, serifs and bearings from the original outlines. The Blood recipes share quadratic bowls and arches and draw distinct `bdhijlmnopqru`. The expanded export retains all 46 original records, maps the 13 new drawings directly and uses one blank glyph for U+0020 and U+00A0 at advance 290. Trial 00 mapped 76 characters through 46 drawings, 29 case aliases and one space. Trial 01 maps 61 characters through 59 distinct drawings and two spaces. There are no duplicate drawings or case aliases in the expanded export.

The [existing benchmark](01.json) reproduced every row of [00](00.json) apart from runtime. The five original TrueType files, five SVGs and both specimen sheets match 00 byte for byte. The uncached build passed all 27 Blood tests with zero lint findings. Native export tests exercised 348 drawing records, sparse Unicode mappings through U+2265, both spaces and the TrueType checksum. The [Latin benchmark](01-latin.json) verified the original records and exported outlines and advances on all five designs. The independent contour review checked every new drawing for crossings, counter containment and dot separation across the five designs and Ink. Ink also retains all 46 original records and reproduces its legacy export bytes.

| Design | Points 00 → 01 | TTF bytes 00 → 01 | Latin SVG bytes 00 → 01 | Genuine lowercase 00 → 01 | Visible lowercase 00 → 01 | Visible ASCII 00 → 01 | TTF/path overlap at 448 px 00 → 01 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Heavy | 1037 → 1334 | 5296 → 6220 | 11631 → 15280 | 0% → 7.75% | 7.83% → 7.75% | 33.45% → 37.55% | 99.91% → 99.91% |
| Narrow | 1057 → 1354 | 5360 → 6280 | 11647 → 15304 | 0% → 7.32% | 5.47% → 7.32% | 23.65% → 35.49% | 99.86% → 99.85% |
| Slab | 1235 → 1613 | 5796 → 6908 | 12992 → 17299 | 0% → 7.19% | 8.19% → 7.19% | 35.75% → 34.86% | 99.88% → 99.88% |
| Serif | 1277 → 1655 | 5988 → 7092 | 13330 → 17584 | 0% → 4.29% | 4.52% → 4.29% | 19.60% → 20.78% | 99.81% → 99.82% |
| Mono | 1009 → 1306 | 5224 → 6144 | 11108 → 14714 | 0% → 4.18% | 7.68% → 4.18% | 33.05% → 20.26% | 99.87% → 99.86% |

The lowest individual render overlap remains 99.60%. Exported x-height is 502–532 units across the five designs and 537 in Ink, with a 720-unit cap height. The specimen sheets show disproportionate width in the Serif arches, especially `h n u` at 10–13% overlap, and Slab `n` is nearly as wide as its capital `H`. The `j` hook is among the weakest shapes across the five designs. Ink's new strokes are thin beside the uneven weights in its original drawings. Mono has the largest visible-score drop after removing the case aliases. Danish lowercase remains undrawn and its visible score falls to zero in all five designs.

Keep 01 as the first working lowercase and export foundation. Further lowercase, accents and symbols remain open.

## 02 · Complete the basic and Danish lowercase alphabet

Draw `acefgkstv wxyzæøå` using the lowercase proportions, contrast and bearings established in 01. Use a double-storey `a`, a single-storey `g` with a hooked descender, joined bowls for `æ`, a split counter for `ø`, and the same `a` with a separate ring for `å`. Reuse the donor diagonals for `v w x` when they have a single outer contour. Ink's capital `V` has a counter, so its lowercase uses the diagonal recipe.

The [Latin benchmark](02-latin.json) maps 77 of 350 code points per face, up from 61 in [01](01-latin.json) and 76 in [00](00-latin.json). It counts 75 distinct ink drawings, up from 59 in 01 and 46 in 00. All 29 ASCII and Danish lowercase letters have their own drawings. Space and NBSP share the sole blank glyph at advance 290. All 59 records from 01 and their exported outlines, advances and cmap assignments match byte for byte on all five designs and Ink. The [existing benchmark](02.json) reproduces 00 and 01 apart from runtime. The five default TTFs, five default SVGs and both specimen sheets match both trials byte for byte.

| Design | Points 00 → 01 → 02 | TTF bytes 00 → 01 → 02 | Latin SVG bytes 00 → 01 → 02 | Visible lowercase 00 → 01 → 02 | Visible ASCII 00 → 01 → 02 | Visible Danish 00 → 01 → 02 | TTF/path overlap at 448 px |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Heavy | 1037 → 1334 → 1806 | 5296 → 6220 → 7960 | 11631 → 15280 → 20574 | 7.83% → 7.75% → 16.44% | 33.45% → 37.55% → 71.36% | 39.02% → 0% → 72.07% | 99.91% |
| Narrow | 1057 → 1354 → 1826 | 5360 → 6280 → 8024 | 11647 → 15304 → 20517 | 5.47% → 7.32% → 14.42% | 23.65% → 35.49% → 63.45% | 24.71% → 0% → 55.82% | 99.84% |
| Slab | 1235 → 1613 → 2113 | 5796 → 6908 → 8716 | 12992 → 17299 → 22819 | 8.19% → 7.19% → 15.58% | 35.75% → 34.86% → 67.84% | 34.21% → 0% → 66.17% | 99.87% |
| Serif | 1277 → 1655 → 2155 | 5988 → 7092 → 8908 | 13330 → 17584 → 23043 | 4.52% → 4.29% → 9.65% | 19.60% → 20.78% → 41.69% | 20.03% → 0% → 44.19% | 99.81% |
| Mono | 1009 → 1306 → 1778 | 5224 → 6144 → 7884 | 11108 → 14714 → 19923 | 7.68% → 4.18% → 8.89% | 33.05% → 20.26% → 38.58% | 36.02% → 0% → 38.90% | 99.85% |

Genuine lowercase scored 0% in 00 and equals the visible scores in 01 and 02. The uncached build passed all 29 Blood tests with zero lint findings. Native tests cover winding, crossings, counter containment, ascenders, descenders and the reused `a` outline. Independent contour checks passed on all 16 new drawings in the five designs and Ink. The lowest individual export overlap declined from 99.60% in 01 to 99.53%.

Keep 02. In the word specimens all five designs render `København` and `Blåbærgrød` in mixed case. The `v` and `w` need spacing review, the Slab `g` has a heavy right side, the Serif `h m n u` remain wide, and the Mono lowercase has tight spacing. Narrow `f` scores 29.76%, Serif `w` scores 22.69%, and Mono `v` scores 19.91%. The remaining 273 mappings, including accented letters beyond Danish and `ß`, stay open.

## 03 · Infer arch widths and more even advances

Measure the upright between its projecting feet and reserve space for those feet in the lowercase arches. The repeated shoulder in `m` has a weight-dependent minimum aperture. Use the advance of capital `I` relative to `H` and `O` to blend toward more even lowercase advances. In that blend, broaden round letters and the `j` hook, fit the two arches of `m` and bowls of `æ` within the available width, and increase sidebearings on narrow letters.

The [Latin benchmark](03-latin.json) retains 75 distinct ink drawings across 77 mappings in every face. The 46 original packet records, their TrueType outlines and their advances match [00](00-latin.json) and [02](02-latin.json). The [existing benchmark](03.json) reproduces 00 and 02 apart from runtime. All five default SVGs, all five default TTFs and both specimen sheets match both trials byte for byte. The expanded Heavy, Narrow and Ink TTFs match 02 byte for byte. The uncached build passed all 30 Blood tests with zero lint findings. Independent contour checks passed on all 29 lowercase letters in the five designs and Ink, including the repeated serif shoulders, counters, dots and ring. The lowest individual export overlap remains 99.53%.

| Design | Visible lowercase 00 → 02 → 03 | Visible ASCII 00 → 02 → 03 | Visible Danish 00 → 02 → 03 | TTF bytes 02 → 03 | Latin SVG bytes 02 → 03 | TTF/path overlap at 448 px |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Heavy | 7.83% → 16.44% → 16.44% | 33.45% → 71.36% → 71.36% | 39.02% → 72.07% → 72.07% | 7960 → 7960 | 20574 → 20574 | 99.91% |
| Narrow | 5.47% → 14.42% → 14.42% | 23.65% → 63.45% → 63.45% | 24.71% → 55.82% → 55.82% | 8024 → 8024 | 20517 → 20517 | 99.84% |
| Slab | 8.19% → 15.58% → 15.50% | 35.75% → 67.84% → 67.49% | 34.21% → 66.17% → 66.17% | 8716 → 8712 | 22819 → 22800 | 99.87% |
| Serif | 4.52% → 9.65% → 10.78% | 19.60% → 41.69% → 47.16% | 20.03% → 44.19% → 44.19% | 8908 → 8904 | 23043 → 23022 | 99.81% |
| Mono | 7.68% → 8.89% → 11.97% | 33.05% → 38.58% → 52.55% | 36.02% → 38.90% → 47.48% | 7884 → 7904 | 19923 → 20007 | 99.85% |

Genuine lowercase scored 0% in 00 and equals the visible scores in 02 and 03. All point counts match 02. Serif `n` advances 499 units, down from 779 beside its 794-unit `H`. Its `h n u` each gain 37–41 percentage points and `w` gains 25.45. Serif `m` remains tight in words, and `v` and `k` lose 35.73 and 11.03 points. Slab `n` advances 593 units, down from 839 beside its 875-unit `H`. Slab `m` gains 14.48 points and `h n u` gain 5–8, while `v x k` lose 13–22 points. Slab `g` remains heavy on the right.

Mono lowercase advances span 559–587 units. Its specimen words have more even spacing, with especially wide sidebearings around the thin `i` and `l`. Its `o`, `v`, `j` and `g` gain 36.92, 28.49, 14.26 and 9.85 points. Its `æ` loses 8.78, `k` loses 7.84, and `m w f` each lose about 5. The Ink specimen retains its thin strokes and reads consistently with 02.

Keep 03. Serif and Mono gain 5.47 and 13.97 points respectively in mean ASCII lowercase overlap, and the specimen words show the intended narrower arches and more even advances. Slab and Serif diagonals need a separate width rule. The remaining 273 mappings stay open.

## 04 · Give k, v and x the full upright width

Use the full width of the upright capital as the starting span for `k v x`, including space for the projected terminals. Fit `v x` toward the inferred cell width and let the sidebearings fit `k` to that cell. The packet comparison against [03](03-latin.json) found changes only in `k v x` in Slab and Serif and in `k` in Mono. This retains the shorter arches, the `w` widths and the Mono `v o` from 03.

The [existing benchmark](04.json) reproduces [00](00.json), [02](02.json) and [03](03.json) apart from runtime. The five default SVGs, five default TTFs and both specimen sheets match all three trials byte for byte. The [Latin benchmark](04-latin.json) verifies the original 46 packet records and their exact TrueType outlines and advances. All faces retain 75 distinct ink drawings and 77 mappings. The expanded Heavy, Narrow and Ink TTFs match 03 byte for byte. The uncached build passed all 30 Blood tests with zero lint findings. Independent contour checks passed on 174 lowercase outlines across the five designs and Ink.

| Design | Visible lowercase 00 → 02 → 03 → 04 | Visible ASCII 00 → 02 → 03 → 04 | Visible Danish 04 | TTF/SVG bytes 04 | TTF/path overlap at 448 px |
| --- | ---: | ---: | ---: | ---: | ---: |
| Heavy | 7.83% → 16.44% → 16.44% → 16.44% | 33.45% → 71.36% → 71.36% → 71.36% | 72.07% | 7960 / 20574 | 99.91% |
| Narrow | 5.47% → 14.42% → 14.42% → 14.42% | 23.65% → 63.45% → 63.45% → 63.45% | 55.82% | 8024 / 20517 | 99.84% |
| Slab | 8.19% → 15.58% → 15.50% → 15.88% | 35.75% → 67.84% → 67.49% → 69.31% | 66.17% | 8712 / 22800 | 99.88% |
| Serif | 4.52% → 9.65% → 10.78% → 11.15% | 19.60% → 41.69% → 47.16% → 48.93% | 44.19% | 8904 / 23024 | 99.81% |
| Mono | 7.68% → 8.89% → 11.97% → 12.04% | 33.05% → 38.58% → 52.55% → 52.85% | 47.48% | 7904 / 20007 | 99.85% |

Genuine lowercase scored 0% in 00 and equals the visible scores in 02–04. Danish scores and point counts match 03. The lowest individual export overlap remains 99.53%. Slab `k v x` recover their 02 scores, gaining 12.64, 21.52 and 13.04 percentage points over 03. Serif `k v` gain 11.03 and 35.73 points. Serif `x` loses 0.88 points as it returns to its 02 width. Mono `k` regains its 02 score of 48.16%, up from 40.32%, at the 562-unit advance from 03.

Keep 04. The wider diagonals sit more evenly alongside the arches in Slab and Serif in `kvik`, `vækst` and `København`. Ink retains the very dark triangular lower arm in `k` visible in 02 and 03. The remaining 273 mappings stay open.

## 05 · Draw 163 precomposed accented letters

Add the missing letters whose canonical decomposition is an ASCII base plus one mark. Build the 14 marks from each face's stroke weight and proportions. Use the existing base drawing and advance, remove the dot from `i j` under upper marks, retain the dot on `į`, and give `İ` its own dot. Draw right-hand carons on `ď ť ľ Ľ` and a turned comma above `ģ`. Give `ȘșȚț` distinct comma-below outlines. The existing `Å å` drawings are retained.

The [Latin benchmark](05-latin.json) maps 240 of 350 code points, up from 76 in [00](00-latin.json) and 77 in [04](04-latin.json). It counts 238 distinct ink drawings, up from 46 and 75. The two spaces share one blank glyph at advance 290. The case alias and duplicate outline counts are zero. All 75 drawings and their advances match 04 byte for byte on the five designs and Ink. The 46 original records and their exported outlines and advances retain their 00 fingerprints. The [existing benchmark](05.json) reproduces [00](00.json) and [04](04.json) apart from runtime. All five default TTFs, all five default SVGs and both specimen sheets match both trials byte for byte.

| Design | Visible lowercase 00 → 04 → 05 | New accented lowercase mean | Points 04 → 05 | TTF / Latin SVG bytes 04 → 05 | TTF/path overlap at 448 px 04 → 05 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Heavy | 7.83% → 16.44% → 61.33% | 69.83% | 1806 → 7021 | 7960 / 20574 → 27532 / 75861 | 99.91% → 99.90% |
| Narrow | 5.47% → 14.42% → 53.07% | 60.12% | 1826 → 7170 | 8024 / 20517 → 27952 / 75967 | 99.84% → 99.84% |
| Slab | 8.19% → 15.88% → 55.69% | 61.93% | 2113 → 8266 | 8712 / 22800 → 30516 / 84882 | 99.88% → 99.87% |
| Serif | 4.52% → 11.15% → 39.24% | 43.70% | 2155 → 8468 | 8904 / 23024 → 31460 / 86267 | 99.81% → 99.79% |
| Mono | 7.68% → 12.04% → 42.10% | 46.77% | 1778 → 7146 | 7904 / 20007 → 27912 / 75777 | 99.85% → 99.83% |

Genuine lowercase scored 0% in 00 and equals visible lowercase in 04 and 05. The 81 new lowercase letters account for the gains across all five designs. Every previous per-letter score, the ASCII and Danish subscores, and the previous per-letter export overlaps match 04. The lowest individual export overlap is 99.49% for Serif `ë`, down from 99.53% in 04. The uncached build passed all 31 Blood tests with zero lint findings. Independent fontTools and Shapely checks passed on all 978 new outlines across the five designs and Ink. The outlines span −180 to 915 units, with at least 11 units of clearance from each mark to its base.

The reviewed specimens show `École` and `Țară` fully drawn, with `Ł` and `ß` still missing. The shorter right-hand mark on `ť` clears its crossbar. Cedillas and ogoneks sit just below the base with a small visible gap. Serif `ĵ` scores 16.47%, and Mono `ď` scores 27.66%; the latter widens by 70 units to fit its caron. Keep 05 for the added coverage and preservation of the accepted drawings. The remaining 110 mappings stay open.

## 06 · Draw the remaining 29 Latin letters

Add `ª µ º Ð Þ ß ð þ Đ đ Ħ ħ ı Ĳ ĳ ĸ Ŀ ŀ Ł ł ŉ Ŋ ŋ Œ œ Ŧ ŧ ſ ẞ`. Reuse packet contours for the ordinals, dotless i, IJ pairs, kra and middle-dot forms. Draw joined bowls, descenders and crossed stems with each face’s proportions and stroke weights. Join the O and E contours in both cases. Give `ß` a rounded upper turn and `ẞ` an angular capital shoulder.

The [Latin benchmark](06-latin.json) maps 269 of 350 code points per face, up from 76 in [00](00-latin.json) and 240 in [05](05-latin.json). It counts 267 distinct ink drawings, up from 46 and 238. U+0020 and U+00A0 share one blank glyph at advance 290. Case aliases and duplicate ink outlines both total zero. All 238 earlier records and their exported outlines and advances match 05 on the five designs and Ink. The 46 original records, outlines and advances retain their 00 fingerprints. The [existing benchmark](06.json) reproduces [00](00.json) and [05](05.json) apart from runtime. All five default TTFs, all five default SVGs and both specimen sheets match both trials byte for byte.

| Design | Visible lowercase 00 → 05 → 06 | Mean for the 16 new lowercase letters | Points 05 → 06 | TTF / Latin SVG bytes 05 → 06 | TTF/path overlap at 448 px 05 → 06 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Heavy | 7.83% → 61.33% → 70.41% | 71.49% | 7021 → 7812 | 27532 / 75861 → 30436 / 84624 | 99.90% → 99.90% |
| Narrow | 5.47% → 53.07% → 60.20% | 56.13% | 7170 → 7947 | 27952 / 75967 → 30816 / 84472 | 99.84% → 99.84% |
| Slab | 8.19% → 55.69% → 64.01% | 65.51% | 8266 → 9191 | 30516 / 84882 → 33708 / 94564 | 99.87% → 99.88% |
| Serif | 4.52% → 39.24% → 45.99% | 53.13% | 8468 → 9405 | 31460 / 86267 → 34708 / 96010 | 99.79% → 99.79% |
| Mono | 7.68% → 42.10% → 48.23% | 48.28% | 7146 → 7931 | 27912 / 75777 → 30800 / 84430 | 99.83% → 99.83% |

Genuine lowercase scored 0% in 00 and equals visible lowercase in 05 and 06. All earlier lowercase and export overlap scores match 05, including the ASCII and Danish subscores. The lowest individual export overlap is 99.47% for Serif `ª`, down from 99.49% in 05. The uncached build passed all 32 Blood tests with zero lint findings. Independent fontTools and Shapely checks passed on all 174 new outlines across the five designs and Ink. New point bounds span −177 to 733 units, and the sampled minimum clearance between contours is 5.5 units in Ink `ª`.

The five coverage sheets and the six-design word proof show the new letters in `Łódź`, `Straße`, `STRAẞE`, `Œuvre` and `cœur`. Narrow `ĳ` scores 24.89%, Serif `ß` 33.78% and Mono `ŀ` 13.80%. Ink `ĸ` inherits the dark diagonal from its capital K donor. Keep 06 for full letter coverage and the gains in lowercase fidelity across all five designs. The 81 remaining mappings are punctuation, symbols and non-letter numbers.

## 07 · Draw 47 punctuation marks and symbols

Use each face’s stem and bar weights for the delimiters, slashes, arrows and daggers. Share geometry between paired delimiters, flatten the straight quote terminals and curve the opening, closing and low quotes. Use the existing period and comma for the semicolon and turn the original exclamation and question marks for Spanish. Set the soft hyphen, en dash and em dash from the original hyphen’s height and weight. Add clearance between the two strokes of each guillemet after the Heavy and Slab diagnostics found touching contours.

The [Latin benchmark](07-latin.json) maps 316 of 350 code points per face, up from 76 in [00](00-latin.json) and 269 in [06](06-latin.json). It counts 314 distinct ink drawings, up from 46 and 267. There are zero case aliases or duplicate ink outlines. U+0020 and U+00A0 share one blank glyph at advance 290. All 267 earlier packet records, exported outlines and advances match 06 on the five designs and Ink. The 46 original records, outlines and advances retain their 00 fingerprints. The [existing benchmark](07.json) reproduces [00](00.json) and [06](06.json) apart from runtime. The five default TTFs, five default SVGs and both specimen sheets match both trials byte for byte.

| Design | Visible lowercase 00 → 06 → 07 | Points 06 → 07 | TTF / Latin SVG bytes 06 → 07 | TTF/path overlap at 448 px 00 → 06 → 07 |
| --- | ---: | ---: | ---: | ---: |
| Heavy | 7.83% → 70.41% → 70.41% | 7812 → 8409 | 30436 / 84624 → 33508 / 91856 | 99.91% → 99.90% → 99.89% |
| Narrow | 5.47% → 60.20% → 60.20% | 7947 → 8544 | 30816 / 84472 → 33888 / 91582 | 99.86% → 99.84% → 99.82% |
| Slab | 8.19% → 64.01% → 64.01% | 9191 → 9788 | 33708 / 94564 → 36776 / 101822 | 99.88% → 99.88% → 99.86% |
| Serif | 4.52% → 45.99% → 45.99% | 9405 → 10002 | 34708 / 96010 → 37784 / 103205 | 99.81% → 99.79% → 99.78% |
| Mono | 7.68% → 48.23% → 48.23% | 7931 → 8456 | 30800 / 84430 → 33724 / 90842 | 99.87% → 99.83% → 99.82% |

Genuine lowercase scored 0% in 00 and equals visible lowercase in 06 and 07. Every lowercase metric and every earlier individual export overlap matches 06. The lowest individual export overlap falls from 99.47% for Serif `ª` to 98.09% for the standalone Narrow macron `¯`. The uncached build passed all 33 Blood tests with zero lint findings. Independent fontTools and Shapely checks passed for all 282 new outlines across the five designs and Ink. The new points span −163 to 805 units, with at least 15.6 units of sampled clearance between contours.

The five coverage sheets and the mixed-case proofs across all six designs show readable opposing quotes, matched delimiters, distinguishable dash lengths and the mapped soft hyphen in isolation. Mono puts more space around the narrow quotes and bars, and Ink retains light, irregular strokes in its rotated question mark. Keep 07 for the added punctuation coverage with all earlier drawings preserved. The remaining 34 mappings include currency, arithmetic and commercial symbols and non-letter numbers.

## 08 · Complete the repertoire with 34 symbols

Use each face’s stem weight, bar weight and proportions to draw the ampersand, section and paragraph signs, currencies and mathematical operators. Give the ampersand two counters and the infinity sign continuous loops. Preserve the original figure and capital styles in the superscripts, fractions, copyright, registered and trademark signs by scaling their donor contours. The diagnostic pass corrected the section sign’s winding and separated the Heavy plus-minus contours.

The [Latin benchmark](08-latin.json) maps all 350 characters per face and counts 348 distinct ink drawings. [00](00-latin.json) mapped 76 characters with 46 distinct drawings, and [07](07-latin.json) mapped 316 with 314 distinct drawings. U+0020 and U+00A0 share one blank glyph at advance 290. Case aliases and duplicate ink outlines both total zero. All 314 earlier records, outlines and advances match 07 across the five designs and Ink. The 46 original records, outlines and advances retain their 00 fingerprints. The [existing benchmark](08.json) reproduces [00](00.json) and [07](07.json) apart from runtime. The five default TTFs, five default SVGs and both specimen sheets match both trials byte for byte.

| Design | Visible lowercase 00 → 07 → 08 | Points 00 → 07 → 08 | TTF / Latin SVG bytes 07 → 08 | TTF/path overlap at 448 px 00 → 07 → 08 |
| --- | ---: | ---: | ---: | ---: |
| Heavy | 7.83% → 70.41% → 70.41% | 1037 → 8409 → 9385 | 33508 / 91856 → 37160 / 101898 | 99.91% → 99.89% → 99.88% |
| Narrow | 5.47% → 60.20% → 60.20% | 1057 → 8544 → 9527 | 33888 / 91582 → 37568 / 101659 | 99.86% → 99.82% → 99.81% |
| Slab | 8.19% → 64.01% → 64.01% | 1235 → 9788 → 10798 | 36776 / 101822 → 40512 / 112135 | 99.88% → 99.86% → 99.85% |
| Serif | 4.52% → 45.99% → 45.99% | 1277 → 10002 → 11013 | 37784 / 103205 → 41540 / 113432 | 99.81% → 99.78% → 99.77% |
| Mono | 7.68% → 48.23% → 48.23% | 1009 → 8456 → 9431 | 33724 / 90842 → 37388 / 100854 | 99.87% → 99.82% → 99.82% |

Genuine lowercase scored 0% in 00 and equals visible lowercase in 07 and 08. All lowercase metrics and each earlier individual export overlap match 07. Narrow `©` has the lowest overlap among the new symbols at 99.38%. Narrow `¯` remains the lowest overall at 98.09%. The uncached build passed all 34 Blood tests with zero lint findings. Independent fontTools and Shapely checks passed for all 204 new outlines across the five designs and Ink. New point bounds span −94 to 793 units, with minimum sampled contour clearance of 3.4 units in Ink `¼`.

The five coverage sheets and six-design mixed-case proofs show legible currency signs, fractions and paired operators. Ink carries the angular, fine strokes of its donor letters and digits into its miniatures. Keep 08 for complete coverage and exact preservation of every accepted drawing. The expanded TTFs grow by 3.65–3.76 kB against 07. Independent validation remains pending.

## 09 · Correct TrueType bounds below the baseline

Initialize both glyph maxima from the first point, as for the minima. In [08](08-latin.json), U+005F had a saved `yMax` of zero even though all its points were below the baseline. The new native regression checks the signed bounds in the encoded glyph header. The uncached build passed all 35 Blood tests with zero lint findings.

The [existing benchmark](09.json) reproduces [00](00.json) and [08](08.json) apart from runtime. The five default TTFs, five default SVGs and both specimen sheets match both trials byte for byte. The [Latin report](09-latin.json) matches 08 across all five designs, including every per-letter score, the 350 mappings, 348 distinct drawings and the two blank spaces. The 46 original packet records, exported outlines and advances retain their 00 fingerprints. The reviewed coverage sheets and mixed-word specimens match 08 byte for byte, and the underscore sits below the baseline in each coverage sheet.

The strict checker found one incorrect underscore bound in each of the 39 trial 08 fonts and passed all 39 fresh trial 09 exports. These include the five Latin benchmarks and 34 workshop exports covering Kontur, Slab, Relay and Ink. The only raw TTF changes are the underscore `yMax`, the `glyf` table checksum and the `head` checksum adjustment. This corrects the bounds with no change in file size or rendering. Keep 09. Independent validation remains pending.

## 10 · Fit the lowercase k join to the diagonal strokes

Intersect the outside edges of the two diagonals, keeping each parallel to its inside edge at full correction. Blend the fork toward that intersection when the old join spreads beyond the terminal width and the serif allowance. Keep the two terminals, the full outline span and the advance. In Ink the lower arm measures 7.83 times the terminal width at the stem in [09](09-latin.json) and 0.98 times in 10. The six-design proof shows a distinct lower diagonal in Ink `k` and `ķ`, including in `kvik` and `ķirsis`.

The [existing benchmark](10.json) reproduces [00](00.json) and [09](09.json) apart from runtime. The five default TTFs, five default SVGs and both specimen sheets match both trials byte for byte. The [Latin benchmark](10-latin.json) retains all 350 mappings and 348 distinct ink drawings, up from 76 mappings and 46 drawings in [00](00-latin.json). The original 46 packet records, exported outlines and advances retain their 00 fingerprints. Heavy, Slab, Serif and Mono match 09 across all Latin metrics, coverage sheets and mixed-word specimens. In Narrow, only `k` and `ķ` change. Their reference overlaps move from 64.16% to 62.89% and 59.53% to 58.66%. Narrow visible lowercase measures 5.47% in 00, 60.20% in 09 and 60.18% in 10. Mean and minimum export overlap match 09 in every face. The Narrow Latin TTF grows by four bytes.

The uncached build passed all 36 Blood tests with zero lint findings. Strict checks passed all 39 TTFs. A point and metrics comparison against 09 found changes only in `k` and `ķ` across 16 fonts, with all advances and sidebearings preserved. The cedilla follows its baseline anchor by eight to nine units in Ink and up to one unit in Narrow. Two Slab workshop settings, compact and low crossbar, also get a small correction where the inferred stem has no serif. The default Slab and nine other Slab settings match 09 byte for byte. Keep 10 for clearer Ink diagonals with a small cost in Narrow fidelity. Independent validation remains pending.

## 11 · Integrate Full Latin into the offline workshop

Offer Full Latin by default when the source provides all 46 base glyphs. The workshop previews mixed case, browses 348 drawings by category or Unicode search, and supports Narrow and Wide proposals for lowercase, accents and symbols. The Full Latin switch also appears on Ink. Version 3 projects preserve decisions for inactive glyphs, while compatible legacy projects keep version 2. Existing catalogue links and older projects open in the original mode.

The [existing benchmark](11.json) reproduces the metrics in [00](00.json) and [10](10.json) apart from runtime. The five default TTFs and both specimen sheets match both trials byte for byte. The [Latin report](11-latin.json), expanded exports, coverage sheets and mixed-word specimens match 10 byte for byte across all five designs. All five faces retain 350 mappings and 348 distinct ink drawings, up from 76 mappings and 46 distinct ink drawings in [00](00-latin.json).

The uncached build passed all 37 Blood tests with zero lint findings, and strict checks passed all 39 TTFs. Chromium checks passed at 320 px and desktop widths, including proposals, protected source drawings and exact SVG and TTF export after project reopen. Reject 11 because the serializer reads the active workshop mode and changes the top edge of all five original benchmark SVGs from −190 to −200. Their outlines, widths and bottom edges are preserved. Trial 12 supersedes 11.

## 12 · Fit SVG framing to the proof

Extend the SVG top only when a drawing exceeds the original −190-unit edge. Allow 20 units beyond the highest point in that case, and retain the original bottom edge calculation for descenders. The export frame follows the proof’s geometry independent of the workshop mode.

The [existing benchmark](12.json) reproduces [00](00.json) and [10](10.json) apart from runtime. All five default TTFs, all five default SVGs and both specimen sheets match both trials byte for byte. The [Latin report](12-latin.json), all expanded TTFs and SVGs, all five coverage sheets and the mixed-word specimens match 10 byte for byte. All 350 characters and 348 distinct drawings are preserved. Genuine lowercase overlap is unchanged from 10 at 45.99–70.41% across the five designs, up from 0% in [00](00-latin.json). Mean TTF/path overlap at 448 px stays at 99.77–99.88%.

The uncached build passed all 37 Blood tests with zero lint findings. Strict checks passed all 39 TTFs, including 34 workshop settings exports that also match 10 byte for byte. In Chromium, the live `Ůș` proof exported with a 20-unit margin above its highest point and below its lowest point. A wordmark drawn from the original repertoire exported byte for byte across both modes. Desktop and 320 px checks passed, including version 3 project replay with inactive lowercase locks and the existing version 2 projects. Keep 12. Cross-browser release checks, independent validation and offline packaging remain pending.

## 13 · Fit the I-family to the inferred spacing

Give plain faces with a strong cell-width signal a broad baseline on `i`, a left entry and right foot on `l`, and a left entry on `j`. Use the inferred cell and stroke weight for their reach and thickness. In strongly serifed faces, give `j` a tighter hook and use the `i` advance as a spacing target. Its dot stays centered over the stem. Accents and compound drawings inherit the revised contours.

| Design | Visible lowercase 00 → 12 → 13 | Visible ASCII 12 → 13 | Mean TTF/path overlap at 448 px |
| --- | ---: | ---: | ---: |
| Heavy | 7.83% → 70.41% → 70.41% | 71.36% → 71.36% | 99.88% |
| Narrow | 5.47% → 60.18% → 60.18% | 63.40% → 63.40% | 99.81% |
| Slab | 8.19% → 64.01% → 64.46% | 69.31% → 70.29% | 99.85% |
| Serif | 4.52% → 45.99% → 46.64% | 48.93% → 50.81% | 99.77% |
| Mono | 7.68% → 48.23% → 49.29% | 52.85% → 53.58% | 99.82% |

Slab `j` goes from 437 to 381 units and from 34.07% to 59.62% overlap. Serif `j` goes from 295 to 299 units and from 18.98% to 67.82%. The `ĵ` and `ĳ` overlaps also rise in both designs. Mono `i j l` advances go from 559/560/559 to 561/560/562 units. The six-design proof shows clearer Mono `I` and `l` silhouettes and a steadier rhythm in `lille lilje`, `jigsaw` and `milijon`. Mono `i` gains 17.43 percentage points and `j` gains 10.69. Mono `l` falls from 38.59% to 29.50%, and `ĳ` falls from 34.28% to 24.21% as its advance grows from 562 to 733 units to fit its two stems and terminals.

The [existing benchmark](13.json) reproduces [00](00.json) and [12](12.json) apart from runtime. The five default TTFs, five default SVGs and both specimen sheets match both trials byte for byte. The [Latin benchmark](13-latin.json) retains 350 mappings and 348 distinct drawings per face, up from 76 mappings and 46 distinct drawings in [00](00-latin.json). The original 46 packet records, exported outlines and advances retain their 00 fingerprints. Heavy, Narrow and Ink expanded TTFs match [12](12-latin.json) byte for byte. Across all 39 TTFs, the outline and advance differences are limited to `i j l` and their derivatives in 12 exports. The mean and minimum export overlaps match 12 in each benchmark design.

The uncached build passed all 38 Blood tests with zero lint findings. Strict checks passed all 39 TTFs. Keep 13 for clearer word shapes and better lowercase fidelity in Slab, Serif and Mono.

## Closeout

Trial 13 is the selection for the local 0.5.0 workshop. The run counted 13 changed candidates. Trial 11 was rejected because it changed the original SVG frame, trial 12 corrected the frame and trial 13 improved the I-family. The reruns, reference raster margin fix and packaging are post-selection checks.

The release reproduces trial 13 and the original-mode artifacts from 00. Every expanded development and independent face has 350 mappings and 348 distinct drawings. The [validation report](validation.md) records the five held-out runs against the actual 0.4 package, the cross-browser project checks and the offline release verification. All five held-out sources are now known.
