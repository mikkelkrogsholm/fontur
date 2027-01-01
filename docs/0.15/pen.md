# A pen that produces font outlines

[Draw a letter](https://mikkelkrogsholm.github.io/fontur/Fontur.html) · [Controls and SVG limits](../pen.md)

A drawn X becomes one piece of ink. An A keeps the white space inside it. The browser samples points and runs the same Blood path through Struktur 0.11.0 for the pen pad and imported round strokes. You can try the [A in Struktur](https://mikkelkrogsholm.github.io/struktur/#pen), save it as SVG and import it in **Review letters**.

## Why some outlines failed

A subpixel edge can vanish when its endpoints round to the same font coordinate. The strict importer accepted just 1 of 39 A outlines at pen widths 6 through 44. A first simplification pass accepted 25. Moving each closing seam to a long edge let the final importer accept all 39. In Chromium, Firefox and WebKit every width retained two simple contours with the correct winding and a nested counter. The largest measured boundary drift was 0.735 font units or less. Relative area error stayed below 0.57% and coverage error below 1.76%.

Only a failed grid fit of a valid linear input over the weight editor's 256-point budget gets this retry. It simplifies within 0.2 font units before rounding and checks contour orientation and pairwise containment. Touching and crossing input remains invalid. A single solid path can now use an inherited evenodd fill rule. With nonzero fill, redundant nested ink is rejected. Outlines above 256 points stay fixed during weight changes.

## Regression checks

Trials 52 through 56 each ran the 20-design panel. In the final run all 100 static TTFs and 20 variable TTFs matched 0.14.0 byte for byte. The two contextual fixtures also matched. The browser suite checked drawing, discard, undo, protected glyphs, project reopening and export. The expanded font checks used FreeType, HarfBuzz and FontTools at five masters and four intermediate weights.

Follow the [reference setup](../0.14/variable.md) with a fresh trial directory. For the dense pen test use a checkout of [Struktur v0.11.0](https://github.com/mikkelkrogsholm/struktur/tree/v0.11.0).

```sh
bash tests/trial012.sh 56
node tests/guided012.cjs 56
node tests/variable.cjs build/012/56
python3 tests/check-variable.py build/012/56
bash tests/qa012.sh 56
node tests/draw.cjs
node tests/pen-outline.cjs
node tests/dense-pen.cjs ../struktur/site/curve.wasm
```
