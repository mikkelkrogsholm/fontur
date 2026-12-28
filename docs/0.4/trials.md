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
