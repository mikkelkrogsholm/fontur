# Draw a letter

Open the [workshop](https://mikkelkrogsholm.github.io/fontur/Fontur.html), choose **Review letters** or **Review glyphs**, select a letter and click **Draw by hand**. Try tracing the faint reference first. Hide it to work freehand.

- Drag with a pen, finger or mouse. Adjust width for the whole drawing. Use Undo or Ctrl/Command + Z to lift the last stroke.
- On the keyboard, focus the drawing area. Arrow keys move the cursor. Hold Shift for finer steps. Space places a vertex and Enter finishes a stroke.
- Choose **Preview drawing**. Reopen the pad to refine the draft before accepting. A project stores the accepted outline. Keep the original SVG separately if you imported one.
- The pad has room for 12 strokes and 150 simplified points. The accepted outline survives a save. Individual strokes and pressure samples live only in the open draft.

## Choose a stroke

- **Constant** is the default. The selected width applies along each stroke.
- **Taper** narrows the ends by distance along the stroke. Try it with a mouse or the keyboard.
- **Pen pressure** maps stylus pressure to 20–100% of the selected width. Mouse, touch and keyboard use full width in this mode. Tilt has no effect.

[Compare the same g in all three modes](https://mikkelkrogsholm.github.io/fontur/#brushes). The samples use synthetic pressure. [Read the brush tests](0.16/brushes.md).

## Import a round pen drawing

Use a single SVG letter as a primary drawing or an alternate. Fontur expands the stroke centerlines in Blood, merges the crossings and fits the resulting contours to the selected letter. The import stays vector throughout.

## Try an X

1. Save [pen.svg](../examples/pen.svg) and open Fontur with the default KONTUR drawing.
2. Open **Review letters** or **Review glyphs**, select **X** and choose **Import SVG outline**.
3. Choose `pen.svg`. The two strokes make one contour. Check that the crossing is solid and all four ends are round.
4. Choose **Accept** to replace an unlocked, generated X, or **Keep as alternate** for a variation. A supplied or locked letter can receive an alternate. **Discard** leaves the existing drawing in place.
5. Save the project to keep the fitted drawing. **Save SVG** and **Export TTF** use its outlines. Keep the original SVG if you want to change the pen width later.

## Prepare a letter

Use one or more `path` elements with `fill="none"`, a single opaque ink and the same positive, unitless `stroke-width`. Width means the full diameter of the pen. Set `stroke-linecap="round"` for open paths and `stroke-linejoin="round"` for corners. A closed path can omit the cap. A single segment or a smooth curve can omit the join. Group attributes can supply the paint.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">
  <g fill="none" stroke="#0f3a57" stroke-width="12"
     stroke-linecap="round" stroke-linejoin="round">
    <path d="M14 106L50 14L86 106"/>
    <path d="M27 73H73"/>
  </g>
</svg>
```

- Paths can include relative moves, straight lines, quadratic and cubic curves, elliptical arcs and closed loops. A new path starts at its own SVG origin. Strokes share one union, including separate subpaths. A loop leaves a counter when the pen is narrow enough.
- Use `black`, three or six hex digits after `#`, or comma-separated `rgb()` with three numbers or three percentages. Use the same color notation for every stroke.
- Kontur exports may include a group such as `id="color-1"`, `fill-rule="evenodd"` and `data-symmetry="x"` or `"y"`. Symmetry metadata does not create additional strokes. Include both paths in the drawing.
- Import the complete letter in drawing coordinates. Fontur fits its full ink bounds, including the caps. The SVG viewport is not a crop. Apply transforms before importing pen paths.
- Remove styles, events, opacity, masks, clipping, gradients, dashes, references and other artwork. Convert variable-width brushes, square ends, sharp joins or mixed fills and strokes to a single closed, solid path first. The existing filled-path importer supports transforms and oppositely wound holes.
- This workflow is for one selected letter. **Open SVG alphabet** has separate rules for [filled sheets](../README.md).

## Limits and checks

The browser accepts up to 240,000 bytes of SVG and 128 pen paths with up to 200,000 bytes of combined path data, counting separators. Use at most 4,096 normalized path commands. Very detailed paths can reach the geometry limits sooner. The final glyph must fit within 2,048 points. If small gaps or islands collapse on the font grid, simplify the drawing or increase the separation and try again. A rejected file leaves any previous draft in place.

Struktur approximates round strokes with closed polygons. The expansion tolerance is the smaller of one part in 1,250 of the stroked height and one part in 64 of the width. Fontur simplifies the polygons at one quarter of that tolerance, then checks the unrounded and integer outlines. These are geometric tolerances before font grid rounding. When a join is omitted, adjacent unit tangents must have a dot product of at least 0.999999. This allows for the small coordinate rounding in Kontur's cubic paths.

Run `./build.sh` and `node tests/pen-outline.cjs` with the browser test dependencies installed. The tests cover the crossing, a loop and its counter, unsupported paint, failed imports, project reopening and exported coordinates across Chromium, Firefox and WebKit. Run `node tests/outline.cjs` and `node tests/primary-outline.cjs` to check filled paths.
