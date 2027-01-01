# Struktur 0.9 integration

The goal was to share the curve fitter and SVG path reader with Struktur while preserving existing font exports. The frozen reference was Fontur 0.11.1 (6e4799e, with only engineering instructions changed at 4d5b7c4). All builds used Blood 0.0.30. The lockfile pins Struktur v0.9.0 at 3e67229.

## Trials

| Trial | Change | Wasm bytes | HTML bytes | ZIP bytes |
|---|---|---:|---:|---:|
| 00 | Frozen reference | 409161 | 703387 | 248225 |
| 01 | Shared quadratic fitter, typed SVG import and transform lists | 477986 | 792792 | 291273 |
| 02 | Selected. Allocate the base before taking a Wasm view and update the workshop instructions | 477986 | 792879 | 291298 |

Both candidates reproduced the reference on all ten designs. The 128 TTFs, 20 SVGs, 28 PNGs and ten packets matched byte for byte. All metrics matched after excluding wall time. Every design covered 350 code points. The weight tests checked five weights per family with and without imported drawings. The four public library fonts and library archive stayed unchanged.

## Measurements shared by all three runs

Trace and hidden scores measure overlap against the supplied and withheld reference letters. Lowercase uses the Full Latin reference comparison. Export compares drawn and exported glyphs at 448 pixels. Scores are percentages. File sizes are bytes.

| Design | Trace | Hidden | Points | TTF | SVG | Lowercase | Export | Latin points | Latin TTF | Latin SVG |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Upright Heavy | 99.01 | 77.19 | 1037 | 5296 | 12675 | 70.41 | 99.88 | 9385 | 38012 | 101898 |
| Upright Narrow | 97.77 | 69.38 | 1057 | 5360 | 12692 | 60.18 | 99.81 | 9527 | 38424 | 101659 |
| Upright Slab | 98.42 | 76.95 | 1235 | 5796 | 14038 | 64.46 | 99.85 | 10801 | 41132 | 112145 |
| Upright Serif | 97.79 | 68.25 | 1277 | 5988 | 14377 | 46.64 | 99.77 | 11016 | 42172 | 113425 |
| Upright Mono | 97.99 | 73.76 | 1009 | 5224 | 12154 | 49.29 | 99.82 | 9528 | 38444 | 101629 |
| Slanted Heavy | 99.04 | 77.76 | 1064 | 5612 | 12876 | 70.26 | 99.87 | 9376 | 40016 | 101473 |
| Slanted Narrow | 97.98 | 67.97 | 1080 | 5688 | 12969 | 55.85 | 99.79 | 9642 | 40744 | 103083 |
| Slanted Serif | 97.93 | 62.82 | 1262 | 6232 | 14338 | 41.02 | 99.78 | 10917 | 44440 | 113124 |
| Slanted Display | 97.64 | 67.55 | 1426 | 6708 | 15475 | 52.03 | 99.84 | 11622 | 46456 | 118061 |
| Slanted Mono | 97.97 | 72.18 | 1056 | 5604 | 12572 | 56.73 | 99.82 | 9781 | 41112 | 104310 |

The specimen sheets still show differences from the reference, especially in the slanted serif lowercase. This change improves SVG input coverage. It makes no claim of improved letter inference.

## Direct outlines

The browser accepts a single path under a chain of groups, checks attributes and passes UTF-8 data to Blood. Struktur parses commands and composes transforms. Fontur handles closure, topology, fitting and export. The 240 KB file limit, 200000 path bytes, 16384 transform bytes, 16000 source points and 2048 fitted points bound the import. The ordinary sheet and image-alternate workflows still use pixels.

Each run analysed 460 paths and reimported 290 uppercase letters including Æ, Ø and Å. Complete glyph record hashes matched. Chromium, Firefox and WebKit passed the selected build's tests with six KONTUR paths, noncommuting transforms, reflected quadratic controls, arcs and malformed input. The [D example](../../examples/struktur-d.svg) survived project reopening. An initial assertion expected the draft flag after acceptance. The test now checks the constructed primary flag and every original coordinate. The extracted ZIP passed offline in Chromium. The extra 43073 compressed bytes buy the shared parser without a network dependency.

## Reproduction

Use clean checkouts with the same test fonts, Node dependencies, browser binaries and Python tooling. In the 0.11.1 checkout copy the new tests/struktur.sh and tests/audit-geometry.cjs from this branch. Run the first command there and copy build/struktur09/00 into the candidate checkout. Run the remaining commands in the candidate checkout. The script refuses to overwrite a run. Keep specimens and source fonts local.

```sh
bash tests/struktur.sh 00
bash tests/struktur.sh 02
node tests/offline.cjs
node tests/outline.cjs
node tests/primary-outline.cjs
node tests/browser.cjs
```
