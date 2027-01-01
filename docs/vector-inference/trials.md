# Inferring capitals from six vector letters

The goal was to beat the existing raster engine on the mean overlap of the 20 unseen capitals, both upright and slanted. The same six letters, KONTUR, are the only source drawings for either route. The ten frozen design files, their hashes, the default options and the scoring function are unchanged. The source of a vector trial is a single SVG row made from the six original TrueType outlines. The image route receives the normal 360 px rendered samples. No reference names or withheld outlines reach the generator.

The benchmark compares the alpha intersection over union of generated and reference glyphs at a nominal cap height of 112 pixels. Each design contributes equally. The score for the six supplied glyphs is excluded. It is a measure of resemblance to the original font, not a reader preference study.

## Trials

Run IDs continue the SVG sheet series. The initial build is fb91c82, previously measured as 04. Each run used Blood 0.0.30 and Struktur 0.9.0. The regular compact size and point columns are means for all ten designs.

| Engine | Unseen capitals % | Upright % | Slanted % | Wins against raster | Lowercase % | Other 20 % | Points | TTF bytes | SVG bytes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Raster control | 71.381 | 73.106 | 69.656 | — | 56.687 | 65.528 | 1150.3 | 5750.8 | 13416.6 |
| 04 initial vector | 62.094 | 63.444 | 60.744 | 0/10 | 54.571 | 64.685 | 1081.8 | 5494.0 | 12922.8 |
| 05 straight strokes | 70.993 | 73.098 | 68.888 | 2/10 | 56.517 | 65.098 | 1100.4 | 5535.2 | 13042.2 |
| 06 selected | 73.183 | 75.096 | 71.270 | 10/10 | 56.517 | 65.098 | 1100.4 | 5535.2 | 13036.0 |

**05** uses the spacing of N for H, measures stem feet and T terminals and removes the optical overshoot of O from the width estimate. The mean for F, E, L, I and H rose from 50.87% to 81.64%. This became the working base while the slanted group was still below target.

**06** measures the upper counter of R and scans across its center to exclude the diagonal leg. Its width and proportions guide B and P. The thickness at the top and bottom of O informs C, G and Q. Q leaves room for a tail while keeping the bowl proportions. These changes improved P from about 63% to 84% and Q from 53% to 65% without adding points. No reference-specific branches or bitmap operations were added.

## Paired results

The last five columns describe the selected vector build. Latin includes 350 code points. Size columns are bytes.

| Design | Raster % | 04 % | 05 % | 06 % | Gain pp | Points | TTF | SVG | Latin points | Latin TTF |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Upright Heavy | 77.19 | 71.96 | 77.02 | 78.5 | 1.31 | 1100 | 5416 | 13143 | 9926 | 39284 |
| Upright Narrow | 69.38 | 58.99 | 69.9 | 72.85 | 3.47 | 992 | 5108 | 12181 | 9208 | 37188 |
| Upright Slab | 76.95 | 65.65 | 76.91 | 77.36 | 0.41 | 1160 | 5500 | 13502 | 10376 | 39528 |
| Upright Serif | 68.25 | 54.51 | 68.05 | 71.01 | 2.76 | 1155 | 5528 | 13483 | 10329 | 39608 |
| Upright Mono | 73.76 | 66.11 | 73.61 | 75.76 | 2.0 | 953 | 5000 | 11646 | 9224 | 37216 |
| Slanted Heavy | 77.76 | 72.09 | 77.45 | 79.22 | 1.46 | 1112 | 5720 | 13332 | 9870 | 41268 |
| Slanted Narrow | 67.97 | 56.12 | 67.26 | 71.12 | 3.15 | 1016 | 5460 | 12466 | 9446 | 39928 |
| Slanted Serif | 62.82 | 50.43 | 60.22 | 63.78 | 0.96 | 1166 | 5884 | 13582 | 10466 | 42704 |
| Slanted Display | 67.55 | 54.57 | 66.83 | 67.72 | 0.17 | 1346 | 6328 | 14865 | 10914 | 43880 |
| Slanted Mono | 72.18 | 70.51 | 72.68 | 74.51 | 2.33 | 1004 | 5408 | 12160 | 9699 | 40572 |

## Additional validation

Five further font files were reserved before development. Their scores were excluded from candidate selection. Both builds used the same reference files.

| Font | Raster % | Initial vector % | Selected vector % |
|---|---:|---:|---:|
| Ubuntu-M | 60.23 | 52.54 | 63.2 |
| FreeMonoBold | 65.58 | 60.09 | 65.74 |
| LiberationSerif-BoldItalic | 69.6 | 60.68 | 70.44 |
| Lato-Italic | 68.81 | 59.5 | 71.75 |
| FreeSansOblique | 75.88 | 65.54 | 74.51 |
| Mean | 68.02 | 59.67 | 69.128 |

The vector route won four additional comparisons. FreeSansOblique was 1.37 points behind the image route. On the main suite lowercase remained 0.17 points behind, and ÆØÅ, digits and punctuation together were 0.43 points behind. The result is specific to the unseen capitals. The smallest main-suite win was 0.17 points. The standalone ZIP grew from 391,818 to 394,397 bytes.

## Checks and reproduction

Both candidates passed strict checks on 30 Latin exports and five weights from each of the ten seed designs. Forty more fonts per candidate covered combinations of minimum and maximum arm length, width and crossbar height. The selected engine also passed all five weights on ten complete alphabet inputs and ten reimported SVGs. It passed 54 Blood tests, the offline ZIP check, and workshop and outline tests in Chromium, Firefox and WebKit. The ZIP test now allocates its comparison buffer from the actual HTML size because the build exceeded Node's default 1 MiB output limit. The byte comparison is unchanged.

The selected compact outline-to-TTF overlap averaged 99.87% at 448 pixels. Full Latin overlap averaged 99.83%. Raster exports and specimen sheets stayed byte-identical. All six supplied SVG paths stayed identical in each design. The source of a visible gain is a generated character.

Use the dependencies of the [sheet tests](../svg-sheets/trials.md). Place these updated test scripts in the fb91c82 reference checkout. Run the following in a fresh build directory.

```sh
TRIAL_ROOT=build/sheets bash tests/struktur.sh 00
bash tests/inference.sh 04
```

For the reference run use the initial vector output itself as the comparison base. Copy build/sheets/04 to build/inference/00 and carry that frozen directory and build/sheets/00 to the candidate checkout. Then run the following with a fresh trial ID.

```sh
bash tests/inference.sh 06
python3 tests/check-inference.py build/inference/00 build/sheets/06 --require-win
node tests/inference-settings.cjs build/sheets/06
python3 tests/check-latin.py build/sheets/06/settings/{upright,slanted}
bash tests/vector-validation.sh build/sheets/06
node tests/sheet-browser.cjs build/sheets/06
node tests/offline.cjs
node tests/browser.cjs
node tests/outline.cjs
node tests/primary-outline.cjs
```
