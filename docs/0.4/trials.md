# Fontur 0.4 trials

## Goal

Make the English offline workshop editable. With KONTUR as input, the default result has 46 distinct glyphs plus space. Preserve supplied outlines and advances. Users can lock and unlock a drawing, keeping its exact outline and advance while locked, including across setting changes. Blood generates per-letter alternatives using symmetry, stroke pressure and selective crossings. Users can preview a proposal in real words, accept or discard it, and keep one stable active drawing per letter wherever it appears.

Save and reopen locally with the same source, settings, accepted and discarded decisions, and locks. Check **HIMMEL** and **NORDHAVET** with T locked and H revised. Compare the SVG and TTF bytes before and after reopening. Keep the four shipped faces, Ink, Display, Slab and Relay, byte-identical to the frozen reference.

## Evidence

The lead owns integration and selection. Assign one bounded change at a time to one developer in an isolated checkout of the latest accepted version. Count up to 20 accepted or rejected changed candidates measured on all five [development designs](../../tests/designs/five.json). Keep that manifest fixed throughout. Record the decision, trade-offs and evidence for each attempt. Stop when the goal is met, the limit is reached or a blocker prevents progress.

Run `BLOOD_NO_VERDICT_CACHE=1 ./build.sh` and `node tests/measure.cjs build/04/NN --extended` for each candidate. Compare each face's default metrics against 00 and the best accepted candidate. Review `compare.png` and `extras.png` locally, including large letter-level changes. Track glyph count, source and alphabet fingerprints, per-letter overlap, SVG/TTF rendering agreement, points, bytes and runtime. Use the existing 448 px export checks. Also record measured exercises of each new workflow, covering exact outlines and advances, source protection, proposal decisions, repeated letters, local reopening and export equality.

Validate the final selection in Chromium, Firefox and WebKit and verify the offline package. Use the [five frozen holdouts](../../tests/designs/validation-04.json) only for independent final validation. All five fingerprints are distinct from the earlier fixture sets. Only rasterized KONTUR input and ordinary settings reach the generator. Reference identities and hidden glyphs are reserved for evaluation. Keep fixture fonts and specimen sheets local. The trial does not publish any artifacts.

## 00 · Frozen 0.3 control

Reference commit `0e5314b`. The uncached build passed all 21 Blood tests and lint. The [five measurements](00.json) reproduce [0.3 trial 19](../0.3/19.json) for every recorded field apart from elapsed time. Each design has 46 distinct paths. The two comparison sheets are byte-identical to the saved trial 19 sheets. The 112 px Narrow export scores 94.64% and the 448 px check scores 99.86%. Across the five designs the lowest individual 448 px match is 99.60%.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
node tests/measure.cjs build/04/00 --extended
node tests/extended.cjs build/04/00/measure.json docs/0.3/19.json docs/0.3/00.json --complete --reproduce
```

## 01 · Opt-in glyph proposals

One generated glyph record goes in and one complete revised record comes out. `proposeGlyph(record, {kind, pressure, symmetric, crossing})` exposes the Blood implementation to the workshop. The three kinds are `Narrow`, `Wide`, and `Pen`. Pen defaults to 50% pressure, mirrored edges and no crossing. It uses the original ink span and sampled stroke thickness for A, H and V. Every accepted record remains exportable through the existing SVG and TrueType paths. Supplied records are rejected.

Narrow scales the outline to 80% of its width and preserves advance. Wide scales to 118%, retaining up to 14 units of the original side bearing on each side and extending the advance when required. Wide extended 34, 34, 39, 35 and 35 advances out of 40 generated glyphs in Heavy, Narrow, Slab, Serif and Mono respectively. The widened digits can therefore lose their tabular spacing. Narrow and Wide keep the source's quadratic controls and contour flags. Pen keeps the advance and draws tapered curves with chisel-cut terminals. The optional cross-strokes divide A's counter, pierce H's bar and close a small low counter in V.

The [default measurements](01.json) exactly reproduce 00 apart from elapsed time. All five designs retained 46 distinct paths, matching input and alphabet fingerprints, per-glyph scores, and identical SVG and TTF bytes. The two sheets were visually checked and their SHA-256s match 00.

| Sheet | SHA-256 |
| --- | --- |
| `compare.png` | `1df51bf0c4dfdb72a0272b230f18e31670836499698af3e9db6af127ec479d69` |
| `extras.png` | `ba66b7e8e8950103acc095dd92a28bc66a6945831979d9111e71dc2c436cc006` |

The uncached build executed and passed all 24 Blood tests, including three proposal tests, with zero lint findings. Default runtime in the five measured rows ranged from 3.8 to 5.8 ms, compared with 3.4 to 5.4 ms in 00. The 112 px Narrow result remains 94.64% and the 448 px result remains 99.86%. The WebAssembly module grew by 13,052 bytes and the bundled HTML by 18,231 bytes.

The Chromium proposal check exercised 445 exported revisions and 300 Pen combinations across the five development designs. It checked deterministic geometry, protected source records, bounds, contour intersections and winding, pressure response, exact mirrors, advances and SVG/TTF rendering at 448 px. The local `build/04/01/proposals.png` sheet uses the actual advances in each AHV word. Visual review found clear space between the Slab terminals in Wide, the strongest change in A's counter between the two Pen weights, and H's bar and V's low crossing readable in every design.

The point counts cover revised glyphs per face. Byte ranges cover each full 46-glyph face including the unrevised glyphs. The agreement column gives the lowest individual revised glyph score.

| Proposal | Total tested exports | Revised points per face | Packet bytes | SVG bytes | TTF bytes | Min. agreement |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Narrow | 200 | 869–1060 | 12844–16060 | 12215–14454 | 5224–5960 | 99.56% |
| Wide | 200 | 869–1060 | 12844–16060 | 12147–14397 | 5260–6016 | 99.61% |
| Light Pen | 15 | 46 | 13036–15664 | 12286–14143 | 5304–5928 | 99.71% |
| Crossed Pen | 15 | 81 | 13456–16084 | 12580–14436 | 5392–6016 | 99.64% |
| Heavy crossed Pen | 15 | 81 | 13456–16084 | 12580–14436 | 5392–6016 | 99.76% |

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
node tests/measure.cjs build/04/01 --extended
node tests/extended.cjs build/04/01/measure.json docs/0.4/00.json docs/0.3/00.json --complete --reproduce
node tests/proposals.cjs build/04/01
```

## 02 · Review letters

The lead kept 02. Review mode leaves the preview text in place and switches the glyph grid from typing to selection. Each proposal starts with the base drawing. Current and proposed drawings show their advances side by side, and the proposed drawing appears wherever the letter occurs in the word proof. The user can set HIMMEL, NORDHAVET or a proof of the selected letter. Drafts are excluded from both exports until accepted. Wide can increase the advance of a digit and break tabular spacing.

Accepting stores the complete drawing record. Locking stores the current outline and advance and holds them through family settings and resets. Protected source drawings support locking. The selected character, locks and accepted records are scoped to the source and its labels. A new upload clears the previous upload’s workspaces. A disappearing selection or relabelled source clears its draft. A global setting change can regenerate a draft for the same glyph. Discard restores the current accepted drawing and revert restores the original generated drawing at the current settings.

Ink uses the fixed source controls and protects K, M, R, U and Y. With revisions it exports as Fontur Ink Workshop. A lock on its own does not change font bytes. Locally reverting all revisions restores the official Fontur Ink TTF byte for byte.

The [default measurements](02.json) reproduce 00 and 01 for every field apart from elapsed time. All five designs retained 46 distinct paths, matching input and output fingerprints and identical SVG and TTF bytes. The two sheets were visually checked against 00. Their SHA-256s match 00 and 01, including the Narrow 112 px result of 94.64% and the 448 px result of 99.86%. The uncached build passed all 24 Blood tests with zero lint findings. Runtime in the five default rows ranged from 3.6 to 5.7 ms. The bundled HTML grew by 16,331 bytes relative to 01.

The offline Chromium review test uses only KONTUR raster uploads of the five development designs. It checks keyboard navigation at 375 and 1300 px, exact T and H outlines and advances after global spacing and width changes, protected source drawings, repeated uppercase and lowercase H, discard and revert, a digit proposal, relabelling, draft export isolation, source switching, replacement uploads and both exports. Ink runs at both widths and checks byte equality with the official TTF before edits and after reversion. The SVG and TTF raster agreement at 448 px is 99.86–99.93% for the five revised fixtures and 99.31% for revised Ink. The existing Chromium suite also passed. Its unedited Display, Slab and Relay exports matched the shipped TTFs byte for byte.

The in-memory handoff is `captureWorkshop()`. It returns a detached JSON-compatible snapshot with the active source, embedded upload and original filename when applicable, the settings from `captureSettings()`, guides, family name, and the review workspaces. Workspace entries carry the selected character, accepted and locked packet records, accepted proposal options and the most recently discarded options for each reviewed letter. The pending draft is temporary. Saving and reopening this state is the next trial.

```sh
BLOOD_NO_VERDICT_CACHE=1 ./build.sh
node tests/measure.cjs build/04/02 --extended
node tests/extended.cjs build/04/02/measure.json docs/0.4/01.json docs/0.3/00.json --complete --reproduce
node tests/review.cjs build/04/02
node tests/browser.cjs chromium
```
