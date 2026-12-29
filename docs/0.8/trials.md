# Fontur 0.8 development workshop

The input is a row of separated uppercase letters. KONTUR is a useful starting point. With a clear rightward lean, Fontur measures several left stem edges at nine heights, shifts grayscale rows into a neutral frame, and measures widths, stroke proportions, counters and terminals there. The existing Blood recipes then draw new letters. The engine restores the lean, adjusts advances and retains the original records. Latin expansion checks stem agreement again from vector outlines. Measurements do not require a font name or access to unseen letters.

This is slant-aware construction. It does not learn independent cursive designs, optical kerning, leftward slopes or a variable italic axis. The useful shear range is about 0.06–0.40, with two agreeing stems required. Inconclusive samples can still fall back to upright construction. A complete repertoire does not imply a close stylistic match. The new Light validation source scored only 33.49 on lowercase. Spacing and distinctive lowercase shapes are the most valuable next areas to study.

## Trials

Frozen before editing, the two manifests are five.json and validation-07.json under tests/designs. Only KONTUR is shown to the generator in the comparison. The ten original source fingerprints matched throughout. All 33 upright TTF, SVG and specimen files remained byte-identical across trials.

| Trial | Commit | Result |
| --- | --- | --- |
| 00 | 259a81a | Baseline. Slanted Narrow and Mono retained just six source letters. Full Latin was unavailable for those two. The harness explicitly records missing results and continues with subsequent designs. |
| 01 | eee597f | First complete ten-design pass. Rejected after nine contour findings and excess points. The reviewer also flagged dependence on whether the user supplied A and H. |
| 02 | c43d999 | Interpolated fractional row shifts and separated reversing tangent handles by one unit. Restored a supplied A after ring construction. All ten strict checks passed. Provisional comparison point only. Independent inspection found upright h and l in slanted Display. |
| 03 | bfc4777 | Selected. Consensus from multiple vector stems replaced the two-edge H trigger. Corrected Display and preserved all five upright exports. The first preflight included a duplicate function in worker output. Removed it before the candidate could build. |

The supervised Software Factory run used three Sol developer calls and two Astra reviews through Docker Agent. The lead integrated and evaluated the patches. The calls used 31,528 input and 7,101 output tokens with no interrupted calls. After the accepted review we stopped because the two missing alphabets were restored, all comparable slanted hidden and lowercase scores improved, and all ten passed slope and contour checks. The ZIP grew from 252,307 to 262,877 bytes. A new task on spacing would need a separate word-level metric.

## Validation

- Blood check, 41 tests, lint, standalone WASM and packaged offline export.
- Strict fontTools and Shapely checks on the ten frozen Latin fonts, 34 settings exports and 12 synthetic browser fonts. Complete fonts contain 350 mappings and 348 distinct drawings.
- Chromium, Firefox and WebKit with four synthetic slopes, each with KONTUR alone and with A, H or both added. All 48 tests preserve the source packet prefix and follow the specified slope within 0.035 on E, H, h and l.
- Five additional files in validation-08.json were frozen separately and first tested after selecting the geometry in trial 03. All five exported 350 mappings and passed contour and independent rendered-slope checks. These sources are now known.
- Reference files and sheets remain local. No personal samples or publication.

## Reproduce

Run from the Fontur checkout with Blood, Playwright, Python dependencies and fingerprinted source fonts installed.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
for id in five validation-07 validation-08
do
  node tests/measure.cjs "build/repeat/$id" --extended "tests/designs/$id.json"
  node tests/latin.cjs "build/repeat/$id" "tests/designs/$id.json"
  python3 tests/check-slant.py "build/repeat/$id/latin"
  python3 tests/check-latin.py "build/repeat/$id/latin"
done
node tests/slant.cjs build/synthetic
node tests/latin-settings.cjs build/settings
python3 tests/check-latin.py build/settings build/synthetic
./package-offline.sh
node tests/offline.cjs
node tests/latin-workshop.cjs build/workshop tests/designs/validation-07.json
node tests/browser.cjs chromium firefox webkit
```

## All measurements

Hidden measures resemblance to the 20 unseen capitals. Lower measures lowercase resemblance. Overlap compares the generated TTF with its SVG. Dashes indicate no Full Latin export. Byte counts are uncompressed. Missing letters contribute zero to the hidden score.

### Trial 00

| Design | Core | Hidden | Traced | Points | TTF | SVG | Latin | Lower | Overlap | Latin points | Latin TTF | Latin SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 46 | 77.19 | 99.01 | 1037 | 5296 | 12675 | 350 | 70.41 | 99.88 | 9385 | 37160 | 101898 |
| upright/Narrow | 46 | 69.38 | 97.77 | 1057 | 5360 | 12692 | 350 | 60.18 | 99.81 | 9527 | 37572 | 101659 |
| upright/Slab | 46 | 76.95 | 98.42 | 1235 | 5796 | 14038 | 350 | 64.46 | 99.85 | 10801 | 40520 | 112145 |
| upright/Serif | 46 | 68.25 | 97.79 | 1277 | 5988 | 14377 | 350 | 46.64 | 99.77 | 11016 | 41548 | 113425 |
| upright/Mono | 46 | 73.76 | 97.99 | 1009 | 5224 | 12154 | 350 | 49.29 | 99.82 | 9528 | 37592 | 101629 |
| slanted/Heavy | 46 | 64.65 | 99.04 | 1138 | 5556 | 13468 | 350 | 62.04 | 99.86 | 10619 | 39924 | 110722 |
| slanted/Narrow | 6 | 0 | 97.98 | 165 | 1552 | 1732 | – | – | – | – | – | – |
| slanted/Serif | 46 | 25.44 | 97.93 | 1282 | 6032 | 14322 | 350 | 37.62 | 99.72 | 11437 | 42536 | 116380 |
| slanted/Display | 46 | 25.39 | 97.64 | 1430 | 6476 | 15444 | 350 | 44.84 | 99.75 | 12145 | 44644 | 122091 |
| slanted/Mono | 6 | 0 | 97.97 | 167 | 1552 | 1750 | – | – | – | – | – | – |

### Trial 01

| Design | Core | Hidden | Traced | Points | TTF | SVG | Latin | Lower | Overlap | Latin points | Latin TTF | Latin SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 46 | 77.19 | 99.01 | 1037 | 5296 | 12675 | 350 | 70.41 | 99.88 | 9385 | 37160 | 101898 |
| upright/Narrow | 46 | 69.38 | 97.77 | 1057 | 5360 | 12692 | 350 | 60.18 | 99.81 | 9527 | 37572 | 101659 |
| upright/Slab | 46 | 76.95 | 98.42 | 1235 | 5796 | 14038 | 350 | 64.46 | 99.85 | 10801 | 40520 | 112145 |
| upright/Serif | 46 | 68.25 | 97.79 | 1277 | 5988 | 14377 | 350 | 46.64 | 99.77 | 11016 | 41548 | 113425 |
| upright/Mono | 46 | 73.76 | 97.99 | 1009 | 5224 | 12154 | 350 | 49.29 | 99.82 | 9528 | 37592 | 101629 |
| slanted/Heavy | 46 | 77.65 | 99.04 | 1379 | 6532 | 15253 | 350 | 69.54 | 99.87 | 11040 | 44104 | 113578 |
| slanted/Narrow | 46 | 68.02 | 97.98 | 1488 | 6884 | 16007 | 350 | 57.37 | 99.81 | 11367 | 45160 | 116177 |
| slanted/Serif | 46 | 62.1 | 97.93 | 1607 | 7236 | 17062 | 350 | 40.46 | 99.79 | 12961 | 49292 | 129163 |
| slanted/Display | 46 | 67.49 | 97.64 | 1792 | 7768 | 18430 | 350 | 51.4 | 99.84 | 13201 | 50432 | 130425 |
| slanted/Mono | 46 | 72.54 | 97.97 | 1411 | 6648 | 15219 | 350 | 56.3 | 99.82 | 10947 | 43928 | 113026 |

### Trial 02

| Design | Core | Hidden | Traced | Points | TTF | SVG | Latin | Lower | Overlap | Latin points | Latin TTF | Latin SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 46 | 77.19 | 99.01 | 1037 | 5296 | 12675 | 350 | 70.41 | 99.88 | 9385 | 37160 | 101898 |
| upright/Narrow | 46 | 69.38 | 97.77 | 1057 | 5360 | 12692 | 350 | 60.18 | 99.81 | 9527 | 37572 | 101659 |
| upright/Slab | 46 | 76.95 | 98.42 | 1235 | 5796 | 14038 | 350 | 64.46 | 99.85 | 10801 | 40520 | 112145 |
| upright/Serif | 46 | 68.25 | 97.79 | 1277 | 5988 | 14377 | 350 | 46.64 | 99.77 | 11016 | 41548 | 113425 |
| upright/Mono | 46 | 73.76 | 97.99 | 1009 | 5224 | 12154 | 350 | 49.29 | 99.82 | 9528 | 37592 | 101629 |
| slanted/Heavy | 46 | 77.76 | 99.04 | 1064 | 5612 | 12876 | 350 | 69.74 | 99.87 | 9524 | 39664 | 102655 |
| slanted/Narrow | 46 | 67.97 | 97.98 | 1080 | 5688 | 12969 | 350 | 55.74 | 99.79 | 9636 | 40072 | 103066 |
| slanted/Serif | 46 | 62.82 | 97.93 | 1262 | 6232 | 14338 | 350 | 40.91 | 99.78 | 11335 | 44244 | 116298 |
| slanted/Display | 46 | 67.55 | 97.64 | 1426 | 6708 | 15475 | 350 | 43.97 | 99.82 | 12175 | 45312 | 122880 |
| slanted/Mono | 46 | 72.18 | 97.97 | 1056 | 5604 | 12572 | 350 | 56.5 | 99.82 | 9775 | 40488 | 103999 |

### Trial 03

| Design | Core | Hidden | Traced | Points | TTF | SVG | Latin | Lower | Overlap | Latin points | Latin TTF | Latin SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 46 | 77.19 | 99.01 | 1037 | 5296 | 12675 | 350 | 70.41 | 99.88 | 9385 | 37160 | 101898 |
| upright/Narrow | 46 | 69.38 | 97.77 | 1057 | 5360 | 12692 | 350 | 60.18 | 99.81 | 9527 | 37572 | 101659 |
| upright/Slab | 46 | 76.95 | 98.42 | 1235 | 5796 | 14038 | 350 | 64.46 | 99.85 | 10801 | 40520 | 112145 |
| upright/Serif | 46 | 68.25 | 97.79 | 1277 | 5988 | 14377 | 350 | 46.64 | 99.77 | 11016 | 41548 | 113425 |
| upright/Mono | 46 | 73.76 | 97.99 | 1009 | 5224 | 12154 | 350 | 49.29 | 99.82 | 9528 | 37592 | 101629 |
| slanted/Heavy | 46 | 77.76 | 99.04 | 1064 | 5612 | 12876 | 350 | 69.74 | 99.87 | 9524 | 39664 | 102655 |
| slanted/Narrow | 46 | 67.97 | 97.98 | 1080 | 5688 | 12969 | 350 | 55.72 | 99.79 | 9636 | 40068 | 103007 |
| slanted/Serif | 46 | 62.82 | 97.93 | 1262 | 6232 | 14338 | 350 | 40.93 | 99.78 | 10915 | 43772 | 113085 |
| slanted/Display | 46 | 67.55 | 97.64 | 1426 | 6708 | 15475 | 350 | 51.33 | 99.84 | 11752 | 46164 | 119142 |
| slanted/Mono | 46 | 72.18 | 97.97 | 1056 | 5604 | 12572 | 350 | 56.56 | 99.82 | 9775 | 40484 | 104231 |
