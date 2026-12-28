# Fontur 0.4 validation

[Trial 04](trials.md#04--portable-tracing-projects) is the selected workshop. The [0.4.0 package measurements](release.json) reproduce [trial 04](04.json) and the [0.3 control](00.json) apart from elapsed time. All five default SVGs and TTFs and both specimen sheets match both trials byte for byte. The uncached build passed 24 Blood tests and lint. Chromium opened the extracted ZIP offline and exported all four bundled faces with TTFs identical to the shipped samples. The four library TTFs and their ZIP kept their original bytes.

## Five independent inputs

The five [local reference fonts](../../tests/designs/validation-04.json) were frozen before the trials. The generator received only a rasterized KONTUR drawing from each font and ordinary controls. Both the [0.3 control](validation-03.json) and [trial 04](validation.json) produced 46 distinct paths per input. Every measured field apart from elapsed time, all ten exports and both sheets matched between builds and in a fresh run of the HTML extracted from the package. The reference fonts and specimen sheets stay local.

| Reference | Supplied outlines | Other A–Z | ÆØÅ | Figures | Signs | All 20 additions | SVG vs TTF at 448 px |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Lato Medium | 98.15% | 70.08% | 72.20% | 65.39% | 63.22% | 65.65% | 99.86% |
| DejaVu Sans Mono | 97.92% | 71.60% | 65.07% | 61.05% | 62.23% | 62.06% | 99.87% |
| Noto Serif Display Bold | 97.64% | 68.18% | 62.66% | 56.25% | 63.22% | 59.65% | 99.86% |
| Liberation Sans Bold | 98.79% | 80.46% | 72.04% | 74.54% | 69.21% | 72.30% | 99.90% |
| Yrsa Light | 97.04% | 61.32% | 56.86% | 33.70% | 49.80% | 42.81% | 99.82% |
| **Mean** | **97.91%** | **70.33%** | **65.77%** | **58.19%** | **61.54%** | **60.49%** | **99.86%** |

The first six percentage columns measure shared ink against the reference shapes. The final column compares the rendered TTF with its SVG. The lowest individual SVG-to-TTF agreement at 448 px was 99.59%. On the development set, the Narrow face scored 94.64% at 112 px and 99.86% at 448 px. Visual review found limited stroke contrast on V, W, X and Y in the Noto Serif Display proposal. The Yrsa Light reference uses shorter digits than Fontur's figures, with 33.70% overlap. Supplied drawings take precedence when a proposed shape needs replacing.

FontTools and the contour check passed on all five independent exports. The Chromium input check passed on the five development designs and five independent inputs, including a pangram, three control positions and supplied S, Æ and 8. The nine UI exports passed the strict contour check, including the nested dot in Ink and Ink Workshop. Two further exports from the extracted delivery also passed it. They used a KONTUR SVG in **HIMMEL** and Ink in **NORDHAVET**, each with T locked and a symmetric crossed Pen H. After discarding Narrow and saving, a fresh reopen reproduced the projects and both types of export exactly.

## Local project checks

The same-browser project tests covered the five independent inputs in Chromium and a subset in Firefox and WebKit. They compared exact glyph records and saved SVGs and TTFs for **HIMMEL** and **NORDHAVET**. The project tests ran Chromium and Firefox offline. In WebKit, Playwright's offline setting blocks local file operations, so the harness blocked HTTP and HTTPS instead. All three engines recorded zero attempted web requests in the project and portability tests.

The portability test made 24 fresh reopens across all six directed Chromium, Firefox and WebKit pairings. Its four fixtures were Display, a KONTUR SVG upload, an inverted KONTUR PNG and Ink. It compared the restored project and glyph records, including locks and review decisions, and the exact SVG and TTF bytes for both words. Display carried all six supplied locks. The portable sample also survived switching away from a traced source and back. Six invalid samples were rejected with the current project intact.

Version 2 saves the working tracing sample for repeatable exports across browsers. A new trace of the same original can still differ by browser. Version 1 projects open using the receiving browser's rasterization and upgrade on save. The 24 MiB limit includes both the original upload and the sample. Projects are saved manually. Pen covers generated A, H and V. Wide may change advances and break tabular spacing. Lowercase uses the capital outlines.

## Reproducing the tests

Use the [build instructions](../../README.md#build-and-test) and the local fonts listed in the [development](../../tests/designs/five.json) and [independent](../../tests/designs/validation-04.json) manifests. Set `FONTUR_FONTS` if they live outside `/usr/share/fonts/truetype`. The benchmark checks the source fingerprints. The Python checks use FontTools and Shapely.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
./package-offline.sh
node tests/offline.cjs
node tests/measure.cjs build/04/release --extended
node tests/extended.cjs build/04/release/measure.json docs/0.4/04.json docs/0.3/00.json --complete --reproduce

mkdir -p build/04/old
git show 0e5314b:Fontur.html > build/04/old/Fontur.html
(
  cd build/04/old
  node ../../../tests/measure.cjs ../validation-03 ../../../tests/designs/validation-04.json --extended
)
node tests/measure.cjs build/04/validation tests/designs/validation-04.json --extended
node tests/extended.cjs build/04/validation/measure.json build/04/validation-03/measure.json build/04/validation-03/measure.json --reproduce
node tests/extended.cjs build/04/validation/measure.json docs/0.4/validation.json docs/0.4/validation-03.json --reproduce
for file in Medium.svg Medium.ttf Fixed.svg Fixed.ttf Display.svg Display.ttf Bold.svg Bold.ttf Light.svg Light.ttf compare.png extras.png; do
  cmp "build/04/validation/$file" "build/04/validation-03/$file" || exit 1
done
python3 -B tests/check-fonts.py build/04/validation --complete
python3 -B tests/check-outlines.py build/04/validation --complete
node tests/check-app.cjs five
node tests/check-app.cjs validation-04
node tests/project.cjs build/04/validation all tests/designs/validation-04.json
node tests/portable.cjs
```
