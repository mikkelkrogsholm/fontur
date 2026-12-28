# Fontur

**Draw six letters. Try a whole alphabet.** Fontur measures a drawing of **KONTUR**, keeps the six outlines it traces and constructs the other twenty capitals. Use the result as an editable SVG wordmark or download an installable TrueType display font. The engine is written in [Blood](https://blood-lang.org/) (blood-lang) and runs offline as WebAssembly.

[Download Fontur 0.2 (ZIP)](https://raw.githubusercontent.com/mikkelkrogsholm/fontur/refs/heads/develop/0.2/docs/Fontur.zip) · [Inspect the SVG alphabet](docs/alphabet.svg)

![Display, Slab and Relay, each with six original capitals in charcoal and twenty new ones in orange.](docs/alphabet.svg)

The three example fonts are available as TrueType downloads. Try [Display](https://raw.githubusercontent.com/mikkelkrogsholm/fontur/refs/heads/develop/0.2/docs/Fontur-Display.ttf), [Slab](https://raw.githubusercontent.com/mikkelkrogsholm/fontur/refs/heads/develop/0.2/docs/Fontur-Slab.ttf) or [Relay](https://raw.githubusercontent.com/mikkelkrogsholm/fontur/refs/heads/develop/0.2/docs/Fontur-Relay.ttf).

## Try it

Unzip the download and open **Fontur.html** in a browser. The app fits in one file. Your images stay on your device.

1. Type **JAZZ CLUB** in the preview. Only the U appears in the source drawing.
2. Switch from **Kontur Display** to **Kontur Slab**. Look at the top of the J. Open **Outlines** to inspect the curves and points.
3. Adjust the width, middle arm, crossbar height and spacing. **Save SVG** exports your preview as colored paths. **Export TTF** saves the entire active alphabet as a single-color font, including letters outside the preview.

![Fontur showing the FONTUR wordmark and the full alphabet in its offline editor.](docs/fontur.png)

## Fontur drew its own F

None of the original drawings contains an F. Fontur borrows the upright from the K and the end of the crossbar from the T. Look for the cut on the first F, the little serifs on the second and the square ends on the third.

![Three original KONTUR drawings next to the FONTUR wordmarks built from their strokes.](docs/specimen.svg)

The app uses the first F as its icon. All three source drawings live in [examples](examples/). The [browser test](tests/browser.cjs) checks that the icon and the exported F share the same outline.

## Bring your own letters

Open, paste or drop a PNG, JPEG, WebP or SVG. Use a single horizontal row of upright capitals with clear space between them. Dark ink on white or transparent paper works best. For a reversed sign, switch on **Light lettering on dark paper**.

Type one label per shape, left to right. Fontur accepts **A–Z, Æ, Ø, Å and 0–9**. A dash skips a shape. When a letter repeats, the first drawing wins. SVG input is rasterized before tracing.

- For the full set, draw **KONTUR**. An O with a clear hole supplies the curves. A T supplies the top bar. A straight upright supplies stem width and evidence of serifs.
- If a suggested letter feels wrong, include your own drawing in the row. For example, label the seven shapes **KONTURS** to supply the S. Your version takes priority.
- For a smaller set, turn off **Expand A–Z**. With a T and a straight K, H, E, L, N or R, choose any combination of **F, E, L, I and H**.

**Scope of 0.2.0** · Designed for upright display capitals. The rules make one proposal for each missing shape. Script, touching letters and multiline photos need preparation. Lowercase keys share the uppercase drawings. Supply Æ, Ø, Å and digits yourself. There are no punctuation recipes, weight or italic families, pair kerning or hinting yet. Bearings are uniform. A fixed-width source can produce proportional advances.

## How well does it work?

We hid twenty capitals in each of five typefaces and gave Fontur six drawings. The tests compared each reconstructed shape with the corresponding hidden letter, counting missing letters as zero. They also compared the five letters available in both versions separately.

| Five-design mean | 0.1.0 | 0.2.0 |
| --- | ---: | ---: |
| Distinct capitals per font | 11 | 26 |
| Overlap across 20 hidden letters | 18.28% | 73.11% |
| Overlap on the same five letters (F, E, L, I, H) | 73.12% | 84.42% |
| Traced input overlap | 98.20% | 98.20% |
| Outline points | 252 | 568 |
| Font size in bytes | 2,512 | 3,414 |
| SVG size in bytes for all available letters | 2,708 | 6,470 |

On ten additional designs, the hidden-letter score averaged **68.59%**. All ten produced 26 distinct capitals. The lightest face was the hardest, especially its J. The percentages measure how much ink overlaps after aligning each letter. A legible new drawing can still score poorly if its proportions differ.

[Measurements for every trial](docs/0.2/measurements.md) · [Design decisions and limitations](docs/0.2/trials.md) · [Independent test](docs/0.2/validation.md)

## Inside the Blood engine

Fontur is a sister project to [Kontur](https://github.com/mikkelkrogsholm/kontur), an image tracer built with Blood. Fontur has its own tracing path for monochrome type. It fits quadratic curves directly, so the SVG and font can use the same points.

| Source | What it does |
| --- | --- |
| [trace.blood](trace.blood) | Separates letters, follows boundaries and counters, and fits quadratic Bézier curves. |
| [lettering.blood](lettering.blood) | Measures stroke widths, proportions, terminals and the shoulder of O. Prioritizes supplied outlines and assembles the alphabet. |
| [angular.blood](angular.blood) | Intersects diagonal strokes and builds A, M, V, W, X, Y and Z. |
| [round.blood](round.blood), [oval.blood](oval.blood), [open.blood](open.blood) | Build B, C, D, G, J, P, Q and S using quadratic curves. |
| [truetype.blood](truetype.blood) | Writes TrueType glyphs, character maps, metrics, names and table checksums. |
| [web](web/) | JavaScript handles image decoding, the WebAssembly interface, interactive previews, SVG serialization and downloads. |

The Blood module has no host imports. There is no font library or server in the export path. The file writer follows the OpenType specifications for [font tables](https://learn.microsoft.com/en-us/typography/opentype/spec/otff), [outlines](https://learn.microsoft.com/en-us/typography/opentype/spec/glyf), [character mapping](https://learn.microsoft.com/en-us/typography/opentype/spec/cmap) and [metrics](https://learn.microsoft.com/en-us/typography/opentype/spec/os2).

## Build and test

Use Blood 0.0.25, a WebAssembly linker and Node.js. The build looks for `wasm-ld` and also checks the Rust toolchain. Set `BLOOD_WASM_LD` to specify another path.

```sh
./build.sh
```

This checks, tests and lints the Blood package and builds **Fontur.html**. Run `./package-offline.sh` with the `zip` command installed to refresh the offline download. The browser tests and measurements use Playwright.

```sh
npm ci
npx playwright-core install chromium firefox webkit
npm test
```

The browser tests load the offline app in Chromium, Firefox and WebKit. They check all three example alphabets, manual controls, an independent **HT** drawing and a raster **ÆØÅ** sample. Each exported font is loaded into the browser and rendered against the matching SVG. The test compares the two alpha masks and checks the font checksums.

Run `node tests/browser.cjs chromium --assets` to regenerate the README specimens, screenshot and example downloads from the app. For the five-design benchmark and independent checks, see [Reproducing the tests](docs/0.2/validation.md).
