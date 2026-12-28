# Fontur 0.6.0 trials and verification

Fontur 0.6.0 adds opt-in contextual alternates. Stage 06 was selected and verified on the fixed bench and both independent sets. The workshop previews the chosen forms and their advances, exports them as SVG paths or OpenType `calt` substitutions, and saves approved forms in `.fontur` v4 projects. Alternates support A–Z, Æ, Ø and Å and their independent lowercase forms in Full Latin. Each letter can have five extra forms. The compact repertoire shares capitals with lowercase keys. See the [workshop guide](workshop.md) and [engine rules](engine.md).

## Protocol and decisions

The five [fixed designs](../../tests/designs/five.json) supplied the same six KONTUR shapes and settings to each build. Face names and remaining reference glyphs were available to the scoring harness only. Each changed candidate was measured on all five. Trial 00 used the published 0.5/13 baseline. Each selected stage was compared with 00 and its preceding accepted stage. The first held-out set was frozen before 01, and the final set was frozen before validating the amended engine.

| Stage | Commit | Result |
| --- | --- | --- |
| 00 | `3dcc28f` | 0.5/13 reference for compact and Full Latin output |
| 01 | `d76ac52` | Added matching Blood and OpenType selection for repeated letters and vowel context |
| 02 | `24dd284` | Added workshop authoring, toggle, saved drawings, per-form advances, and v4 project persistence |
| 03 | `68d275d` | Added rotation across neighboring words. HarfBuzz rejected the initial build's GSUB for a sparse Full Latin font. Compact coverage fixed ordinary sparse inputs, then interleaved records exposed a second coverage limit. Sharing coverage by lookback distance resolved that case. [Word rotation trials](word-trial.md) |
| 04 | `2ea405f` | Added offline import, fitting, and approval of one isolated drawing as an alternate, including for protected and locked letters |
| 05 | `da4fbf4` | Fixed the inherited self-crossing in the initial holdout Slab `m` and its two proportional alternates. The first candidate also fixed the crossing and moved a fixed Serif point by one unit. The selected revision preserved the fixed Serif output. [Lowercase shoulder trials](arch.md) |
| 06 | `4820cd9` | Preserved keyboard focus on **Save SVG** when a valid proof repaints. Chromium, Firefox and WebKit retained focus through a viewport resize and saved the SVG with Enter. |

## Fixed benchmark

Every selected stage reproduced the 0.5/13 report apart from elapsed time. All 33 base SVGs, TTFs and specimen PNGs matched 0.5/13 and the preceding accepted stage byte for byte. The Full Latin reports matched exactly. Reference overlap is shared ink relative to total ink. Export overlap compares the downloaded TTF and SVG.

| Design | Compact reference overlap, traced / constructed (%) | Compact export overlap (%) | Compact points | Compact TTF / SVG bytes | Full Latin lowercase / export overlap (%) | Full Latin points | Full Latin TTF / SVG bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Heavy | 99.01 / 77.19 | 99.91 | 1,037 | 5,296 / 12,675 | 70.41 / 99.88 | 9,385 | 37,160 / 101,898 |
| Narrow | 97.77 / 69.38 | 99.86 | 1,057 | 5,360 / 12,692 | 60.18 / 99.81 | 9,527 | 37,572 / 101,659 |
| Slab | 98.42 / 76.95 | 99.88 | 1,235 | 5,796 / 14,038 | 64.46 / 99.85 | 10,801 | 40,520 / 112,145 |
| Serif | 97.79 / 68.25 | 99.81 | 1,277 | 5,988 / 14,377 | 46.64 / 99.77 | 11,016 | 41,548 / 113,425 |
| Mono | 97.99 / 73.76 | 99.87 | 1,009 | 5,224 / 12,154 | 49.29 / 99.82 | 9,528 | 37,592 / 101,629 |

With substitutions enabled, the test adds Narrow and Wide drawings for each of the 58 eligible Full Latin letters. These 116 forms are included in each point total. Enabled fonts were byte-identical across 01–02 and across 03–06. Stage 03 adds 3,744 bytes per measured font for word rotation.

| Design | Enabled points, 01–06 | Enabled TTF bytes, 01–02 | Enabled TTF bytes, 03–06 |
| --- | ---: | ---: | ---: |
| Heavy | 12,125 | 56,784 | 60,528 |
| Narrow | 12,307 | 57,332 | 61,076 |
| Slab | 14,141 | 61,584 | 65,328 |
| Serif | 14,440 | 63,000 | 66,744 |
| Mono | 12,318 | 57,372 | 61,116 |

The lead reviewed all five enabled and disabled specimens, checked contours of 580 alternate drawings, and checked 28 additional sparse and mixed subsets. HarfBuzz agreed with Blood’s selected glyphs and advances with `calt` enabled and returned the base forms and advances with `calt=0`. Tests include compact aliases, mixed Latin text, sparse and interleaved records, and a synthetic face with all 290 allowed forms.

## Independent and offline checks

The [first holdout](../../tests/designs/validation-06.json) and [final holdout](../../tests/designs/final-06.json) passed strict 350-code-point checks for all ten fonts. All 1,160 alternate drawings passed contour checks, and 132 shaping cases passed per face. The first holdout's Slab differs from 0.5 in the base `m` outline only and retains its advances. All 33 final-set base exports and specimen controls matched 0.5 byte for byte. Lowercase reference overlap remains 22.88% for Thin and 18.90% for Mono in the final set, the same as 0.5.

The integrated build passed 39 Blood tests with zero lint findings. Strict Latin checks passed on the five fixed fonts and 34 settings exports. The standalone Full Latin runs passed 14 strict font checks each on the fixed set and both holdouts. Chromium, Firefox and WebKit exercised the contextual preview, SVG and TTF export, saved and disabled alternates, imported artwork and byte-exact project reopening. The import test covers locked and protected letters, disconnected parts, a lowercase descender, and stale or invalid files.

The portable project suite passed all 24 directed browser transfers with zero HTTP requests. The offline archive contains the standalone HTML and reproduced the four shipped fonts. The four library TTFs and their ZIP match `3dcc28f` byte for byte.

## Reproduce the automated checks

Run from the repository root with the local reference fonts, Playwright browsers, fontTools, Shapely and HarfBuzz available. Keep reference fonts and generated specimens local.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
node tests/measure.cjs build/06/06 --extended
node tests/latin.cjs build/06/06
node tests/context.cjs build/06/06/context build/06/06
node tests/latin-settings.cjs build/06/06/settings
python3 -B tests/check-latin.py build/06/06/latin build/06/06/settings
node tests/browser.cjs
node tests/latin-workshop.cjs build/06/06/latin-workshop
node tests/context-workshop.cjs build/06/06/workshop
node tests/import-alternate.cjs build/06/06/import
for set in validation-06 final-06; do
  out="build/06/$set"
  node tests/measure.cjs "$out" --extended "tests/designs/$set.json"
  node tests/latin.cjs "$out" "tests/designs/$set.json"
  python3 -B tests/check-latin.py "$out/latin"
  node tests/context.cjs "$out/context" "$out"
done
./package-offline.sh
node tests/offline.cjs
```
