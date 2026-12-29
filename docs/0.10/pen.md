# Static pen families

The local command accepts an upright, unhinted Regular TrueType font at 1000 units per em. Use a font you can modify. It needs simple clockwise ink outlines with on-curve contour starts, up to 256 points per drawing. Composite glyphs, variations and digitally signed fonts are outside this adapter. Use a new destination directory. The browser workshop keeps its standard drawing workflow.

```sh
./build.sh
node tests/pen.cjs
python3 tools/pen.py Source.ttf output-family
```

The Python adapter uses fontTools for file I/O and an independent quadratic area check. The Node host sends anonymous point records over standard input to the local Blood WebAssembly module. The output family retains the original Regular file, glyph order, mapping, substitutions and positioning tables. Side bearings and advances follow the changed outlines. Existing pair adjustments are preserved, so inspect spacing and joins at the intended text size.

The Blood pen profile permits overhangs and deep descenders without changing the bounds of workshop inputs. It tries a narrow blend of nearby normals first, widening the blend where needed. A shared safe range controls Medium, Bold and Black. Light uses a separate thinning limit. The adapter rejects incomplete families and non-increasing ink before moving the staged directory into place. Area progression does not guarantee optical balance.

## Regression checks

Trials 08, 09 and 10 reproduced all ten standard designs and their five weights. The TTFs, spacing reports and geometry metrics matched trial 07 byte for byte. Trial 08 introduced signed outlines. Trial 09 replaced independent heavy offsets with a shared search. Trial 10 added the staging and progression gate and a synthetic regression for a counter with a negative bearing and deep descender. The pen adapter runs separately from the standard design benchmarks.
