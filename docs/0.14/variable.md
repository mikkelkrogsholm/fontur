# Five weights in one font

[Try Fontur Variable](https://mikkelkrogsholm.github.io/fontur/variable.html) or [download the specimen](../examples/Fontur-Variable.ttf). The public example comes from the built-in Relay artwork. Run `node tests/variable-example.cjs` to recreate it in memory and compare every byte with the downloadable file.

## Use it

Open **Export TTF**, choose **Variable · 300–900**, and drag the slider. The proof shows the current weight. **Save variable TTF** always includes the full range and opens at Regular. **Save family ZIP** gives you the five separate static weights. Use different family names if installing both. **Open TTF** can also build a variable export from an eligible static TrueType drawing after you confirm the Latin-only copy.

```css
@font-face {
  font-family: "Fontur Variable";
  src: url("Fontur-Variable.ttf") format("truetype");
  font-weight: 300 900;
}
.poster { font-family: "Fontur Variable", sans-serif; font-weight: 567; }
```

The Blood writer uses the existing Light, Regular, Medium, Bold and Black outlines. It interpolates coordinates, side bearings, advances and kerning between neighbouring weights. Contextual substitutions remain in the same file. The axis changes weight only. The result depends on the drawing. Some tight counters move very little. When a drawing cannot produce compatible masters, choose a static export. Keep the editable project for later changes.

## Measurements

20 variable fonts totaled **3,077,964 bytes** against **4,181,552 bytes** for their five static files each, a reduction of 26.4% before compression. The static files matched 0.13.0 byte for byte. All 120 supplied drawings stayed intact. The average lowercase overlap remained 66.87% on the [same designs](../0.13/results.md). Two extra fixtures exercise contextual substitution and its interaction with spacing.

| Design | Five static TTFs | One variable TTF | Saved | Pairs |
| --- | ---: | ---: | ---: | ---: |
| mixed-Lato-Bold | 205,096 | 153,856 | 25.0% | 136 |
| mixed-LiberationSans-Regular | 195,724 | 145,852 | 25.5% | 136 |
| mixed-NotoSansDisplay-Bold | 194,356 | 145,784 | 25.0% | 136 |
| mixed-NotoSerif-Regular | 220,888 | 163,508 | 26.0% | 95 |
| mixed-UbuntuMono-R | 201,952 | 149,716 | 25.9% | 136 |
| slanted-Display | 230,644 | 165,860 | 28.1% | 112 |
| slanted-Heavy | 212,284 | 154,812 | 27.1% | 118 |
| slanted-Mono | 209,440 | 151,540 | 27.6% | 100 |
| slanted-Narrow | 205,376 | 148,948 | 27.5% | 110 |
| slanted-Serif | 222,300 | 158,904 | 28.5% | 113 |
| upright-Heavy | 204,412 | 153,600 | 24.9% | 136 |
| upright-Mono | 194,072 | 144,956 | 25.3% | 136 |
| upright-Narrow | 194,136 | 144,744 | 25.4% | 136 |
| upright-Serif | 212,584 | 156,832 | 26.2% | 105 |
| upright-Slab | 210,540 | 156,392 | 25.7% | 107 |
| validation-FreeMonoBold | 219,952 | 166,252 | 24.4% | 96 |
| validation-FreeSansOblique | 209,812 | 152,136 | 27.5% | 104 |
| validation-Lato-Italic | 213,968 | 155,144 | 27.5% | 118 |
| validation-LiberationSerif-BoldItalic | 221,752 | 159,108 | 28.2% | 103 |
| validation-Ubuntu-M | 202,264 | 150,020 | 25.8% | 136 |

At weights 300, 400, 500, 700 and 900 the audit compared glyphs and metrics against the corresponding static exports. A first pass using Regular kerning missed 915 pair adjustments at Light alone. The released variable GPOS table matched all five weights across the 2,369 family and pair combinations. FontTools, FreeType and HarfBuzz also checked intermediate weights 350, 450, 600 and 800. The contour checks found no new intersections at the sampled positions. These checks cover nine positions on a continuous axis. They cannot establish compatibility with every editor.

## Repeat the audit

Follow the [panel setup](../0.13/results.md#reproduce-the-comparison) to prepare run 48 in the previous release, then use 0.14.0 for run 51. The audit needs the Python packages FontTools, freetype-py and Shapely, plus the HarfBuzz shared library and the existing browser test dependencies.

```sh
bash tests/trial012.sh 51
node tests/guided012.cjs 51
python3 tests/holdout013.py build/012/37/Fontur.html build/012/51/Fontur.html build/012/51/holdout
node tests/variable.cjs build/012/51
python3 tests/check-variable.py build/012/51
node tests/variable-ui.cjs build/012/51/ui
bash tests/qa012.sh 51
./stage-site.sh
# With build/site served on loopback port 8000
node tests/variable-page.cjs http://127.0.0.1:8000/fontur/
```

Each design directory under `build/012/51/variable` contains five static fonts and one variable font made from the same packet. The JSON report records pair counts and geometry findings. Compare the static files with run 48 under `families` and `second/families`. The latter maps validation and mixed onto upright and slanted.
