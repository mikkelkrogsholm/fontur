# Fontur

**Draw KONTUR. Type København.** Fontur measures your six capitals and uses their strokes and curves to draw the rest, from the diagonal in ø and the ring on å to the digits in **Blåbærgrød – 29,95 €**.

Proof your lettering in the browser, then save an SVG wordmark or an installable TrueType display font. The [Blood](https://blood-lang.org/) (blood-lang) engine runs as WebAssembly inside one offline HTML file.

*[Local 0.6 development preview](docs/0.6/trials.md)* · Contextual alternates and local artwork import in this checkout.

## Try the 0.5 workshop

[Open the 0.5 workshop](https://mikkelkrogsholm.github.io/fontur/Fontur.html) · [Download the offline workshop (ZIP)](https://mikkelkrogsholm.github.io/fontur/Fontur.zip) · [Browse the font library](https://mikkelkrogsholm.github.io/fontur/)

For offline use, extract the ZIP and open `Fontur.html`. Images and projects stay on your device.

1. Choose **Kontur Display** and type **København** or pick **Blåbærgrød – 29,95 €** under **Try a phrase**. Switch to **Kontur Slab** to see how the same characters change with the source drawing.
2. With **Full Latin** active, choose **Lowercase** in the glyph grid or search for a character or Unicode code such as `U+00E5`. **Outlines** shows the curves and points.
3. Adjust **Letter width**, **Middle arm**, **Crossbar height** or **Letter spacing** on an editable example. **Save SVG** exports the current proof as paths. **Export TTF** saves the active repertoire, including glyphs outside the preview.

![Fontur 0.5 proofing København in Kontur Display with the Lowercase glyph category open.](docs/0.5/workshop.png)

Full Latin is active by default on a fresh workshop when all 46 base glyphs are available. Turn it off to use the original repertoire of 46 drawings plus space, with lowercase keys using the capital outlines. Existing library links open the original mode and pass the face and proof text in the URL fragment.

![BLÅBÆR 29,95, SØNDAG 10:30 and HEJ@FONTUR.DK. The dark letters come from the six drawings. Fontur made the orange ones.](docs/phrases.svg)

## Review drawings and save projects

1. Open **Review glyphs** in Full Latin or **Review letters** in the original mode. Select **T** and click **Lock drawing** to keep its outline and advance fixed as settings change. Supplied outlines are protected from proposals. Upload a new source drawing to replace one.
2. Select **H**, click **HIMMEL**, then try **Pen**, **Pen pressure**, **Mirror strokes** and **Cross strokes**. Pen applies to generated A, H and V. **Narrow** and **Wide** also work on eligible generated lowercase, accented glyphs and symbols. The proof shows the proposal at every occurrence of the selected glyph.
3. Click **Accept** to use the proposal throughout the workshop and in exports, or **Discard** to return to the last accepted drawing. **Revert to original** restores the drawing generated at the current settings. Unlock a revision before reverting it.
4. Click **Save project** to keep the source, tracing sample, settings, preview and review decisions in a local `.fontur` file. Use **Open project** to resume and save again after making changes. The project size limit is 24 MiB, including the upload and sample.

Version 1 and 2 projects open in the original mode. Version 1 traces the source in the receiving browser and saves the resulting sample on the next save. Version 2 restores its saved sample. Enable Full Latin and save to upgrade either to version 3. Version 3 keeps decisions for expanded glyphs even when Full Latin is off or unavailable. Saves confined to the original repertoire remain version 2 where compatible.

The original-mode defaults reproduce 0.3 and 0.4. The figures share an advance by default. **Wide** can extend an individual advance and break tabular spacing.

## Font library

Type once to proof all four faces. The specimens accept up to 48 characters from A–Z, Æ Ø Å, 0–9, `. , : - ! ? @` and space. Lowercase keys select capitals. The downloads contain the four original faces. The workshop links carry the selected face and proof text in the URL fragment. In the workshop, enable Full Latin to export 350 characters with distinct lowercase letters.

[Download all four fonts (ZIP)](https://mikkelkrogsholm.github.io/fontur/Fontur-Fonts.zip) · [Ink TTF](https://mikkelkrogsholm.github.io/fontur/Fontur-Ink.ttf) · [Display TTF](https://mikkelkrogsholm.github.io/fontur/Fontur-Display.ttf) · [Slab TTF](https://mikkelkrogsholm.github.io/fontur/Fontur-Slab.ttf) · [Relay TTF](https://mikkelkrogsholm.github.io/fontur/Fontur-Relay.ttf)

The public Ink face combines five traced source shapes with 41 glyphs made from hand-authored Blood stroke plans. The 0.5 workshop offers **Fontur Ink Latin** with Full Latin enabled and adds **Workshop** to the family name after accepted revisions. The construction study shows the H and T that emerged from proofing words and follows the symmetry beneath the uneven ink edges. Display, Slab and Relay are editable examples based on three drawings of **KONTUR**.

![Fontur Ink construction study showing symmetry guides on A, H, T, V and W above NORDHAVET.](docs/Symmetry.svg)

## Fontur drew its own F

None of the original drawings contains an F. Fontur borrows the upright from the K and the end of the crossbar from the T. Look for the cut on the first F, the little serifs on the second and the square ends on the third.

![Three original KONTUR drawings next to the FONTUR wordmarks built from their strokes.](docs/specimen.svg)

The app uses the first F as its icon. All three source drawings live in [examples](examples/). The [browser test](tests/browser.cjs) checks that the icon and the exported F share the same outline.

## Bring your own letters

Open, paste or drop a PNG, JPEG, WebP or SVG. Use a single horizontal row of upright capitals with clear space between them. Dark ink on white or transparent paper works best. For a reversed sign, switch on **Light lettering on dark paper**.

Type one label per shape, left to right. Fontur accepts **A–Z, Æ, Ø, Å and 0–9**. A dash skips a shape. When a letter repeats, the first drawing wins. SVG input is rasterized before tracing.

- To generate all 46 base glyphs and enable Full Latin, draw **KONTUR** with the default build settings. An O with a clear hole supplies the curves. A T supplies the top bar. A straight upright supplies stem width and evidence of serifs.
- If a suggested letter feels wrong, include your own drawing in the row. For example, label nine drawings **KONTURSÆ8** to replace the suggested S, Æ and 8. Your versions keep their own shapes and advances.
- Use the **Æ Ø Å**, **0–9** and **Signs** switches to choose which groups to add to A–Z. For a smaller set, turn off **Expand set**. With a T and a straight K, H, E, L, N or R, choose any combination of **F, E, L, I and H**.

![The actual 46 exported characters from each of the three drawings.](docs/alphabet.svg)

## Full Latin coverage

Full Latin covers a defined 350-code-point European Latin subset. It includes U+0020–U+007E (printable ASCII), U+00A0–U+00FF (printable Latin-1), U+0100–U+017F (Latin Extended-A) and `ȘșȚțẞ–—‘’‚“”„•…‹›€−∞≠≤≥≈√™‰†‡←→`. There are 348 distinct drawings and two blank mappings, space and nonbreaking space, that share one glyph. The original 46 outlines and advances are preserved when Full Latin is enabled.

Characters outside that subset include `ư` and `ờ`. The workshop normalizes its preview text to NFC, and the font maps the supported precomposed accented forms. Some marks, including cedillas and ogoneks, sit below the base with a visible gap. Mono-like inputs can give more even advances without enforcing a fixed cell. Fontur makes one upright display cut per source. Weight and italic families, pair kerning and hinting are outside the current scope. Touching letters, connected scripts and multiline photos need preparation.

[0.5 trials](docs/0.5/trials.md) · [0.5 validation](docs/0.5/validation.md) · [0.4 workshop trials](docs/0.4/trials.md) · [0.4 project validation](docs/0.4/validation.md)

## What changed in 0.3?

We gave both versions the same six drawings from each of five reference fonts. Every existing A–Z path and advance stayed identical. The 0.3 additions are design proposals. For instance, Ø borrows the actual O, while @ has to be designed from stroke measurements alone.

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

Across the five original designs, overlap for the 20 new characters averaged **66.43%**. On five additional font files, the average was **63.73%**. All ten produced 46 distinct paths. Overlap measures shared ink relative to total ink. Differences in width or stroke weight can lower this score even when a drawing is readable. Separate export tests measure how closely the downloaded font reproduces the SVG.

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
| [latin.blood](latin.blood), [latin_accents.blood](latin_accents.blood), [latin_symbols.blood](latin_symbols.blood) | Infer lowercase proportions from the base outlines and add accents and symbols. |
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

The browser suite loads the offline app in Chromium, Firefox and WebKit. It checks the original character groups and four example faces, renders the exported fonts against matching SVGs and verifies font checksums. The Full Latin checks cover Unicode mappings, contour validity, settings extremes, offline export and byte-exact project handoff across browsers. See [the reproduction commands](docs/0.5/validation.md#reproducing-the-tests) for the development and independent benchmarks.

Run `node tests/browser.cjs chromium --assets` when refreshing the original-mode specimen assets and example downloads.

## Maintain the library

The public catalogue lives in `docs/index.html`, `docs/library.css` and `docs/library.js`. It loads the same four `docs/Fontur-*.ttf` files that visitors download. Refresh the ZIPs after updating the standalone workshop or a font. The GitHub Pages workflow on `main` uses `stage-site.sh` to publish the public assets and the root workshop file.

```sh
./stage-site.sh
python3 -m http.server 8000 --directory build/site
```

Open [the local library](http://localhost:8000/fontur/). From another terminal, run the focused Playwright test against the staged files. It starts and stops its own local HTTP server under `/fontur/`.

```sh
node tests/library.cjs chromium firefox webkit
```
