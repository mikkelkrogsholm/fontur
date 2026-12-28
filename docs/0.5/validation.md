# Fontur 0.5 validation

[Trial 13](trials.md#13--fit-the-i-family-to-the-inferred-spacing) is the selected engine and workshop. The version 0.5.0 package passed an uncached build with 38 Blood tests and zero lint findings. The five default SVGs, five default TrueType fonts and both specimen sheets match [trial 00](00.json) and [trial 13](13.json) byte for byte. The original measurements reproduce both trials apart from elapsed time. The [Latin measurements](13-latin.json), all expanded TTFs and SVGs, coverage sheets, word sheets and 34 workshop settings exports reproduce trial 13 byte for byte. The strict contour, TrueType and Unicode checker passed all 39 expanded release exports.

The offline ZIP contains one file, identical to the standalone `Fontur.html`. Chromium opened the extracted archive and exported all four bundled faces in original mode. Their TrueType bytes match the public samples. The four public library TTFs and the library ZIP also match public revision `0e5314b`. GitHub Pages publishes the 0.5.0 workshop and its offline ZIP alongside the original font library.

## Five independent inputs

The five upright references in [the frozen manifest](../../tests/designs/validation-05.json) were reserved before the design trials and measured after selection. Each run gives the engine a raster of KONTUR and the default controls. The other reference glyphs are used only for scoring. The control is the actual 0.4 standalone from revision `72af0c4`.

| Workshop | Original benchmark | Latin benchmark |
| --- | --- | --- |
| 0.4 control | [Original metrics](validation-04-measure.json) | [Coverage, fingerprints and per-letter scores](validation-04-latin.json) |
| 0.5 selection | [Original metrics](validation-05-measure.json) | [Coverage, fingerprints and per-letter scores](validation-05-latin.json) |

All five original TTFs, all five original SVGs and both specimen sheets match the control byte for byte. Both modes also agree on the 46 original packet records and their exported outlines and advances, as shown by `coreHash` and `exportCoreHash` for each face. During post-selection validation, the original reference raster clipped the left overhang of the Mono capital J for both builds. Revision `95b844d` added left margin to the legacy reference raster. The KONTUR input, scoring method and exported geometry stayed the same. Both builds were rerun with the fix, and all 12 regular artifacts reproduced byte for byte.

In 0.4 each face maps 76 code points through 46 drawings, 29 lowercase aliases and a single space. In 0.5 Full Latin each face maps 350 code points. All five exports have 348 distinct ink drawings, no case aliases and no duplicate ink outlines. Space and nonbreaking space share the one blank glyph at advance 290. All five expanded held-out fonts passed the strict checker. Four references map all 350 characters. The Text reference, Rasa Regular, lacks a mapping for `ſ` (U+017F). Its Fontur export includes `ſ`, and the scoring excludes that character from the Text reference mean.

## Fidelity to the references

The reference scores measure shared ink divided by total ink. The original benchmark compares the supplied KONTUR shapes, the other 20 A–Z letters and the 20 additions for ÆØÅ, figures and signs. The Latin benchmark aligns the reference and the proposal at a 112 px cap height, sharing a baseline and centering the advances. A missing drawing or a case alias contributes zero to genuine lowercase fidelity. That score is 0% in the control. Its visible score also measures the capital aliases as seen in the preview.

| Reference | Supplied KONTUR | Hidden A–Z | Original 20 additions | Visible lowercase 0.4 | Genuine lowercase 0.5 | ASCII lowercase 0.5 | Danish lowercase 0.5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Humanist · Lato Regular | 98.35% | 68.47% | 63.87% | 4.58% | 55.52% | 56.51% | 51.79% |
| Sans · FreeSans | 97.90% | 74.93% | 59.56% | 4.82% | 60.39% | 62.90% | 57.96% |
| Serif · DejaVu Serif | 97.50% | 69.04% | 59.40% | 5.04% | 55.00% | 58.31% | 54.71% |
| Text · Rasa Regular | 97.68% | 70.36% | 49.38% | 6.33% | 48.11% | 54.16% | 52.76% |
| Mono · Noto Sans Mono Regular | 98.11% | 73.14% | 65.08% | 7.53% | 42.36% | 45.95% | 53.96% |

Humanist and Sans have weak `f` proposals at 16.72% and 13.11% overlap. Sans `t` scores 17.20% and its accented forms inherit that shape. Text figures average 40.98%, and Text `m` scores 20.69%. The Mono `v` scores 18.63% and `ĳ` scores 16.90%. Shape and spacing in an inferred mono-like design can differ from a true fixed-cell font.

Full Latin is the specified [350-code-point European Latin subset](../../README.md#full-latin-coverage). It omits letters such as `ư` and `ờ`. Some marks, including cedillas and ogoneks, have a visible gap below the base. Fontur generates one upright display cut with individual advances. Pair kerning and hinting are outside scope. Mixed-word proofs use each face’s actual advances, so the isolated-letter overlap scores measure only one aspect of the design.

## Export agreement and size

The render agreement check compares the generated paths with the downloaded TTF at a 448 px cap height. It measures the fidelity of TrueType export. Hidden-letter fidelity is reported in the previous table. The weakest single export comparison was the standalone macron in Serif at 97.68%. A thin shape can show a larger percentage change from a small rasterization difference. The test verifies soft hyphen separately using its outline at a temporary private-use code point, because browsers hide U+00AD in unbroken text. The exported font uses U+00AD.

| Reference | Points 0.4 → 0.5 | TTF bytes 0.4 → 0.5 | Latin SVG bytes 0.4 → 0.5 | Mean export agreement 0.5 |
| --- | ---: | ---: | ---: | ---: |
| Humanist | 1,059 → 9,487 | 5,384 → 37,536 | 11,778 → 101,840 | 99.82% |
| Sans | 1,046 → 9,453 | 5,352 → 37,428 | 11,643 → 101,114 | 99.80% |
| Serif | 1,260 → 10,968 | 5,876 → 41,060 | 13,275 → 113,021 | 99.75% |
| Text | 1,338 → 11,693 | 6,120 → 42,620 | 13,738 → 118,251 | 99.82% |
| Mono | 1,010 → 9,395 | 5,228 → 37,168 | 11,098 → 99,994 | 99.80% |

## Workshop and projects

The original browser suite covered Chromium, Firefox and WebKit. It exercised the four bundled faces, original library links, controls, uploads and exports. The version 2 portability run completed 24 handoffs across all six browser directions with four fixtures (Display, KONTUR SVG, inverted PNG and Ink). It verified the saved glyph records and exact SVG and TTF bytes for `HIMMEL` and `NORDHAVET`. Version 1 projects open using the receiving browser’s rasterization and can save the resulting sample for later opens.

The version 3 run completed 18 cross-browser handoffs, covering six directions with each of Display, Ink and a KONTUR SVG upload. Fresh browsers reproduced projects, glyph records, SVG and TTF byte for byte, including saved decisions for lowercase glyphs with Full Latin disabled. The checks used 320 px and desktop viewports and recorded zero HTTP requests. The workshop also restored a project where Full Latin was unavailable and rejected nine malformed files with the current project intact.

The first additional-PNG run intermittently timed out while waiting for a Chromium download. A complete repeat with Playwright tracing finished all five independent PNG uploads and verified all 14 exported fonts strictly, with no product workaround. The workshop proof checks also covered NFC input, XML serialization, both blank spaces, soft hyphen and tall accents. Tracing a fresh upload can still yield different contours across browsers. Saved tracing samples reproduce the traced geometry when reopened.

## Reproducing the tests

Install the tools in the [build instructions](../../README.md#build-and-test) and the reference fonts in the [development](../../tests/designs/five.json) and [independent](../../tests/designs/validation-05.json) manifests. Set `FONTUR_FONTS` if they live outside `/usr/share/fonts/truetype`. The benchmarks verify source fingerprints. The Python checks require FontTools and Shapely. Keep reference fonts, logs, font exports and benchmark images local.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
./package-offline.sh
node tests/offline.cjs
node tests/measure.cjs build/05/release --extended
node tests/extended.cjs build/05/release/measure.json docs/0.5/13.json docs/0.3/00.json --complete --reproduce
node tests/latin.cjs build/05/release
node tests/latin-settings.cjs build/05/release/settings
python3 -B tests/check-latin.py build/05/release/latin build/05/release/settings
cmp docs/0.5/13-latin.json build/05/release/latin.json
unzip -p docs/Fontur.zip Fontur.html | cmp Fontur.html -
```

Use the current benchmark scripts for both standalone builds so they apply the same reference raster margin.

```sh
mkdir -p build/05/old
git show 72af0c4:Fontur.html > build/05/old/Fontur.html
(
  cd build/05/old
  node ../../../tests/measure.cjs ../validation-04 ../../../tests/designs/validation-05.json --extended
  node ../../../tests/latin.cjs ../validation-04 ../../../tests/designs/validation-05.json
)
node tests/measure.cjs build/05/validation tests/designs/validation-05.json --extended
node tests/extended.cjs build/05/validation/measure.json build/05/validation-04/measure.json docs/0.5/validation-05-measure.json --reproduce
for name in Humanist Sans Serif Text Mono
do
  cmp "build/05/validation/$name.svg" "build/05/validation-04/$name.svg" || exit 1
  cmp "build/05/validation/$name.ttf" "build/05/validation-04/$name.ttf" || exit 1
done
cmp build/05/validation/compare.png build/05/validation-04/compare.png
cmp build/05/validation/extras.png build/05/validation-04/extras.png
node tests/latin.cjs build/05/validation tests/designs/validation-05.json
cmp docs/0.5/validation-05-latin.json build/05/validation/latin.json
cmp docs/0.5/validation-04-latin.json build/05/validation-04/latin.json
python3 -B tests/check-latin.py build/05/validation/latin
```

```sh
node tests/browser.cjs chromium firefox webkit
node tests/check-app.cjs validation-05
node tests/project.cjs build/05/project all tests/designs/validation-05.json
node tests/portable.cjs
node tests/latin-workshop.cjs build/05/workshop
DEBUG=pw:api node tests/latin-workshop.cjs build/05/validation-ui-repeat tests/designs/validation-05.json
python3 -B tests/check-latin.py build/05/validation-ui-repeat
```
