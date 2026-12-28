# Contextual alternates

`trueType(base, family, alternates)` accepts the existing `Int32Array` glyph packet and an optional flat `Int32Array` of alternate drawing records. Omit `alternates` or pass an empty array of that type to reproduce the original TTF bytes. Each alternate uses the code point of its base drawing. Its position among that letter’s records sets its form number, even when records for different letters are interleaved.

Each of `A–Z ÆØÅ a–z æøå` can have up to five extra forms, for a total of 290 in Full Latin. Compact fonts use their existing uppercase records for both cases. Every alternate must reference a base record, have a valid outline and have a point and flag sequence distinct from the base and other forms of the letter. Blood checks the packets before adding substitutions. Each packet can contain up to 1,200,000 integers.

`selectContextForms(base, alternates, text)` returns a `Uint8Array` with one result per Unicode code point in the supplied text. Index 0 chooses the base drawing and indices 1–5 choose alternate drawings in packet order. The preview should use each chosen drawing’s advance. Supply left-to-right Latin text in NFC for parity with normal Latin shaping. The API selects forms directly from the code points supplied.

Identical consecutive glyphs cycle through the available forms and back to the base. Their run starts at the base unless a word rule selects the initial form. Elsewhere, after `A`, `E`, `I`, `O` or `U` in either case, a letter with alternates starts at form 1, 2, 3, 4 or 5 respectively. That number wraps to the available range. The preceding vowel can itself be substituted. In compact fonts a change in case shares the same glyph and continues a run.

Across a single space or a mapped nonbreaking space, the next word’s first letter with alternates advances from the form of the previous word’s first letter with alternates. The result wraps through the forms available for the new letter, including the base. The previous word can contain up to ten consecutive Latin letters, and the next word can begin with up to three letters that have no alternates. Punctuation splits letter spans, and multiple consecutive spaces restart the sequence.

The TTF stores alternates as unencoded glyphs, with their own advances and unchanged base `cmap` entries and outlines. A GSUB `calt` feature is available under `latn` and `DFLT`. Shapers that enable `calt` select the forms automatically. Setting `calt=0` displays the base forms.

Run `node tests/context.cjs` after `./build.sh` to compare fontTools inspection and actual HarfBuzz shaping against Blood preview. The test uses Python with fontTools and a local `libharfbuzz`. To test the five benchmark fonts as well, run `node tests/latin.cjs build/06/03` and then `node tests/context.cjs build/06/03/context build/06/03`. The benchmark pass verifies exact disabled exports and adds Narrow and Wide proposals to all 58 letters of each face.
