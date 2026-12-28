# Fontur 0.3 validation

[Trial 19](19.json) produced 46 distinct outlines in each of the five development designs. The packaged app reproduced the saved measurements except for elapsed time. The 130 existing capital outlines and their advances match the [0.2 baseline](00.json) exactly. That includes all 30 source drawings. The mean traced overlap with the original pixels is 98.20%.

## Five additional inputs

The [five font files](../../tests/designs/validation-03.json) were selected before trial 01 and first run after trial 19. They include other weights and widths of families used in earlier tests. The generator saw the six KONTUR drawings from each file. We compared [0.2](validation-02.json) and [0.3](validation.json) on the same inputs. On each input, 0.3 produced the full new set and kept all 26 original capital paths and advances. The browser also accepted nine drawings labeled KONTURSÆ8 in each of the ten designs. Switching off construction preserved those nine source outlines.

| Input | ÆØÅ | Figures | Signs | All 20 | Export at 112 px | Export at 448 px | Points | TTF bytes | SVG bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Noto Serif Bold | 64.91% | 67.40% | 73.39% | 69.12% | 97.02% | 99.88% | 1,396 | 6,292 | 15,274 |
| Ubuntu Light | 61.15% | 46.90% | 51.99% | 50.82% | 96.08% | 99.80% | 1,065 | 5,404 | 12,845 |
| DejaVu Sans | 65.13% | 67.85% | 69.56% | 68.04% | 96.04% | 99.86% | 1,057 | 5,376 | 12,764 |
| Liberation Mono Bold | 74.56% | 72.39% | 66.37% | 70.61% | 97.05% | 99.90% | 993 | 5,172 | 12,077 |
| Yrsa Bold | 63.42% | 54.04% | 67.19% | 60.05% | 96.33% | 99.90% | 1,323 | 6,068 | 14,811 |
| **Mean** | **65.83%** | **61.72%** | **65.70%** | **63.73%** | **96.50%** | **99.87%** | **1,167** | **5,662** | **13,554** |

**Shape overlap** compares each proposal with the actual character in the reference font. The combined score weights all 20 characters equally. The score for the six input letters averages 98.29% on these five fonts. The score for the hidden 20 English capitals is 71.94%, unchanged from 0.2.

The weakest new character is the Ubuntu Light 1 at 9.94%. The reference has no base. The generated 1 has a broad foot, shifting the thin vertical stroke relative to the reference when the two outlines are centered. Yrsa uses shorter and more varied figures than Fontur's lining figures. The shape and slope of @ are particularly hard to infer. Inspect the result in context. A supplied digit or letter takes precedence.

**Export overlap** compares a browser-rendered TTF character with its SVG outline. Pixel placement matters most for small marks. In the Narrow development face, for example, the 112 px comparison averages 94.64% and the 448 px comparison averages 99.86%. Both sets of numbers are retained. The final 448 px check requires at least 99% on average and 98% for every individual shape in a font. See the [trial log](trials.md) for the diagnostic experiment and the scoring rules.

## App and file tests

The app ran directly from disk. The browser test saved real files with **Save SVG** and **Export TTF**, verified the font tables and checksums, loaded each downloaded font and rendered the strings again. The table gives overlap for each pair of complete strings at 300 px per em. The first number covers A–Z and the second covers the 20 additions. The fonts use the three [original drawings](../../examples/).

| Browser engine | Display | Slab | Relay |
| --- | ---: | ---: | ---: |
| Chromium 151 | 99.95% / 99.90% | 99.89% / 99.87% | 99.71% / 99.78% |
| Firefox 153 | 98.97% / 98.47% | 99.51% / 98.71% | 99.81% / 98.11% |
| WebKit 26.5 | 99.91% / 99.79% | 99.87% / 99.74% | 99.82% / 99.70% |

The tests also checked the icon, example phrases, character switches, lowercase mapping, decomposed Å input, slider changes, two custom drawings and page widths from 320 to 1,440 px. The editor made no network requests. Chromium opened the extracted ZIP with networking disabled. Each downloaded font matched its published sample byte for byte. FreeType rendered every character of the three samples at 24, 96 and 256 px.

All 21 native Blood tests ran with the verdict cache disabled. Blood check and lint passed. The WebAssembly module has no imports. FontTools independently checked mappings, winding, counters, bounds and a save/load round trip. A second check sampled each quadratic in the added shapes at 24 intervals and used Shapely to look for self-intersections, touching contours and disconnected counters. This passed on all ten inputs, three samples and 81 versions of the samples at different width, arm and crossbar settings. Sampling may miss very small defects between samples.

## Reproducing the tests

Use the [build instructions](../../README.md#build-and-test). The five-design runs require the exact local fonts listed in the [development](../../tests/designs/five.json) and [validation](../../tests/designs/validation-03.json) manifests. Set FONTUR_FONTS to their common directory if it differs from /usr/share/fonts/truetype. The benchmark checks the file fingerprints. Keep source fonts and comparisons local. The independent Python checks use fonttools and shapely.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
node tests/browser.cjs
./package-offline.sh
node tests/offline.cjs
node tests/measure.cjs build/03/final --extended
node tests/extended.cjs build/03/final/measure.json docs/0.3/19.json docs/0.3/00.json --complete --reproduce
node tests/measure.cjs build/03/validation tests/designs/validation-03.json --extended
node tests/extended.cjs build/03/validation/measure.json docs/0.3/validation.json docs/0.3/validation-02.json --complete --reproduce
node tests/check-app.cjs five
node tests/check-app.cjs validation-03
for dir in build/03/final build/03/validation docs
do
  python3 tests/check-fonts.py "$dir" --complete
  python3 tests/check-outlines.py "$dir" --complete
done
node tests/settings.cjs
python3 tests/check-outlines.py build/03/settings --complete
node tests/report-03.cjs
```

To reconstruct the baseline, extract the 0.2 standalone HTML from Git history and run the current benchmark against it. Only that HTML file is needed in the temporary directory.

```sh
mkdir -p build/03/old
git show 8b1c733:Fontur.html > build/03/old/Fontur.html
(
  cd build/03/old
  node ../../../tests/measure.cjs ../baseline --extended
  node ../../../tests/measure.cjs ../validation-02 ../../../tests/designs/validation-03.json --extended
)
```

Review compare.png and extras.png in each output directory. The saved JSON includes elapsed time for context. Reproduction checks ignore time. Different browser rasterizers can affect the measurements.
