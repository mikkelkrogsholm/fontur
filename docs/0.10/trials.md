# Fontur 0.10 · One design, five static weights

Open the standalone workshop, choose **Export**, enter a family name and select a weight. **Save TTF** exports the selected face. **Save family ZIP** writes Light 300, Regular 400, Medium 500, Bold 700 and Black 900. All files work offline. The project keeps the original design. The export choice resets to Regular on reopening.

## Decision

Select trial 07 on top of 0.9 at af4ac3d. Seven integrated changes were built and measured on the same ten sources, including five slanted inputs. Only the six source capitals and the frozen controls enter the generator. Each trial produced 50 family files. The first three failed. One untyped counter in trial 06 was fixed before that trial could run.

Blood moves TrueType points along blended contour normals, couples reversing tangents and tests the three heavier steps together. Each drawing has its own safe range. Light can thin isolated edges around fragile joins. The writer recalculates advances, pairing, metrics and style names. JavaScript hosts WebAssembly, downloads and the uncompressed ZIP. The font has no variation axis.

|Trial|Revision|Geometry findings|Lighter steps|Ties|Decision|
|---|---|---:|---:|---:|---|
|01|751703a|12|1237|5658|Reject independent offsets|
|02|5e16f21|2551|0|3367|Reject coarse curve sampling|
|03|d40a7d1|5|2|422|Reject residual contacts and reversals|
|04|17621dd|0|0|2|Keep shared ranges and 32 samples per curve|
|05|904aff5|0|0|2|Keep offline export and edge acceleration. One-axis fallback did not clear ties|
|06|16feaaa|0|0|1|Keep dense-join protection and refuse a wholly unchanged base|
|07|0092895|0|0|0|Select two protection radii and check contextual shaping|

## Regular against 0.9

All trial rows equal the baseline. Both groups’ compact and expanded TTF and SVG exports match byte for byte. Lowercase measures resemblance to held-out letters. Overlap measures SVG to TrueType agreement at 448 pixels. Neither is a score of aesthetic quality. Gap error is the mean absolute deviation of shaped pair profiles from the design’s straight-stem reference in font units.

|Design|Hidden %|Traced %|Lowercase %|Overlap %|Latin points|TTF bytes|SVG bytes|Gap error|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|upright/Heavy|77.19|99.01|70.41|99.88|9385|38012|101898|61.81|
|upright/Narrow|69.38|97.77|60.18|99.81|9527|38424|101659|64.03|
|upright/Slab|76.95|98.42|64.46|99.85|10801|41132|112145|53.89|
|upright/Serif|68.25|97.79|46.64|99.77|11016|42172|113425|54.74|
|upright/Mono|73.76|97.99|49.29|99.82|9528|38444|101629|117.34|
|slanted/Heavy|77.76|99.04|70.26|99.87|9376|40016|101473|50.53|
|slanted/Narrow|67.97|97.98|55.85|99.79|9642|40744|103083|65.29|
|slanted/Serif|62.82|97.93|41.02|99.78|10917|44440|113124|73.56|
|slanted/Display|67.55|97.64|52.03|99.84|11622|46456|118061|86.67|
|slanted/Mono|72.18|97.97|56.73|99.82|9781|41112|104310|86.48|

## Family measurements

Ink is signed quadratic area summed across 348 drawings relative to Regular. FontTools checks 350 mappings including two spaces. Point counts, contour endpoints and on-curve flags are identical between styles within each family. All 13,920 adjacent comparisons increased. A separate Shapely check validates sampled curves, nesting and winding. The family test name differs from the name used in the Regular benchmark.

|Design|Light %|Regular %|Medium %|Bold %|Black %|Five TTF bytes|Minimum profile gap|
|---|---:|---:|---:|---:|---:|---:|---:|
|slanted-Display|80.8|100.0|111.7|128.7|149.2|241156|43.0|
|slanted-Heavy|81.0|100.0|110.3|125.1|143.5|204928|34.0|
|slanted-Mono|72.2|100.0|115.5|137.8|165.1|212028|42.0|
|slanted-Narrow|71.3|100.0|116.3|140.1|169.1|209712|38.0|
|slanted-Serif|73.8|100.0|114.9|136.4|162.5|231564|30.0|
|upright-Heavy|81.5|100.0|110.0|124.3|142.0|196144|29.0|
|upright-Mono|73.0|100.0|114.8|136.3|162.6|200012|30.0|
|upright-Narrow|71.4|100.0|116.2|139.8|168.5|200464|30.0|
|upright-Serif|74.5|100.0|115.0|136.5|162.8|223192|36.0|
|upright-Slab|80.3|100.0|110.8|126.2|145.2|218148|43.0|

Across all 50 files the independent raster check measured 5,584 emitted pairs and a minimum clearance of 29 units. [Per-trial results](metrics.json) include bytes, points, ink, H, ties, reversals and shaped spacing for every style. Family spacing for trials 01 through 04 was measured retrospectively on the saved exports.

## Independent checks and limits

- All 25 faces from five additional DejaVu files passed geometry, naming, topology and progression. The validation manifest was frozen after trial 05. These are additional files within one type family. The 34 Regular settings exports also passed.
- Chromium, Firefox and WebKit loaded five previews offline. A selected Bold download matched the Bold ZIP entry in each engine. Both compact and expanded archives worked. Rasterization can vary by browser, so cross-browser byte identity is only expected from the same saved packet.
- HarfBuzz selected the alternate in a repeated-letter fixture at every weight. Both the base and alternate increased in area. The existing contextual, browser, project round-trip, pairing, outline and offline package checks passed.
- The guard samples curves at 32 intervals. It cannot certify exact intersections or readability at every size. Inspect small counters in Black, especially ø in the bundled Display example. The family may reflow as advances change. The style names describe positions relative to the source. A naturally heavy source still looks heavy in Light.
- A drawing above 256 points or without a safe candidate can retain its original outline. If no base drawing changes, the requested non-Regular export fails. Custom sources are outside the strict ten-design progression guarantee.
- Stop after trial 07. The ten-design checks pass and additional tuning against these files risks overfitting. Further work needs independent optical review at small sizes. Variable interpolation, manual masters and publication are outside this run.

## Reproduction

Use the local Software Factory driver with a fresh run directory and an af4ac3d worktree instrumented to save packets. Freeze both manifests with `python3 fontur010.py init`, run `python3 fontur010.py round 00 00` and switch to the candidate before running `python3 fontur010.py round 07 00`. The driver expects the sibling checkout fontur-010. For the selected build run the following in Fontur with the project’s dependencies available.

```sh
./build.sh
./package-offline.sh
node tests/offline.cjs
node tests/family-workshop.cjs
node tests/family-proof.cjs build/010/07
python3 tests/check-family.py build/010/07
python3 tests/check-pairs.py build/010/07/families/*
```

The supervised Docker Agent jobs used GPT-6.2 Sol Medium for naming, normals and ZIP output, then GPT-6.3 Astra High for two reviews. Five completed calls used 8,753 input and 3,550 output tokens. No worker interruption was reported. Source images and private samples were excluded.
