# Fontur 0.13 measurements

## What the six letters tell us

Fontur gets six original KONTUR outlines from each source. It uses the spacing between stems and the width of the round O to build the shoulders of h, n and u. It fits the bars on f and t, carries the right arm of y into its tail, and uses a looped g when the supplied capitals suggest that construction. These choices are estimates. An artist can override them in the workshop.

### Fixed panel

Each design counts once. Lowercase measures overlap against available reference drawings, including accented forms. The comparison is between Fontur 0.12.0 and 0.13.0. All 120 supplied records stayed identical. All 20 designs improved on this measure. The mean rose from 65.223% to 66.871%. Withheld capital and extra character means remained 76.398% and 70.0565%. The average Latin font gained 36.85 points and 93.6 TTF bytes.

| Design | Before % | After % | Change | Latin points | TTF bytes | SVG bytes | Export match % |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.58 | 78.65 | +1.07 | 10011 | 39552 | 106606 | 99.87 |
| upright/Narrow | 69.85 | 71.43 | +1.58 | 9208 | 37212 | 99645 | 99.82 |
| upright/Slab | 70.77 | 71.46 | +0.69 | 10408 | 39632 | 108996 | 99.84 |
| upright/Serif | 59.63 | 61.94 | +2.31 | 10432 | 39884 | 108906 | 99.79 |
| upright/Mono | 63.36 | 65.76 | +2.40 | 9224 | 37296 | 99705 | 99.84 |
| slanted/Heavy | 76.20 | 77.30 | +1.10 | 9949 | 41508 | 106459 | 99.89 |
| slanted/Narrow | 62.81 | 63.98 | +1.17 | 9440 | 39916 | 101736 | 99.83 |
| slanted/Serif | 56.47 | 58.14 | +1.67 | 10362 | 42460 | 108590 | 99.79 |
| slanted/Display | 59.41 | 61.38 | +1.97 | 10999 | 44100 | 113817 | 99.82 |
| slanted/Mono | 63.88 | 66.00 | +2.12 | 9693 | 40624 | 103853 | 99.83 |
| validation/Ubuntu-M | 65.70 | 66.72 | +1.02 | 9684 | 38652 | 102975 | 99.8 |
| validation/FreeMonoBold | 60.44 | 62.81 | +2.37 | 11393 | 41740 | 117915 | 99.87 |
| validation/LiberationSerif-BoldItalic | 61.87 | 62.18 | +0.31 | 10402 | 42480 | 109290 | 99.83 |
| validation/Lato-Italic | 64.57 | 66.41 | +1.84 | 9975 | 41620 | 106217 | 99.81 |
| validation/FreeSansOblique | 55.94 | 57.68 | +1.74 | 9726 | 40804 | 104683 | 99.83 |
| mixed/NotoSerif-Regular | 62.23 | 64.65 | +2.42 | 11100 | 41336 | 114015 | 99.78 |
| mixed/NotoSansDisplay-Bold | 75.61 | 76.31 | +0.70 | 9311 | 37420 | 100882 | 99.87 |
| mixed/LiberationSans-Regular | 64.48 | 66.63 | +2.15 | 9300 | 37592 | 100426 | 99.79 |
| mixed/UbuntuMono-R | 58.71 | 61.27 | +2.56 | 9667 | 38496 | 102944 | 99.78 |
| mixed/Lato-Bold | 74.95 | 76.72 | +1.77 | 10031 | 39636 | 106565 | 99.86 |

### Additional families

Ten previously unused font families were frozen separately, with two more recorded as reserves. The first ten gave eight matched exports. Seven improved and one declined. Mean lowercase overlap on these eight rose from 50.5375% to 51.7500%. Kinnari BoldItalic lost 0.29 points. Individual letters can regress even if the average improves. In Nimbus Mono PS Regular the t lost 20.13 points.

P052 Italic now exports after a collapsed control point and a two-contour join were handled. The earlier TlwgTypist BoldOblique m had an invalid bracket. It passed the strict contour check after the bracket was fitted to the foot. The comparison retains its earlier score and flags the failure. Rejected designs have no score. Neither reserve replaces an initial case.

| Group | Design | Before % | After % | Points | TTF bytes | SVG bytes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| primary | Cantarell-Light | Rejected | Rejected | — | — | — |
| primary | C059-Roman | 41.78 | 43.63 | 13991 | 50008 | 136840 |
| primary | URWGothic-Demi | 67.2 | 70.4 | 10690 | 41612 | 111558 |
| primary | NimbusMonoPS-Regular | 48.96 | 49.44 | 13124 | 47688 | 130002 |
| primary | Purisa | 27.24 | 28.31 | 11965 | 44324 | 121300 |
| primary | URWBookman-DemiItalic | 54.52 | 54.61 | 13585 | 51592 | 134420 |
| primary | NimbusSansNarrow-Oblique | 58.74 | 60.06 | 10319 | 42440 | 109259 |
| primary | P052-Italic | Rejected | 25.23 | 13828 | 52156 | 134427 |
| primary | TlwgTypist-BoldOblique | 57.34 (invalid) | 59.32 | 11355 | 44632 | 117673 |
| primary | Kinnari-BoldItalic | 48.52 | 48.23 | 11145 | 44512 | 114992 |
| reserve | Padauk-Regular | 64.91 | 66.37 | 9598 | 38356 | 102527 |
| reserve | Norasi-Italic | Rejected | Rejected | — | — | — |

## Reproduce the comparison

Follow the [frozen panel setup](../0.12/trials.md) for run 00. Use a clean checkout of v0.12.0 for run 37, then v0.13.0 for run 48. Keep the same ignored build/012 directory and source files between runs. The holdout script checks the hashes of local fonts before measuring them.

```sh
# v0.12.0
bash tests/trial012.sh 37
# v0.13.0
bash tests/trial012.sh 48
node tests/guided012.cjs 48
bash tests/qa012.sh 48
python3 tests/holdout013.py build/012/37/Fontur.html build/012/48/Fontur.html build/012/48/holdout
```

Runs 38–40 tested arch spacing. Run 39 hurt m and r, so the final rule targets single arches. Run 41 changed y. The first f and t treatment in run 42 lost ground on five designs and was replaced in run 43. Run 44 introduced the looped g. Runs 45–46 dealt with rounded control points and short brackets. Runs 47–48 added SVG reuse and per-drawing diagnostics. The final two runs kept the panel geometry stable.
