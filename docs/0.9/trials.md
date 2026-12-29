# Fontur 0.9 local development workshop

Start from 0546ab8. Use Full Latin for fitted pairs. Blood constructs a one-storey a and matching å when the measured italic stem is at least one quarter of x-height. Lighter constructions keep the upper arch. The italic f gains a descending hook. The lighter g adjusts its return. These are geometric choices, and individual designers may prefer different forms.

## What was measured

Every built trial used the frozen five.json and validation-07.json sets. The generator saw only KONTUR. The 46-character compact sheets, compact exports and input fingerprints stayed identical to 0.8. Each full font has 350 mappings and 348 distinct drawings. The tables below include point counts and uncompressed bytes. SVG bytes in the benchmark refer to the full outline sheet. Kerning is visible in workshop wordmarks.

The spacing score measures the mean absolute deviation of pair gaps from an HH, nn and Hn spacing reference for that design. We measure the closest half of occupied scanlines on each distinct adjacent pair in 18 words. The average across ten designs fell from 88.948 to 71.434 font units. This is a geometric proxy for even spacing. A reader study would be needed to establish a legibility benefit. At 1,000 pixels per em, the independent rendered check found at least 30 units between the letters of all 1,123 adjusted pairs across the ten fonts.

## Decisions

1. **3f2bcd1** tried a single-storey a in every slanted design. The f improved in all five. The a declined on three. Rejected.
2. **f03cb91** selected a and å by stem proportion and kept the original g return in heavier designs. All five slanted lowercase averages improved. The g gains were small. Kept for shape.
3. **1ad7d9e** introduced sampled pair adjustments. Despite better word scores, seven Display pairs fell below 20 units. VV overlapped by 38. Rejected.
4. **66ca0ff** bounded movements using the edges of quadratic control triangles in eight-unit horizontal bands. Added a thin terminal regression. **7359de6** verified browser shaping, updated the contextual check to account for the two halves of a HarfBuzz kern adjustment and fixed a previous toast satisfying the next project-open wait.
5. **a1ffca0** included f pairs after reviewing the word gaffel. All ten word scores improved. The original cap still left excess space on slanted ff.
6. **0eeb397** allowed up to 40% of the f advance, capped at 210 units, subject to the same clearance check. Eight scores improved and two held. Other letters keep the smaller cap.
7. **376195b** fixed six settings exports with missing kerning. A low crossbar intersected the H probe. Multiple heights restored all 34 settings exports without changing the ten standard results. A preflight type error was fixed before measuring this trial.

## Scope and validation

The fitted set is bounded to selected overhangs, diagonals and f combinations, with a maximum of 136 pairs per font. Compact fonts, contextual alternate IDs and very complex glyphs above 256 points are excluded. The traditional TrueType kern table depends on application support. No GPOS, automatic kerning classes or ligatures are added. Full Latin SVG positions and TrueType pair values come from the same Blood function. The original stand-alone ZIP grew from 262,877 to 272,597 bytes.

The ten primary fonts, five independent validation-09 fonts and 34 settings fonts passed strict outline checks and independent pair checks. The extra five were first used after trial 04 and are now known. Three browsers loaded exported fonts directly, exercised native kerning, matched SVG positions to the TTF values and reopened the project. The final build passed 42 Blood tests, lint and offline ZIP checks. The broader workshop and context suites ran at the clearance stage. Final pair and contextual shaping checks were repeated after the f changes.

Software Factory used two scoped Sol development calls and two Astra reviews via Docker Agent, with 25,831 input and 3,934 output tokens. No worker interruption. The lead integrated, measured and investigated the interval collisions, f spacing and low crossbar. Stop here. Further tuning on these 18 words risks fitting the metric. A larger blind reading and spacing set is the next useful test. No publication or private samples.

## Reproduction

Run from the Fontur checkout with Blood, Playwright, the fingerprinted system fonts, Pillow with RAQM, fontTools and Shapely.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
for group in upright slanted
do
  file=five
  if [ "$group" = slanted ]; then file=validation-07; fi
  node tests/measure.cjs "build/repeat/$group" --extended "tests/designs/$file.json"
  node tests/latin.cjs "build/repeat/$group" "tests/designs/$file.json"
done
python3 tests/spacing.py build/repeat
python3 tests/check-slant.py build/repeat/upright/latin build/repeat/slanted/latin
node tests/latin.cjs build/extra tests/designs/validation-09.json
node tests/latin-settings.cjs build/settings
python3 tests/check-latin.py build/repeat/upright/latin build/repeat/slanted/latin build/extra/latin build/settings
python3 tests/check-pairs.py build/repeat/upright/latin build/repeat/slanted/latin build/extra/latin build/settings
node tests/pairs.cjs
node tests/context.cjs
./package-offline.sh
node tests/offline.cjs
```

## Trial data

Hidden and lower measure resemblance to withheld capitals and lowercase. Overlap compares generated TTF with generated SVG. Gap is spacing error in font units, lower is better. The baseline is 00.

### Trial 00

| Design | Hidden | Lower | a | g | f | Overlap | Gap | Pairs | Latin points | TTF | SVG | Core points | Core TTF | Core SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.19 | 70.41 | 66.69 | 50.92 | 62.37 | 99.88 | 82.32 | 0 | 9385 | 37160 | 101898 | 1037 | 5296 | 12675 |
| upright/Narrow | 69.38 | 60.18 | 59.97 | 60.36 | 29.76 | 99.81 | 84.41 | 0 | 9527 | 37572 | 101659 | 1057 | 5360 | 12692 |
| upright/Slab | 76.95 | 64.46 | 69.64 | 60.64 | 66.36 | 99.85 | 71.02 | 0 | 10801 | 40520 | 112145 | 1235 | 5796 | 14038 |
| upright/Serif | 68.25 | 46.64 | 38.47 | 28.26 | 34.5 | 99.77 | 72.26 | 0 | 11016 | 41548 | 113425 | 1277 | 5988 | 14377 |
| upright/Mono | 73.76 | 49.29 | 47.48 | 51.57 | 42.76 | 99.82 | 140.36 | 0 | 9528 | 37592 | 101629 | 1009 | 5224 | 12154 |
| slanted/Heavy | 77.76 | 69.74 | 56.41 | 53.96 | 41.83 | 99.87 | 67.28 | 0 | 9524 | 39664 | 102655 | 1064 | 5612 | 12876 |
| slanted/Narrow | 67.97 | 55.72 | 58.94 | 58.01 | 12.16 | 99.79 | 82.76 | 0 | 9636 | 40068 | 103007 | 1080 | 5688 | 12969 |
| slanted/Serif | 62.82 | 40.93 | 37.19 | 34.39 | 17.13 | 99.78 | 86.9 | 0 | 10915 | 43772 | 113085 | 1262 | 6232 | 14338 |
| slanted/Display | 67.55 | 51.33 | 52.81 | 36.6 | 33.46 | 99.84 | 100.26 | 0 | 11752 | 46164 | 119142 | 1426 | 6708 | 15475 |
| slanted/Mono | 72.18 | 56.56 | 60.94 | 59.55 | 14.7 | 99.82 | 101.91 | 0 | 9775 | 40484 | 104231 | 1056 | 5604 | 12572 |

### Trial 01

| Design | Hidden | Lower | a | g | f | Overlap | Gap | Pairs | Latin points | TTF | SVG | Core points | Core TTF | Core SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.19 | 70.41 | 66.69 | 50.92 | 62.37 | 99.88 | 82.32 | 0 | 9385 | 37160 | 101898 | 1037 | 5296 | 12675 |
| upright/Narrow | 69.38 | 60.18 | 59.97 | 60.36 | 29.76 | 99.81 | 84.41 | 0 | 9527 | 37572 | 101659 | 1057 | 5360 | 12692 |
| upright/Slab | 76.95 | 64.46 | 69.64 | 60.64 | 66.36 | 99.85 | 71.02 | 0 | 10801 | 40520 | 112145 | 1235 | 5796 | 14038 |
| upright/Serif | 68.25 | 46.64 | 38.47 | 28.26 | 34.5 | 99.77 | 72.26 | 0 | 11016 | 41548 | 113425 | 1277 | 5988 | 14377 |
| upright/Mono | 73.76 | 49.29 | 47.48 | 51.57 | 42.76 | 99.82 | 140.36 | 0 | 9528 | 37592 | 101629 | 1009 | 5224 | 12154 |
| slanted/Heavy | 77.76 | 70.26 | 59.04 | 53.97 | 82.96 | 99.87 | 71.97 | 0 | 9376 | 39268 | 101473 | 1064 | 5612 | 12876 |
| slanted/Narrow | 67.97 | 55.38 | 50.61 | 58.66 | 25.22 | 99.79 | 83.35 | 0 | 9488 | 39684 | 101725 | 1080 | 5688 | 12969 |
| slanted/Serif | 62.82 | 40.98 | 35.25 | 34.53 | 27.71 | 99.78 | 83.64 | 0 | 10785 | 43436 | 111875 | 1262 | 6232 | 14338 |
| slanted/Display | 67.55 | 52 | 57.4 | 35.74 | 71.31 | 99.84 | 96.98 | 0 | 11622 | 45828 | 118071 | 1426 | 6708 | 15475 |
| slanted/Mono | 72.18 | 56.55 | 55.99 | 59.85 | 33.8 | 99.82 | 104.58 | 0 | 9627 | 40080 | 102972 | 1056 | 5604 | 12572 |

### Trial 02

| Design | Hidden | Lower | a | g | f | Overlap | Gap | Pairs | Latin points | TTF | SVG | Core points | Core TTF | Core SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.19 | 70.41 | 66.69 | 50.92 | 62.37 | 99.88 | 82.32 | 0 | 9385 | 37160 | 101898 | 1037 | 5296 | 12675 |
| upright/Narrow | 69.38 | 60.18 | 59.97 | 60.36 | 29.76 | 99.81 | 84.41 | 0 | 9527 | 37572 | 101659 | 1057 | 5360 | 12692 |
| upright/Slab | 76.95 | 64.46 | 69.64 | 60.64 | 66.36 | 99.85 | 71.02 | 0 | 10801 | 40520 | 112145 | 1235 | 5796 | 14038 |
| upright/Serif | 68.25 | 46.64 | 38.47 | 28.26 | 34.5 | 99.77 | 72.26 | 0 | 11016 | 41548 | 113425 | 1277 | 5988 | 14377 |
| upright/Mono | 73.76 | 49.29 | 47.48 | 51.57 | 42.76 | 99.82 | 140.36 | 0 | 9528 | 37592 | 101629 | 1009 | 5224 | 12154 |
| slanted/Heavy | 77.76 | 70.26 | 59.04 | 53.96 | 82.96 | 99.87 | 71.16 | 0 | 9376 | 39272 | 101473 | 1064 | 5612 | 12876 |
| slanted/Narrow | 67.97 | 55.85 | 58.94 | 58.66 | 25.22 | 99.79 | 85.19 | 0 | 9642 | 40084 | 103083 | 1080 | 5688 | 12969 |
| slanted/Serif | 62.82 | 41.02 | 37.19 | 34.53 | 27.71 | 99.78 | 87.4 | 0 | 10917 | 43780 | 113124 | 1262 | 6232 | 14338 |
| slanted/Display | 67.55 | 52.03 | 57.4 | 36.6 | 71.31 | 99.84 | 96.36 | 0 | 11622 | 45828 | 118061 | 1426 | 6708 | 15475 |
| slanted/Mono | 72.18 | 56.73 | 60.94 | 59.85 | 33.8 | 99.82 | 106.73 | 0 | 9781 | 40500 | 104310 | 1056 | 5604 | 12572 |

### Trial 03

| Design | Hidden | Lower | a | g | f | Overlap | Gap | Pairs | Latin points | TTF | SVG | Core points | Core TTF | Core SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.19 | 70.41 | 66.69 | 50.92 | 62.37 | 99.88 | 73.81 | 59 | 9385 | 37548 | 101898 | 1037 | 5296 | 12675 |
| upright/Narrow | 69.38 | 60.18 | 59.97 | 60.36 | 29.76 | 99.81 | 74.99 | 59 | 9527 | 37960 | 101659 | 1057 | 5360 | 12692 |
| upright/Slab | 76.95 | 64.46 | 69.64 | 60.64 | 66.36 | 99.85 | 62.76 | 37 | 10801 | 40776 | 112145 | 1235 | 5796 | 14038 |
| upright/Serif | 68.25 | 46.64 | 38.47 | 28.26 | 34.5 | 99.77 | 64.3 | 36 | 11016 | 41800 | 113425 | 1277 | 5988 | 14377 |
| upright/Mono | 73.76 | 49.29 | 47.48 | 51.57 | 42.76 | 99.82 | 130.72 | 59 | 9528 | 37980 | 101629 | 1009 | 5224 | 12154 |
| slanted/Heavy | 77.76 | 70.26 | 59.04 | 53.96 | 82.96 | 99.87 | 60.79 | 56 | 9376 | 39644 | 101473 | 1064 | 5612 | 12876 |
| slanted/Narrow | 67.97 | 55.85 | 58.94 | 58.66 | 25.22 | 99.79 | 74.48 | 46 | 9642 | 40396 | 103083 | 1080 | 5688 | 12969 |
| slanted/Serif | 62.82 | 41.02 | 37.19 | 34.53 | 27.71 | 99.78 | 79.58 | 48 | 10917 | 44104 | 113124 | 1262 | 6232 | 14338 |
| slanted/Display | 67.55 | 52.03 | 57.4 | 36.6 | 71.31 | 99.84 | 86.78 | 59 | 11622 | 46216 | 118061 | 1426 | 6708 | 15475 |
| slanted/Mono | 72.18 | 56.73 | 60.94 | 59.85 | 33.8 | 99.82 | 94.51 | 44 | 9781 | 40800 | 104310 | 1056 | 5604 | 12572 |

### Trial 04

| Design | Hidden | Lower | a | g | f | Overlap | Gap | Pairs | Latin points | TTF | SVG | Core points | Core TTF | Core SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.19 | 70.41 | 66.69 | 50.92 | 62.37 | 99.88 | 65.38 | 126 | 9385 | 37952 | 101898 | 1037 | 5296 | 12675 |
| upright/Narrow | 69.38 | 60.18 | 59.97 | 60.36 | 29.76 | 99.81 | 67.45 | 126 | 9527 | 38364 | 101659 | 1057 | 5360 | 12692 |
| upright/Slab | 76.95 | 64.46 | 69.64 | 60.64 | 66.36 | 99.85 | 55.29 | 86 | 10801 | 41072 | 112145 | 1235 | 5796 | 14038 |
| upright/Serif | 68.25 | 46.64 | 38.47 | 28.26 | 34.5 | 99.77 | 56.66 | 88 | 11016 | 42112 | 113425 | 1277 | 5988 | 14377 |
| upright/Mono | 73.76 | 49.29 | 47.48 | 51.57 | 42.76 | 99.82 | 123.43 | 126 | 9528 | 38384 | 101629 | 1009 | 5224 | 12154 |
| slanted/Heavy | 77.76 | 70.26 | 59.04 | 53.96 | 82.96 | 99.87 | 55.53 | 108 | 9376 | 39956 | 101473 | 1064 | 5612 | 12876 |
| slanted/Narrow | 67.97 | 55.85 | 58.94 | 58.66 | 25.22 | 99.79 | 70.75 | 94 | 9642 | 40684 | 103083 | 1080 | 5688 | 12969 |
| slanted/Serif | 62.82 | 41.02 | 37.19 | 34.53 | 27.71 | 99.78 | 76.38 | 94 | 10917 | 44380 | 113124 | 1262 | 6232 | 14338 |
| slanted/Display | 67.55 | 52.03 | 57.4 | 36.6 | 71.31 | 99.84 | 89.17 | 89 | 11622 | 46396 | 118061 | 1426 | 6708 | 15475 |
| slanted/Mono | 72.18 | 56.73 | 60.94 | 59.85 | 33.8 | 99.82 | 92.57 | 86 | 9781 | 41052 | 104310 | 1056 | 5604 | 12572 |

### Trial 05

| Design | Hidden | Lower | a | g | f | Overlap | Gap | Pairs | Latin points | TTF | SVG | Core points | Core TTF | Core SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.19 | 70.41 | 66.69 | 50.92 | 62.37 | 99.88 | 62.71 | 136 | 9385 | 38012 | 101898 | 1037 | 5296 | 12675 |
| upright/Narrow | 69.38 | 60.18 | 59.97 | 60.36 | 29.76 | 99.81 | 65.25 | 136 | 9527 | 38424 | 101659 | 1057 | 5360 | 12692 |
| upright/Slab | 76.95 | 64.46 | 69.64 | 60.64 | 66.36 | 99.85 | 53.89 | 96 | 10801 | 41132 | 112145 | 1235 | 5796 | 14038 |
| upright/Serif | 68.25 | 46.64 | 38.47 | 28.26 | 34.5 | 99.77 | 54.74 | 98 | 11016 | 42172 | 113425 | 1277 | 5988 | 14377 |
| upright/Mono | 73.76 | 49.29 | 47.48 | 51.57 | 42.76 | 99.82 | 120.68 | 136 | 9528 | 38444 | 101629 | 1009 | 5224 | 12154 |
| slanted/Heavy | 77.76 | 70.26 | 59.04 | 53.96 | 82.96 | 99.87 | 52.78 | 118 | 9376 | 40016 | 101473 | 1064 | 5612 | 12876 |
| slanted/Narrow | 67.97 | 55.85 | 58.94 | 58.66 | 25.22 | 99.79 | 68.0 | 104 | 9642 | 40744 | 103083 | 1080 | 5688 | 12969 |
| slanted/Serif | 62.82 | 41.02 | 37.19 | 34.53 | 27.71 | 99.78 | 73.8 | 104 | 10917 | 44440 | 113124 | 1262 | 6232 | 14338 |
| slanted/Display | 67.55 | 52.03 | 57.4 | 36.6 | 71.31 | 99.84 | 87.9 | 99 | 11622 | 46456 | 118061 | 1426 | 6708 | 15475 |
| slanted/Mono | 72.18 | 56.73 | 60.94 | 59.85 | 33.8 | 99.82 | 89.81 | 96 | 9781 | 41112 | 104310 | 1056 | 5604 | 12572 |

### Trial 06

| Design | Hidden | Lower | a | g | f | Overlap | Gap | Pairs | Latin points | TTF | SVG | Core points | Core TTF | Core SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.19 | 70.41 | 66.69 | 50.92 | 62.37 | 99.88 | 61.81 | 136 | 9385 | 38012 | 101898 | 1037 | 5296 | 12675 |
| upright/Narrow | 69.38 | 60.18 | 59.97 | 60.36 | 29.76 | 99.81 | 64.03 | 136 | 9527 | 38424 | 101659 | 1057 | 5360 | 12692 |
| upright/Slab | 76.95 | 64.46 | 69.64 | 60.64 | 66.36 | 99.85 | 53.89 | 96 | 10801 | 41132 | 112145 | 1235 | 5796 | 14038 |
| upright/Serif | 68.25 | 46.64 | 38.47 | 28.26 | 34.5 | 99.77 | 54.74 | 98 | 11016 | 42172 | 113425 | 1277 | 5988 | 14377 |
| upright/Mono | 73.76 | 49.29 | 47.48 | 51.57 | 42.76 | 99.82 | 117.34 | 136 | 9528 | 38444 | 101629 | 1009 | 5224 | 12154 |
| slanted/Heavy | 77.76 | 70.26 | 59.04 | 53.96 | 82.96 | 99.87 | 50.53 | 118 | 9376 | 40016 | 101473 | 1064 | 5612 | 12876 |
| slanted/Narrow | 67.97 | 55.85 | 58.94 | 58.66 | 25.22 | 99.79 | 65.29 | 104 | 9642 | 40744 | 103083 | 1080 | 5688 | 12969 |
| slanted/Serif | 62.82 | 41.02 | 37.19 | 34.53 | 27.71 | 99.78 | 73.56 | 104 | 10917 | 44440 | 113124 | 1262 | 6232 | 14338 |
| slanted/Display | 67.55 | 52.03 | 57.4 | 36.6 | 71.31 | 99.84 | 86.67 | 99 | 11622 | 46456 | 118061 | 1426 | 6708 | 15475 |
| slanted/Mono | 72.18 | 56.73 | 60.94 | 59.85 | 33.8 | 99.82 | 86.48 | 96 | 9781 | 41112 | 104310 | 1056 | 5604 | 12572 |

### Trial 07

| Design | Hidden | Lower | a | g | f | Overlap | Gap | Pairs | Latin points | TTF | SVG | Core points | Core TTF | Core SVG |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| upright/Heavy | 77.19 | 70.41 | 66.69 | 50.92 | 62.37 | 99.88 | 61.81 | 136 | 9385 | 38012 | 101898 | 1037 | 5296 | 12675 |
| upright/Narrow | 69.38 | 60.18 | 59.97 | 60.36 | 29.76 | 99.81 | 64.03 | 136 | 9527 | 38424 | 101659 | 1057 | 5360 | 12692 |
| upright/Slab | 76.95 | 64.46 | 69.64 | 60.64 | 66.36 | 99.85 | 53.89 | 96 | 10801 | 41132 | 112145 | 1235 | 5796 | 14038 |
| upright/Serif | 68.25 | 46.64 | 38.47 | 28.26 | 34.5 | 99.77 | 54.74 | 98 | 11016 | 42172 | 113425 | 1277 | 5988 | 14377 |
| upright/Mono | 73.76 | 49.29 | 47.48 | 51.57 | 42.76 | 99.82 | 117.34 | 136 | 9528 | 38444 | 101629 | 1009 | 5224 | 12154 |
| slanted/Heavy | 77.76 | 70.26 | 59.04 | 53.96 | 82.96 | 99.87 | 50.53 | 118 | 9376 | 40016 | 101473 | 1064 | 5612 | 12876 |
| slanted/Narrow | 67.97 | 55.85 | 58.94 | 58.66 | 25.22 | 99.79 | 65.29 | 104 | 9642 | 40744 | 103083 | 1080 | 5688 | 12969 |
| slanted/Serif | 62.82 | 41.02 | 37.19 | 34.53 | 27.71 | 99.78 | 73.56 | 104 | 10917 | 44440 | 113124 | 1262 | 6232 | 14338 |
| slanted/Display | 67.55 | 52.03 | 57.4 | 36.6 | 71.31 | 99.84 | 86.67 | 99 | 11622 | 46456 | 118061 | 1426 | 6708 | 15475 |
| slanted/Mono | 72.18 | 56.73 | 60.94 | 59.85 | 33.8 | 99.82 | 86.48 | 96 | 9781 | 41112 | 104310 | 1056 | 5604 | 12572 |
