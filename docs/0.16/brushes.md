# The loop in a lowercase g

[Try the brushes](https://mikkelkrogsholm.github.io/fontur/#brushes) · [Drawing controls](../pen.md)

A small gap around a loop can disappear when a drawing lands on the integer font grid. An early fix passed the preview and still produced a crossing when a reader rounded an intermediate weight at 396.

The pad uses [Struktur 0.12.0](https://github.com/mikkelkrogsholm/struktur/tree/v0.12.0) to expand each stroke. Fontur can merge coincident adjacent pen vertices and retry a failed fit on shifted grids for small outlines. It checks winding and nesting. During weight fitting it also holds very close opposing edges of straight-sided contours in place. Corners need room on both sides of the projected point. Without that check the slanted Æ changed shape.

## What we measured

Ten synthetic drawings, 20 reference designs plus the default, three brushes and 31 widths from 24 to 144 give 19,530 cases per engine. We compare the fitted contours to the ink at the selected width. At large widths a dot can legitimately meet its stem.

| Iteration | Rejected fits in Chromium | Further findings |
| --- | ---: | --- |
| 58 | 742 | First pressure build |
| 59 | 21 | Merged coincident vertices |
| 60 | 0 | 14 weight probes failed |
| 62 | 0 | All weight probes passed |

Chromium, Firefox and WebKit each passed 19,530 fits, contour checks and weight probes in trial 62. These probes are cheaper than exporting a full font. For the 14 difficult g cases we also built 70 static fonts and 14 variable fonts. We checked the g at every integer weight from 300 through 900, including 396, for 8,414 instances. The checks include integer and fractional coordinates. Browser input tests use simulated pen events. Physical stylus feel remains untested.

The reference panel produced 100 static TTFs and 22 variable TTFs including two extra fixtures. All matched 0.15.0 byte for byte. The public SVGs are generated from the same two synthetic strokes.

## Reproduce

Use the [reference setup](../0.14/variable.md) and a fresh trial directory. Install the dependencies listed there. Run from the repository root in Bash.

```bash
bash tests/trial012.sh 62
node tests/guided012.cjs 62
node tests/variable.cjs build/012/62
python3 tests/check-variable.py build/012/62
bash tests/qa012.sh 62
for engine in chromium firefox webkit
do
  node tests/brush-panel.cjs build/012/62 "$(seq -s, 24 4 144)" "$engine" --strict > "build/012/62/$engine-brush.json" || exit 1
done
node tests/brush-export.cjs build/012/62
node tests/brush-example.cjs
```
