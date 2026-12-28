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
export NODE_PATH=/home/admin/Projects/blood-lang/projekter/fontur/node_modules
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
