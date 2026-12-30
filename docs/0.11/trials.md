# Fontur 0.11 · Start with a TrueType font

Open Fontur.html and choose **Open TTF**. Try the included Fontur Display font. Its 46 drawings can become 348 drawings plus two spaces. Select **F**, change width to 112%, and type “Fontur” to see the change. The large outline always shows Regular. The text field uses the selected export weight. Choose a new family name, acknowledge the Latin subset and save one TTF or the family ZIP.

Closing the dialog keeps the draft in this tab. Reloading discards it. Export before replacing your draft. Reset restores one drawing. Edits to a base letter do not propagate to existing accents. The editor supports width, vertical position and advance. It does not expose individual control points.

## Scope

Use static single-face TrueType files with glyf outlines up to 16 MiB. Blood 0.0.27 reads cmap, metrics, simple and compound outlines through text.font. Fontur reads simple point flags to distinguish explicit and implied points. The export grid uses 1000 units per em. Scaling, implied points, component flattening and rounding can change external fonts. The signed grid allows x from −3000 to 6000 and y from −3000 to 3000. Malformed or out-of-range drawings may prevent import.

Fontur uses only its Latin repertoire. It rebuilds naming, space widths and kerning. It omits original layout tables, hints, other scripts and variations. A compact font may map lowercase to uppercase. These aliases are eligible for expansion. Extension requires A–Z, ÆØÅ, digits and . , : - ! ? @. Missing donors or an unsupported donor grid leave the original supported drawings available. Keep the original file and check the license before sharing adaptations.

New weights are synthetic. Complex or crowded glyphs can stay unchanged when no safe offset is found, and a wholly unchanged style can fail. The ten trial designs passed the strict weight checks. Other fonts need visual review.

## Six measured trials

Reference 00 is Fontur 0.10 at 2896c68, using its measured trial 10. Every build ran the same five upright and five slanted sources. Each produced the same compact and expanded scores, TTF, SVG, PNG sheets, packets, 50 family files and spacing reports as the reference. The development ZIP grew from 294,935 to 300,353 bytes.

| Trial | Import evidence and decision |
| --- | --- |
| 01 | Direct outline callbacks altered point records in 192–199 drawings per face. Reject. |
| 02 | Removing all exact midpoints also removed authored points. 109–146 mismatches per face. Reject. |
| 03 | Read compressed flags and support signed coordinates. 37 explicit closing points per face still lost. Reject. |
| 04 | Preserve explicit closures. All 3,480 records match in coordinates, flags and advances. With original order and family name, all 50 files match byte for byte. |
| 05 | Add the offline editor. Expand each compact font, narrow A to 95% and add 10 advance units. All 50 edited files pass geometry and weight progression. |
| 06 | Keep signed source records separate from temporary expansion donors, confirm Latin-only downloads and retain drafts on close. Repeat full checks and measure spacing on the edited families. Select. |

## Results for each of trials 01 through 06

The first five measurements refer to unedited expanded Regular. Gap error is the average deviation of sampled pair gaps from the design target in font units. The last two columns describe the edited five-weight export in trial 06. Overlap measures raster agreement with Fontur’s outlines. It does not measure resemblance to an unseen reference.

| Design | Lowercase score | Export overlap | Points | TTF bytes | Gap error | Edited family bytes | Edited Regular gap error |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| slanted/Display | 52.03 | 99.84 | 11622 | 46456 | 86.67 | 241152 | 86.0 |
| slanted/Heavy | 70.26 | 99.87 | 9376 | 40016 | 50.53 | 204928 | 49.98 |
| slanted/Mono | 56.73 | 99.82 | 9781 | 41112 | 86.48 | 212028 | 85.8 |
| slanted/Narrow | 55.85 | 99.79 | 9642 | 40744 | 65.29 | 209788 | 64.66 |
| slanted/Serif | 41.02 | 99.78 | 10917 | 44440 | 73.56 | 231568 | 72.88 |
| upright/Heavy | 70.41 | 99.88 | 9385 | 38012 | 61.81 | 196140 | 61.75 |
| upright/Mono | 49.29 | 99.82 | 9528 | 38444 | 117.34 | 200012 | 117.27 |
| upright/Narrow | 60.18 | 99.81 | 9527 | 38424 | 64.03 | 200460 | 63.95 |
| upright/Serif | 46.64 | 99.77 | 11016 | 42172 | 54.74 | 223188 | 54.23 |
| upright/Slab | 64.46 | 99.85 | 10801 | 41132 | 53.89 | 218132 | 53.41 |

## Verification and stopping decision

The final build passed 42 Blood tests, frozen dependency checks and lint. Chromium, Firefox and WebKit opened a compact face, edited a glyph, reset it, switched weights, downloaded a ZIP and reopened the edited Regular offline. The browser test checks the individual download against the ZIP and rejects malformed input. Offline packaging, Latin project transfers, contextual alternates, family export and signed pen tests also passed.

DejaVu Sans, Liberation Serif and Lato Regular passed five-weight generation, signed j round trips and Latin subset checks against fontTools. The original Greek and Cyrillic samples are deliberately absent from the Latin copies. Those three fonts did not receive the full family geometry audit. A separate Fontur Display example with a 112% F passed strict checks on all five exported files.

Stop at trial 06. Further tuning on this set cannot improve exact restoration. Preserving arbitrary layout tables or adding node editing would require separate acceptance tests. Software Factory completed one developer job and two reviews with 5,764 input and 1,922 output tokens, without worker interruptions.

To repeat the import checks after the standard ten-design measurement, use the directory containing upright, slanted, families and context-weights.

```sh
node tests/import.cjs build/011/06
python3 tests/check-family.py build/011/06 --imports
python3 tests/spacing.py build/011/06 --families --imports
node tests/studio.cjs build/011/06
```

The 0.11.0 release build repeated the ten-design checks in run 07. The final offline ZIP is 300,352 bytes.
