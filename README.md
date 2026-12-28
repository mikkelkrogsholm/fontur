# Fontur

**Draw a word. Make a font.** Fontur turns a single row of lettering into a TrueType font and an editable SVG wordmark. The engine is written in [Blood](https://blood-lang.org/) (blood-lang) and runs as WebAssembly in your browser.

[Download Fontur (ZIP)](https://github.com/mikkelkrogsholm/fontur/raw/refs/heads/main/docs/Fontur.zip) · [Get the sample font](https://github.com/mikkelkrogsholm/fontur/raw/refs/heads/main/docs/Fontur-Display.ttf) · [Inspect the SVG](docs/fontur.svg)

## Fontur drew its own F

The three drawings on the left all spell **KONTUR**. None contains an F. Fontur borrows the upright from the K and the end of the crossbar from the T. Look at the cut on the first F, the little serifs on the second and the square ends on the third.

![Three original KONTUR drawings next to the FONTUR wordmarks built from their strokes. The new F appears in orange.](docs/specimen.svg)

The app uses the first F as its icon. All three source drawings live in [examples](examples/). The [browser test](tests/browser.cjs) exports each result from the working app and checks that the icon and the exported F share the same outline.

## Try it

Unzip the download and open **Fontur.html** in a browser. The app fits in one file and works offline. Your images stay on your device.

1. Switch from **Kontur Display** to **Kontur Slab**. Open **Outlines** to see how the curves change.
2. Select **E**, **L** and **H** under **Construct letters**. Type **HELLO** in the preview. Only the O came from the original drawing.
3. Adjust the middle arm, crossbar height and spacing. **Save SVG** exports the current word. **Export TTF** saves the entire active glyph set, including letters outside the preview.

![Fontur showing the generated orange F, five traced letters and the controls for building a typeface.](docs/fontur.png)

## Bring your own letters

Open, paste or drop a PNG, JPEG, WebP or SVG. Use a single horizontal row of upright capitals with clear space between them. Dark ink on white or transparent paper works best. For a reversed sign, switch on **Light lettering on dark paper**.

Type one label per shape, left to right. Fontur supports **A–Z, Æ, Ø, Å and 0–9**. A dash skips a shape. When a letter repeats, the first drawing wins. SVG input is rasterized before tracing.

For a new **F, E, L, I or H**, include a **T** and a straight **K, H, E, L, N or R**. Fontur keeps letters you drew yourself. The suggestions use measured strokes and fixed construction rules. You can turn each one off.

**Version 0.1.0** is for small display fonts. Lowercase keys share the uppercase drawings. It has uniform side bearings, with no pair kerning or hinting yet. Connected script, overlapping letters and multiline photos need preparation. Fontur cannot infer a complete alphabet from a logo.

## Inside the Blood engine

Fontur is a sister project to [Kontur](https://github.com/mikkelkrogsholm/kontur), an image tracer built with Blood. Fontur has its own tracing path for monochrome type. It fits quadratic curves directly, so the SVG and font can use the same points.

| Source | What it does |
| --- | --- |
| [trace.blood](trace.blood) | Separates letters, follows boundaries and counters, and fits quadratic Bézier curves. |
| [lettering.blood](lettering.blood) | Measures stems and bars, constructs missing forms, and assigns advances. |
| [truetype.blood](truetype.blood) | Writes TrueType glyphs, character maps, metrics, names and table checksums. |
| [web](web/) | JavaScript handles image decoding, the WebAssembly interface, interactive previews, SVG serialization and downloads. |

The Blood module has no host imports. There is no font library or server in the export path. The file writer follows the OpenType specifications for [font tables](https://learn.microsoft.com/en-us/typography/opentype/spec/otff), [outlines](https://learn.microsoft.com/en-us/typography/opentype/spec/glyf), [character mapping](https://learn.microsoft.com/en-us/typography/opentype/spec/cmap) and [metrics](https://learn.microsoft.com/en-us/typography/opentype/spec/os2).

## Build and test

Use Blood 0.0.25, a WebAssembly linker and Node.js. The build looks for `wasm-ld` and also checks the Rust toolchain. Set `BLOOD_WASM_LD` to specify another path.

```sh
./build.sh
```

This checks, tests and lints the Blood package and builds **Fontur.html**. Run `./package-offline.sh` with the `zip` command installed to refresh the offline download. Only the browser tests need npm dependencies.

```sh
npm ci
npx playwright-core install chromium firefox webkit
npm test
```

The browser tests load the offline app in Chromium, Firefox and WebKit. They check three wordmarks, an independent **HT** drawing and a raster **ÆØÅ** sample. Each exported font is loaded into the browser and rendered against the matching SVG. The test compares the two alpha masks and checks the font checksums. This measures export consistency. Choosing a good letterform still takes an eye.

Run `node tests/browser.cjs chromium --assets` to regenerate the README specimens, screenshot and example downloads from the app.
