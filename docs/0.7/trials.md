# Fontur 0.7 development workshop

Local candidate 05, based on 4ff816a. No publication. No personal samples.

## Try it offline

Unzip Fontur.zip and open Fontur.html. In Review letters, choose a constructed letter such as H. Open Stroke analysis to inspect the current drawing. Import SVG outline previews one letter. Accept replaces an unlocked constructed drawing. Keep as alternate works for protected source drawings too. Up to five alternates can accompany a primary. A project with an accepted primary outline needs the v5 reader in this build. Projects with no such edits retain their previous format.

Use a plain SVG under 240 KB with a single path under 200,000 characters, closed contours, nonzero fill and opposite winding for holes. The SVG root may specify width, height and viewBox. The path may specify black or a three- or six-digit hex fill. Coordinates are interpreted in path space. No transforms, styles, strokes, groups, arcs, metadata or external resources. Use Import alternate for the existing image-based route. Importing a sheet as a source still uses pixels.

Supported commands are M L H V Q C S Z, including lowercase relative commands. The browser decodes XML and path tokens. Blood fits the control bounds to the selected letter, preserves aspect and side bearings, and converts cubic segments to quadratic pieces with an error bound of 0.025% of input control height before fitting and integer rounding. The fitted limit is 2,048 points. The checks reject zero area control polygons, many contacts, crossings and collapsed details before or after rounding. They are conservative, not a proof of Bézier topology. Use simple contours and inspect the preview.

Stroke analysis uses a separate 160 px canvas. Blood measures vertical mirror overlap about the ink bounds, computes chamfer distances, thins the mask with Kontur 0.13's algorithm, and groups adjacent junction pixels. Width is the approximate median over ordinary centerline pixels where available. Green indicates tips, red shows junctions and purple marks isolated skeleton pixels. Tiny ink can disappear in this view. The analysis does not modify the vector records or automatically enforce symmetry.

## Measured trials

Five frozen files from tests/designs/five.json. Only KONTUR was provided to the generator. Each trial ran the Blood build and both the extended and Full Latin benchmarks. Every comparison reproduced all 33 SVG, TTF and specimen files exactly against both the baseline and the accepted incumbent. The compact hidden-letter scores also matched on every row. The screenshots and reference fonts stay local.

| Trial | Commit | Incumbent | Review and decision |
| --- | --- | --- | --- |
| 01 | fdb8650 | 00 | Accepted the opt-in skeleton. Widths 5 and 9 recovered exactly. T and cross each had one junction. A detached 2 by 2 mark survived. |
| 02 | caef195 | 01 | Revise. The quadratic import and nested hole round-trip worked. Signed area missed a self-crossing straight polygon. Corrected an erroneous test count from 13 to 14 after counting the quadratic control. |
| 03 | 374e2f9 | 01 | Accepted cubic reduction and bounded pre/post rounding checks for simple artwork. All six individual KONTUR example paths worked. A broader audit found 140 of 145 letters reimported. All five B outlines failed at a common tangent. |
| 04 | 235d53f | 03 | Revise. Sampled the adjacent quadratic midpoints at reversing tangents, bringing reimport to 145 of 145. Rejected a closing edge lost to rounding. Added primary acceptance and v5 reload. A full alternate list incorrectly prevented primary replacement. |
| 05 | 9c61daa | 03 | Selected. Separate slot and drawing budgets. Lock, accept, preserve five variants, reopen and inspect TrueType coordinates in all three engines. All 230 compact glyphs analysed and all 145 letter paths accepted. |

| Design | Hidden capitals % | Lowercase % | TTF vs SVG overlap % | Latin points | TTF bytes | SVG bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Heavy | 77.19 | 70.41 | 99.88 | 9385 | 37160 | 101898 |
| Narrow | 69.38 | 60.18 | 99.81 | 9527 | 37572 | 101659 |
| Slab | 76.95 | 64.46 | 99.85 | 10801 | 40520 | 112145 |
| Serif | 68.25 | 46.64 | 99.77 | 11016 | 41548 | 113425 |
| Mono | 73.76 | 49.29 | 99.82 | 9528 | 37592 | 101629 |

Every regular design has 350 mappings and 348 drawings. Export overlap measures fidelity between formats. It does not measure resemblance to an unseen reference letter. The offline ZIP grew from 242,029 to 252,307 bytes. The compact public font library is unchanged.

## Independent checks and stopping decision

41 Blood tests and zero lint findings. The strict Latin checker passed the five designs plus 34 settings exports. The workshop, offline ZIP, original alternate imports and new geometry tests were exercised locally. Chromium, Firefox and WebKit preserved the imported quadratic control, hole, small island and all 14 points through saved projects and TrueType export. The primary test preserved 82 points in two contours. Rechecked the five known final-06 sources, all with 350 mappings.

Fresh stress set validation-07 contains five italic or oblique sources. Three generated 46 core records. DejaVu Sans Condensed Oblique and DejaVu Sans Mono Oblique retained just the six inputs and the full Latin suite stopped at the first incomplete packet. All five compact exports and specimens matched a separate checkout at 4ff816a byte for byte. Keep this failure visible. The next experiment should estimate stem slope and test generated capitals and lowercase together before changing the upright donor rule. Freeze fresh independent sources for the next campaign.

The lead integrated and tested locally. Software Factory ran four scoped GPT-6.2 Sol developer calls and five GPT-6.3 Astra reviews via Docker Agent, using 43,824 input and 10,393 output tokens. No worker calls were interrupted. Reviews requested two revisions. Stop after the accepted fifth trial because the new paths meet the measured goal. Slant-aware generation needs new quality criteria. Another round of tuning the unchanged reference outputs has low expected value.

## Reproduce the final checks

Run from the Fontur checkout with Blood, the pinned browser dependencies, reference fonts and fontTools installed.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
node tests/measure.cjs build/check --extended
node tests/latin.cjs build/check/latin
node tests/structure.cjs
node tests/audit-geometry.cjs build/check
node tests/outline.cjs build/check/browser
node tests/primary-outline.cjs build/check/browser
node tests/latin-settings.cjs build/settings
python3 -B tests/check-latin.py build/check/latin/latin build/settings
./package-offline.sh
node tests/offline.cjs
node tests/import-alternate.cjs build/check/alternate
node tests/latin-workshop.cjs build/check/workshop
node tests/browser.cjs chromium firefox webkit
node tests/measure.cjs build/oblique --extended tests/designs/validation-07.json
```
