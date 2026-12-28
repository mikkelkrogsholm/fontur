# Fontur

**Draw KONTUR. Type BLÅBÆR 29,95.** The only letter they share is R. Fontur measures your six capitals and uses their strokes and curves to draw the rest, including the ring on Å, the shared stem of Æ and the digits in the price.

Export an SVG wordmark or an installable TrueType display font with **46 characters plus space**. The engine is written in [Blood](https://blood-lang.org/) (blood-lang) and runs offline as WebAssembly.

## Review letters in the 0.4 workshop

From this checkout, open **Fontur.html** or extract **docs/Fontur.zip** and open the HTML inside. Both run offline. The public site still serves 0.3.

1. Choose **Kontur Display** and open **Review letters**. Select **T** in the glyph grid and click **Lock drawing**. Its outline and advance stay fixed as you adjust settings. Fontur protects supplied drawings such as T from proposals. To change one, supply a new source drawing.
2. Select **H** and click **HIMMEL**. Choose **Pen**, then try **Pen pressure**, **Mirror strokes** and **Cross strokes**. The word preview uses the proposal at every H. Click **NORDHAVET** to check it alongside the locked T. Pen is available only for generated A, H and V. **Narrow** and **Wide** also work on other generated glyphs.
3. Click **Discard** to return to the current drawing, or **Accept** to use the proposal throughout the workshop and in exports. Try another proposal and discard it to see the last accepted drawing again. **Revert to original** restores the drawing generated at the current settings. Unlock a revised drawing before reverting it.
4. Click **Save project** after accepting or discarding the draft. The local **.fontur** file keeps the active source, tracing sample, settings, preview and review decisions, including locks. Click **Open project** to resume. Save again after making changes. There is no automatic save.

Unedited exports match 0.3. Accepted revisions to Ink export under the name **Fontur Ink Workshop**. The library keeps the original **Fontur Ink**. Generated figures share one advance by default. **Wide** can extend the advance of a revised letter or digit and break tabular spacing. Lowercase input reuses the uppercase drawings, including æ, ø and å. Version 2 projects have a 24 MiB limit that includes the embedded upload and tracing sample.

[0.4 trials](docs/0.4/trials.md) · [0.4 validation](docs/0.4/validation.md)

[Open the font library](https://mikkelkrogsholm.github.io/fontur/) · [Open the public 0.3 workshop](https://mikkelkrogsholm.github.io/fontur/Fontur.html) · [Download the public 0.3 workshop (ZIP)](https://mikkelkrogsholm.github.io/fontur/Fontur.zip)

![BLÅBÆR 29,95, SØNDAG 10:30 and HEJ@FONTUR.DK. The dark letters come from the six drawings. Fontur made the orange ones.](docs/phrases.svg)

## Font library

Type once to proof all four faces. The specimens accept up to 48 characters from A–Z, Æ Ø Å, 0–9, `. , : - ! ? @` and space. Lowercase keys select capitals. The workshop links carry the selected face and proof text in the URL fragment.

[Download all four fonts (ZIP)](https://mikkelkrogsholm.github.io/fontur/Fontur-Fonts.zip) · [Ink TTF](https://mikkelkrogsholm.github.io/fontur/Fontur-Ink.ttf) · [Display TTF](https://mikkelkrogsholm.github.io/fontur/Fontur-Display.ttf) · [Slab TTF](https://mikkelkrogsholm.github.io/fontur/Fontur-Slab.ttf) · [Relay TTF](https://mikkelkrogsholm.github.io/fontur/Fontur-Relay.ttf)

Ink combines five traced source shapes with 41 glyphs made from hand-authored Blood stroke plans. It uses a fixed drawing for each letter. The construction study shows the H and T that emerged from proofing words and follows the symmetry beneath the uneven ink edges. Display, Slab and Relay are editable examples based on three drawings of **KONTUR**.

![Fontur Ink construction study showing symmetry guides on A, H, T, V and W above NORDHAVET.](docs/Symmetry.svg)

## Try it

Open the workshop online or unzip the offline download and open **Fontur.html**. The app fits in one file. Your images stay on your device.

1. Choose a **Font example**. Use **Try a phrase** to load **BLÅBÆR 29,95**, or type directly in **Preview text**. Try **SØNDAG 10:30** to see Ø and the tabular figures.
2. Switch from **Kontur Display** to **Kontur Slab**. Compare the base of the 1 and the shape of the 0. Open **Outlines** to inspect the curves and points.
3. For an editable example, adjust **Letter width**, **Middle arm**, **Crossbar height** and **Letter spacing**. To override the suggested S with your own drawing, include it after KONTUR, use **Open image** and enter **KONTURS** in **Source letters**.
4. Proof whole words. **Save SVG** exports the preview as paths. **Export TTF** saves the entire active alphabet, including characters outside the preview.

![Fontur showing the FONTUR wordmark and the Danish alphabet in its offline editor.](docs/fontur.png)

## Fontur drew its own F

None of the original drawings contains an F. Fontur borrows the upright from the K and the end of the crossbar from the T. Look for the cut on the first F, the little serifs on the second and the square ends on the third.

![Three original KONTUR drawings next to the FONTUR wordmarks built from their strokes.](docs/specimen.svg)

The app uses the first F as its icon. All three source drawings live in [examples](examples/). The [browser test](tests/browser.cjs) checks that the icon and the exported F share the same outline.

## Bring your own letters

Open, paste or drop a PNG, JPEG, WebP or SVG. Use a single horizontal row of upright capitals with clear space between them. Dark ink on white or transparent paper works best. For a reversed sign, switch on **Light lettering on dark paper**.

Type one label per shape, left to right. Fontur accepts **A–Z, Æ, Ø, Å and 0–9**. A dash skips a shape. When a letter repeats, the first drawing wins. SVG input is rasterized before tracing.

- For the full set, draw **KONTUR**. An O with a clear hole supplies the curves. A T supplies the top bar. A straight upright supplies stem width and evidence of serifs.
- If a suggested letter feels wrong, include your own drawing in the row. For example, label nine drawings **KONTURSÆ8** to replace the suggested S, Æ and 8. Your versions keep their own shapes and advances.
- Use the **Æ Ø Å**, **0–9** and **Signs** switches to choose which groups to add to A–Z. For a smaller set, turn off **Expand set**. With a T and a straight K, H, E, L, N or R, choose any combination of **F, E, L, I and H**.

![The actual 46 exported characters from each of the three drawings.](docs/alphabet.svg)

Fontur makes one upright display cut per drawing and generates seven signs, `.` `,` `:` `-` `!` `?` `@`. Separate lowercase forms, additional Latin accents, weight and italic families, pair kerning and hinting are still open. Touching letters, connected scripts and multiline photos need preparation.

## What changed in 0.3?

We gave both versions the same six drawings from each of five reference fonts. Every existing A–Z path and advance stayed identical. The new characters are design proposals. For instance, Ø borrows the actual O, while @ has to be designed from stroke measurements alone.

| Mean across the five designs | 0.2.0 | 0.3.0 |
| --- | ---: | ---: |
| Distinct characters from KONTUR | 26 | 46 |
| Overlap with the six drawings | 98.20% | 98.20% |
| Overlap with the other 20 A–Z letters | 73.11% | 73.11% |
| Overlap with Æ, Ø and Å | — | 69.56% |
| Overlap with the ten digits | — | 64.36% |
| Overlap with the seven signs | — | 68.05% |
| Outline points | 568 | 1,123 |
| Font size in bytes | 3,414 | 5,533 |
| SVG size in bytes for all available characters | 6,470 | 13,187 |

Across the five original designs, overlap for the 20 new characters averaged **66.43%**. On five additional font files, the average was **63.73%**. All ten produced 46 distinct paths. Overlap measures shared ink relative to total ink. A wider or lighter drawing can be perfectly readable and still score poorly. The export tests separately measure how closely the downloaded font reproduces the SVG.

[All 19 trials](docs/0.3/measurements.md) · [Design decisions](docs/0.3/trials.md) · [Independent test](docs/0.3/validation.md) · [0.2 experiments](docs/0.2/trials.md)

## Inside the Blood engine

Fontur is a sister project to [Kontur](https://github.com/mikkelkrogsholm/kontur), an image tracer built with Blood. Fontur has its own tracing path for monochrome type. It fits quadratic curves directly, so the SVG and font can use the same points.

| Source | What it does |
| --- | --- |
| [trace.blood](trace.blood) | Separates letters, follows boundaries and counters, and fits quadratic Bézier curves. |
| [lettering.blood](lettering.blood) | Measures stroke widths, proportions, terminals and the shoulder of O. Prioritizes supplied outlines and assembles the alphabet. |
| [angular.blood](angular.blood) | Intersects diagonal strokes and builds A, M, V, W, X, Y and Z. |
| [round.blood](round.blood), [oval.blood](oval.blood), [open.blood](open.blood) | Build B, C, D, G, J, P, Q and S using quadratic curves. |
| [danish.blood](danish.blood) | Joins the A and E, adds a ring to A and draws a diagonal across the supplied O. |
| [numbers.blood](numbers.blood), [open_figures.blood](open_figures.blood) | Build all ten digits on one tabular grid. |
| [marks.blood](marks.blood) | Draws punctuation and the open spiral of the at sign. |
| [truetype.blood](truetype.blood) | Writes TrueType glyphs, character maps, metrics, names and table checksums. |
| [web](web/) | JavaScript handles image decoding, the WebAssembly interface, interactive previews, SVG serialization and downloads. |

The Blood module has no host imports. There is no font library or server in the export path. The file writer follows the OpenType specifications for [font tables](https://learn.microsoft.com/en-us/typography/opentype/spec/otff), [outlines](https://learn.microsoft.com/en-us/typography/opentype/spec/glyf), [character mapping](https://learn.microsoft.com/en-us/typography/opentype/spec/cmap) and [metrics](https://learn.microsoft.com/en-us/typography/opentype/spec/os2).

## Build and test

Use Blood 0.0.25, a WebAssembly linker and Node.js. The build looks for `wasm-ld` and also checks the Rust toolchain. Set `BLOOD_WASM_LD` to specify another path.

```sh
./build.sh
```

This checks, tests and lints the Blood package and builds **Fontur.html**. Run `./package-offline.sh` with the `zip` command installed to refresh both the offline workshop and the four-font ZIP. The browser tests and measurements use Playwright.

```sh
npm ci
npx playwright-core install chromium firefox webkit
npm test
```

The browser tests load the offline app in Chromium, Firefox and WebKit. They check all four example fonts, all character groups, example phrases, manual controls, an independent **HT** drawing and a raster **ÆØÅ** sample. Each exported font is loaded into the browser and rendered against the matching SVG. The test compares the two alpha masks and checks the font checksums.

Run `node tests/browser.cjs chromium --assets` to regenerate the README specimens, screenshot and example downloads from the app. For the five-design benchmark and independent checks, see [Reproducing the tests](docs/0.4/validation.md#reproducing-the-tests).

## Maintain the library

The static catalogue lives in `docs/index.html`, `docs/library.css` and `docs/library.js`. It loads the same four `docs/Fontur-*.ttf` files that visitors download. Refresh the ZIPs after updating the standalone workshop or a font. The GitHub Pages workflow on `main` uses `stage-site.sh` to publish the public assets and the root workshop file.

```sh
./stage-site.sh
python3 -m http.server 8000 --directory build/site
```

Open [the local library](http://localhost:8000/fontur/). From another terminal, run the focused Playwright test against the staged files. It starts and stops its own local HTTP server under `/fontur/`.

```sh
node tests/library.cjs chromium firefox webkit
```
