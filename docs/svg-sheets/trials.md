# SVG alphabets with Struktur 0.9

The goal was to read a complete alphabet or a short row of letters without sampling a bitmap, while keeping existing tracing, project and offline workflows intact. The reference build is 2274d7e with Blood 0.0.30 and Struktur 0.9.0. The input manifests are [five upright](../../tests/designs/five.json) and [five slanted](../../tests/designs/validation-07.json) designs. Font files and specimens stay local.

## Decisions

| Run | Direct sheets | Wasm bytes | HTML bytes | ZIP bytes | Result |
|---|---:|---:|---:|---:|---|
| 00 | No sheet reader | 477986 | 792879 | 291298 | Frozen reference |
| 01 | 23/30 | 624958 | 994757 | 372856 | Rejected seven alphabets. A generated 1 crossed itself in Display italic, affecting two fractions. |
| 02 | 30/30 | 657588 | 1038296 | 390470 | Fixed descender bounds, intersecting shells, conservative control polygons and digit geometry. Review found mismatched heights and a nonzero fill ambiguity. |
| 03 | 30/30 | 659838 | 1041591 | 391795 | Scale generated figures and lowercase metrics with reduced caps. Reject redundant nonzero boundaries before reversing contour direction. |
| 04 | 30/30 | 659838 | 1041630 | 391818 | Selected. Clarify winding errors and wrap the action buttons on narrow screens. The old header overflowed at 752 pixels on both 00 and 03. |

Every candidate ran the full existing ten-design benchmark. Relative to 00, 128 TTFs, 20 SVGs, 28 specimen images and ten packets stayed byte-identical. All nontiming metrics matched, including single-glyph record hashes. The ZIP grows by 100,520 bytes. The browser still loads a standalone file with zero Wasm imports.

## What was measured

The local fixture generator reads TrueType paths with fontTools, writes them into transformed SVG groups, and supplies either KONTUR or all 29 uppercase letters including ÆØÅ. A third input uses the reference workshop's 46-character SVG export. Only the six letters are exposed to the generator in the seed test. Font names and reference images are never passed to the generator.

The proof compares each supplied path with the fitted outline after centering and uniformly fitting each to a 384-pixel square. It measures the sum of minimum alpha divided by the sum of maximum alpha. Rendering happens after the build for comparison. This score measures shape fidelity independently of spacing, cap height and position. Only the fixed axis-aligned fixture transforms are used in this comparison. Separate tests check the shared baseline, transform composition, locks and the T, 0, 1 and h heights.

| Input | Supplied outlines | Mean overlap | Lowest overlap |
|---|---:|---:|---:|
| Six-letter row | 60 | 99.57% | 98.76% |
| Original uppercase alphabet | 290 | 99.47% | 98.50% |
| Reimported workshop export | 460 | 99.94% | 99.57% |

The six-letter test exposes a remaining limitation. On the 20 withheld capitals the new vector recipes averaged 62.09% overlap against the reference font, compared with 71.38% for the existing raster workflow. Direct input is strongest when the artwork already contains the desired letters. Use Open image when the traced donor style works better. The two workflows stay separate.

## Final measurements by design

The tables show normalized source overlap, compact point count, TTF and SVG bytes for the 46-drawing build, then points and TTF bytes for the expanded font. All 30 regular exports passed strict geometry and coverage checks for 350 code points. All 150 weight exports passed geometry, naming, topology and increasing ink checks. The browser tests disabled image decoding and tracing functions while opening vector sheets in Chromium, Firefox and WebKit. Each browser saved and reopened a locked letter, rejected a tampered lock and exported a valid font.

### Original uppercase alphabet

| Design | Shape % | Points | TTF | SVG | Latin points | Latin TTF |
|---|---:|---:|---:|---:|---:|---:|
| upright-Heavy | 99.724 | 1626 | 6980 | 16712 | 11622 | 44316 |
| upright-Narrow | 99.347 | 1069 | 5340 | 12431 | 9390 | 37640 |
| upright-Slab | 99.567 | 1305 | 5808 | 14412 | 10770 | 40204 |
| upright-Serif | 99.37 | 1323 | 6044 | 14227 | 10866 | 41248 |
| upright-Mono | 99.422 | 1062 | 5300 | 12234 | 9521 | 37988 |
| slanted-Heavy | 99.766 | 1674 | 7340 | 17121 | 11696 | 46580 |
| slanted-Narrow | 99.402 | 1140 | 5776 | 13091 | 9759 | 40712 |
| slanted-Serif | 99.33 | 1382 | 6500 | 14713 | 11104 | 44576 |
| slanted-Display | 99.2 | 2116 | 8292 | 20903 | 13999 | 51496 |
| slanted-Mono | 99.612 | 1154 | 5808 | 12756 | 10078 | 41652 |

### Reimported workshop export

| Design | Shape % | Points | TTF | SVG | Latin points | Latin TTF |
|---|---:|---:|---:|---:|---:|---:|
| upright-Heavy | 99.964 | 1208 | 5784 | 12419 | 9749 | 39076 |
| upright-Narrow | 99.938 | 1226 | 5852 | 12411 | 9875 | 39448 |
| upright-Slab | 99.969 | 1405 | 6284 | 13800 | 11154 | 42156 |
| upright-Serif | 99.927 | 1456 | 6512 | 14090 | 11412 | 43344 |
| upright-Mono | 99.951 | 1154 | 5648 | 11873 | 9807 | 39268 |
| slanted-Heavy | 99.957 | 1234 | 6108 | 12638 | 9725 | 41060 |
| slanted-Narrow | 99.916 | 1251 | 6184 | 12636 | 10006 | 41840 |
| slanted-Serif | 99.917 | 1437 | 6752 | 14024 | 11295 | 45568 |
| slanted-Display | 99.932 | 1598 | 7212 | 15213 | 11983 | 47556 |
| slanted-Mono | 99.934 | 1203 | 6048 | 12264 | 10071 | 41976 |

### Six-letter row

| Design | Shape % | Points | TTF | SVG | Latin points | Latin TTF |
|---|---:|---:|---:|---:|---:|---:|
| upright-Heavy | 99.727 | 1100 | 5416 | 13168 | 9926 | 39304 |
| upright-Narrow | 99.635 | 992 | 5112 | 12209 | 9208 | 37228 |
| upright-Slab | 99.629 | 1116 | 5412 | 13200 | 9722 | 38340 |
| upright-Serif | 99.359 | 1111 | 5440 | 13175 | 9675 | 38476 |
| upright-Mono | 99.499 | 943 | 4976 | 11633 | 9033 | 36724 |
| slanted-Heavy | 99.766 | 1112 | 5720 | 13351 | 9870 | 41304 |
| slanted-Narrow | 99.634 | 1016 | 5460 | 12531 | 9446 | 39972 |
| slanted-Serif | 99.243 | 1122 | 5776 | 13296 | 9816 | 41224 |
| slanted-Display | 99.503 | 1302 | 6216 | 14522 | 10732 | 43428 |
| slanted-Mono | 99.663 | 1004 | 5412 | 12143 | 9602 | 40352 |

## Interface and limits

The browser accepts one effective fill rule and validates a restricted SVG tree. The preview uses an image element. The import receives UTF-8 geometry directly. Blood's `ft_sheet` accepts bytes, code points, build options and a result buffer. Empty codes query the number of shapes. Zero skips a shape, and code 45 supplies the hyphen. The seventh option specifies nonzero (0) or evenodd (1). Failures leave the packet untouched. Codes −1 through −7 denote invalid SVG, contour failure, coordinate range, complexity bound, insufficient output capacity, invalid labels or options, and unsuitable donors respectively.

There is one shared vertical scale per row. The importer can shrink the cap height down to 68% of its nominal value for long descenders. Struktur splits quadratic curves and can unite a pair of overlapping components with two simple crossings under nonzero fill. This repair is limited to 128 input points. Ambiguous winding, clipping, strokes and arbitrary composites are outside the supported subset. The importer does not infer a reading order or recognize letters from their shapes.

## Reproduce

Use the same toolchain, font files, browser engines and dependencies as the existing Struktur benchmark. In a separate checkout of 2274d7e run `bash tests/struktur.sh 00`. Copy the resulting `build/struktur09/00` directory to `build/sheets/00` in the candidate checkout. Keep it unchanged. Choose a fresh two-digit trial number.

```sh
bash tests/sheet-trial.sh 04
node tests/offline.cjs
node tests/browser.cjs
node tests/project.cjs build/sheets/04/project all
node tests/outline.cjs build/sheets/04/outline
node tests/primary-outline.cjs build/sheets/04/primary-outline
```

The runner compares original outputs before adding vector-only reports. For inspection open each group's compare.png and extras.png and the Latin specimen sheets. See vector/proof.json for per-character shape scores, heights.log for shared metrics, and vector/{seed,alphabet,full}/family.json for weight results.
