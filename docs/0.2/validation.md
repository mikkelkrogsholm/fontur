# Fontur 0.2 validation

The selected engine is [trial 20](20.json). All five [development designs](../../tests/designs/five.json) produced 26 distinct paths. A fresh run reproduced every saved metric other than elapsed time. The 30 input letters returned the same fingerprints as [0.1.0](00.json). Source overlap averages 98.20% because the trace fits curves to a raster drawing.

## Five additional designs

The [second set](../../tests/designs/holdout.json) was kept out of the five-design development run. We first tested the set after trial 19 and checked it again after the correction to the bundled Slab example in trial 20. Some are different weights or widths of families used in development. All five produced 26 distinct capitals with unchanged source fingerprints. The individual records are available for [0.1.0](holdout-01.json) and [0.2.0](holdout.json).

| Input | Hidden 0.1 | Hidden 0.2 | Export 0.2 | Points | TTF bytes | SVG bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lato Light | 12.31% | 48.77% | 91.37% | 507 | 3,280 | 5,920 |
| Noto Serif Regular | 17.74% | 68.17% | 96.48% | 795 | 4,040 | 8,114 |
| Liberation Sans Regular | 18.68% | 71.11% | 95.94% | 490 | 3,228 | 5,876 |
| DejaVu Sans Mono Bold | 21.04% | 75.09% | 97.17% | 501 | 3,212 | 5,964 |
| DejaVu Serif Condensed | 18.24% | 68.94% | 95.14% | 677 | 3,652 | 7,268 |
| **Mean** | **17.60%** | **66.42%** | **95.22%** | **594** | **3,482** | **6,628** |

**Hidden** measures normalized ink overlap against the twenty unseen letters. Missing letters count as zero. Across the original five suggestions alone, the average rose from 70.41% to 78.86%. DejaVu Sans Mono Bold slipped from 84.18% to 82.92% on that smaller set. **Export** compares the font render to the SVG paths for the same drawings. See the [method](trials.md).

Lato Light is the weakest result. Its J has a much wider sweep than the reference and scores 5.81%. Even a small shift separates two thin strokes. Q and S are also difficult to predict. The sampled S and Q in the reference drawings vary in their terminals, proportions and tail shapes. Review the alphabet visually, then add your preferred shapes to the input row. Use a fresh second set for a future independent evaluation.

## Five fresh files after trial 20

We reserved [five more typefaces](../../tests/designs/final.json) after discovering the closed E on the original Slab example. They were first measured after trial 20. The [0.1.0 records](extra-01.json) and [0.2.0 records](extra.json) show identical input fingerprints. Every output has 26 distinct capitals. The mean score for the five suggestions available in both versions rose from 71.07% to 80.26%.

| Input | Hidden 0.1 | Hidden 0.2 | Export 0.2 | Points | TTF bytes | SVG bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| FreeSerif | 15.13% | 66.73% | 96.38% | 820 | 4,172 | 8,345 |
| Ubuntu Regular | 16.57% | 60.23% | 95.53% | 511 | 3,276 | 6,037 |
| Noto Mono Regular | 17.70% | 71.22% | 95.89% | 498 | 3,224 | 5,946 |
| FreeSans Bold | 21.34% | 82.16% | 97.59% | 499 | 3,228 | 5,983 |
| Yrsa Medium | 18.09% | 73.48% | 95.33% | 753 | 3,924 | 7,839 |
| **Mean** | **17.77%** | **70.76%** | **96.14%** | **616** | **3,565** | **6,830** |

The upright sides of the proposed M differ from the angled sides in Ubuntu. A fixed-width source such as Noto Mono still produces varying advances. The six drawings give little information about some of these design choices.

## App and file tests

The app opened directly from disk in Chromium 151, Firefox 153 and WebKit 26.5. The browser test downloaded real files using **Save SVG** and **Export TTF**, verified the TrueType directory and table checksums and reloaded the fonts. No network request was made by the app. Each cell below shows the overlap between an entire A–Z SVG and its downloaded TrueType equivalent. The sources are the three [original drawings](../../examples/).

| Browser engine | Display | Slab | Relay |
| --- | ---: | ---: | ---: |
| Chromium | 99.95% | 99.89% | 99.71% |
| Firefox | 98.97% | 99.51% | 99.81% |
| WebKit | 99.91% | 99.87% | 99.82% |

The full-alphabet test requests geometric precision for text drawing. Default Chromium rounding accumulated nearly three pixels across the initial 26-letter Relay line. The benchmark above still uses the original per-letter rendering settings. The short wordmark test also retains its original settings.

- All 14 Blood tests passed with the verdict cache disabled. Blood check and lint found no issues.
- Chromium checked the contour count of all constructed letters in 27 combinations of width, crossbar height and arm length per example. This catches the closed E and F apertures that the five-design benchmark missed.
- The three browser engines exercised preview switching, outlines, manual mode, the original F icon, HT, a raster ÆØÅ sample and layouts from 320 to 1,440 CSS pixels.
- In Chromium the ten extra PNG uploads each produced A–Z, showed a pangram, kept the source outlines at three control positions, and accepted a hand-supplied S in place of the constructed one.
- FontTools independently checked all fifteen test fonts and the three bundled examples for mappings, contour direction, expected counters, bounds and round trips. It also decoded the same coordinates, contour ends, flags and metrics in the five before and after pairs for trial 19.
- The ZIP contains one standalone HTML file. The extracted file matched the tested app byte for byte. With networking disabled, it exported JAZZ CLUB to SVG and reproduced each of the three distributed TTFs exactly.

## Reproducing the tests

This run used Blood 0.0.25, Node.js 24.18.0, Playwright Core 1.62.0 and FontTools 4.61.0. Follow the [build instructions](../../README.md#build-and-test) first. Use a local Python environment with FontTools installed for the independent reader. The benchmark expects the exact font files listed in the three manifests under /usr/share/fonts/truetype. Set FONTUR_FONTS to another root if needed. The manifests include SHA-256 digests. Rasterization can vary by operating system and browser build.

```sh
BLOOD_NO_VERDICT_CACHE=1 npm test
node tests/measure.cjs build/final
node tests/delta.cjs build/final/measure.json docs/0.2/20.json
node tests/verify.cjs build/final/measure.json docs/0.2/20.json
python3 tests/check-fonts.py build/final
node tests/measure.cjs build/holdout tests/designs/holdout.json
node tests/verify.cjs build/holdout/measure.json docs/0.2/holdout.json docs/0.2/holdout-01.json
python3 tests/check-fonts.py build/holdout
node tests/measure.cjs build/extra tests/designs/final.json
node tests/verify.cjs build/extra/measure.json docs/0.2/extra.json docs/0.2/extra-01.json
python3 tests/check-fonts.py build/extra
python3 tests/check-fonts.py docs
node tests/check-app.cjs
node tests/check-app.cjs final
node tests/report.cjs
./package-offline.sh
node tests/offline.cjs
```

To run the same harness against the original app, use a checkout with the 0.1.0 commit available.

```sh
mkdir -p build/legacy
git show 86f11f2:Fontur.html > build/legacy/Fontur.html
(
    cd build/legacy
    node ../../tests/measure.cjs ../baseline ../../tests/designs/five.json
    node ../../tests/measure.cjs ../holdout-01 ../../tests/designs/holdout.json
    node ../../tests/measure.cjs ../extra-01 ../../tests/designs/final.json
)
```

Each output directory contains a comparison sheet, a record of the scores and local SVG and TrueType files. Test font binaries stay outside the repository. Only the original Fontur examples ship with the project.
