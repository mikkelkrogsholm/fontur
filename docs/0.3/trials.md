# Fontur 0.3 trials

## Goal

Generate a usable Danish display alphabet with the ten digits and seven common marks from KONTUR. Retain the supplied letters and all 26 capitals of [0.2.0](https://github.com/mikkelkrogsholm/fontur/tree/8b1c733). The target is 46 distinct paths, matching TrueType and SVG output, plus space and uppercase aliases for lowercase keys. Prove that a supplied letter or digit takes precedence. Work on develop/0.3, leaving main, develop/0.2 and Pages alone.

The lead handles integration and QA. One developer works in a separate checkout on a bounded change. Measure every candidate on the [same five files](../../tests/designs/five.json). Stop on success, a blocker or 20 measured trials. Use the [new five validation files](../../tests/designs/validation-03.json) once the design is settled.

## Measurement

Run ./build.sh and node tests/measure.cjs build/03/NN --extended. The generator gets only the six KONTUR images, labels and settings. The test draws the other characters after export. A–Z keeps the 0.2 scoring method. The additions use T as a shared scale reference with a common baseline, keeping the ring of Å and the tails of punctuation at their natural height. Each character is centered horizontally. Scores are alpha intersection over union in percent. Missing characters contribute zero. Inspect the two local comparison sheets alongside the scores. Export overlap compares the paths with the browser's rendering of the TTF. Point counts include controls. File sizes cover all available characters. All fixture fonts and their derived images stay local.

### 00 · Frozen 0.2.0

**Reference** [Five designs](00.json) each provide 26 distinct capitals. All original 0.2 measurements were reproduced apart from runtime. None of the 20 extra shapes is generated from KONTUR in this version. The additional output mask bits are ignored by 0.2.

### 01 · Make Å from the current A and slash the supplied O

**Keep** All five fonts gain both letters, retaining the 26 existing paths and advances. Ø scores 76.58–81.95% and has two open counters. Å scores 56.20–73.46%. The ring looks light, especially above Slab and Mono. It needs more weight at small sizes. [Five design measurements](01.json)

### 02 · Share the A and E stem in Æ

**Keep** All five now have 29 distinct letters. The E arms remain separate, even in heavy cuts. The A counter is small in Heavy. Æ scores 46.94–68.78%, adding 15 to 33 points per font. The old alphabet is unchanged. [Five design measurements](02.json)

### 03 · Give the ring on Å optical weight

**Keep** The ring reads more clearly above the A in each sample including the square Relay. All five Å scores rise by 0.38–1.78 percentage points. The TTF costs no more bytes or points and the counter remains open. [Five design measurements](03.json)

### 04 · Balance the Ø stroke against the horizontal weight

**Keep** The stroke is better separated from the bowl in Slab and Serif. Four Ø scores improve, led by Slab at +7.23 points. Heavy gives back 0.58. The Danish mean rises from 67.34% to 68.21%, adding an average of 1.4 points and 4.8 TTF bytes. [Five design measurements](04.json)

### 05 · Share the dot and support true descenders

**Keep** Period, comma, colon, hyphen and exclamation mark add 72 points per font. The comma descends below the baseline in both exports. All 81 sample settings passed. At 112 px the Narrow export average fell to 94.31%. Shifting the origin to a whole pixel changed it to 95.41% with identical files. A separate 448 px comparison scored 99.86% and confirmed even the Narrow comma at 99.81%. From here on, keep the 112 px metric and flag low matches for review. Also require ≥99% mean and ≥98% per shape at 448 px. All original scores were reproduced before adding this check. Mono could use squarer, smaller dots. [Five design measurements](05.json)

### 06 · Draw a question mark from the bowl and stem measurements

**Keep** The softened terminal, tapered neck and matching dot read clearly in “HVAD SÅ?” across the original samples. The five question marks score 44.74–67.82%, adding 34 points and 116 TTF bytes each. A–Z stays identical. The low-resolution Narrow alert is unchanged in cause and the 448 px check passes. [Five design measurements](06.json)

### 07 · Make an open spiral with a joined a for the at sign

**Keep** All three example addresses render an unbroken outer stroke and an open inner counter. The sign adds 59 points per font. The five scores of 31.35–40.43% suggest the spiral sits too high and wide in the heavier faces. Narrow still passes the independent large rendering. [Five design measurements](07.json)

### 08 · Lower the spiral and limit its expansion

**Keep** The a now sits close to the middle of the colon. The five-design comparison for @ improves in Heavy (+9.11), Narrow (+18.67) and Slab (+27.38), at a cost in Serif (−2.60) and Mono (−6.18). Mean overlap of the seven marks rises to 62.94% with the same point count. The new bottom of −161 fits both exports. [Five design measurements](08.json)

### 09 · Open the triangular counter of Æ

**Keep** Separating the two crossbars leaves more air in “BLÅBÆR”, particularly in the heaviest example. Æ gains 5.01, 9.18 and 8.87 points in Heavy, Serif and Mono. It loses 0.92 and 1.79 in Narrow and Slab. The Danish mean rises from 68.21% to 69.56% at no point cost. [Five design measurements](09.json)

### 10 · Make a shared tabular cell for 0, 1, 4 and 7

**Keep** The aperture in 4 stays open in the 81 example settings, although small in the heaviest styles. The narrow 0 and flagged 1 remain distinct in “OØ0I14704”. Each font gains 56–62 points. The slab 7 and stroke contrast in 4 need another look. [Five design measurements](10.json)

### 11 · Rebalance the strokes of the straight digits

**Reject** Every design improves overall and the counter in 4 looks much clearer. But the new 7 is too thin in the high-contrast faces. Serif loses 19.59 points on that digit alone. Keep 10 as the comparison and isolate the changes to 1 and 4. [Five design measurements](11.json)

### 12 · Open the 4 and widen the flag and foot of 1

**Keep** Both digits improve in every face relative to 10. The five 4 scores gain 10.29–26.42 points and the 1 scores gain 1.78–8.43. This preserves the stronger 7 and the common advance. It adds four TTF bytes in Slab and no points. [Five design measurements](12.json)

### 13 · Share the bowls of 6, 8 and 9

**Keep** The three figures add 126 points per font. A half-turn makes 9 from 6. All 81 example settings keep the required number of counters. The 8 has two clear holes but its waist looks stiff and thick in Display and Relay. All five exported fonts pass an independent outline check, also run retrospectively on 01–12. [Five design measurements](13.json)

### 14 · Shape the waist of 8 with four quadratic arcs

**Keep** A sharper join reads more clearly in “18:00” and keeps both counters. The 8 gains 2.07–4.30 points in four faces and loses 0.94 in Mono. Each font loses four control points, eight TTF bytes and 65–71 SVG bytes. [Five design measurements](14.json)

### 15 · Adapt dots to compact lettering

**Keep** In a face with a broad T and narrow O the new square dot improves Mono period overlap by 24.95 points. Colon gains 11.78 and comma 7.59, while ! and ? slip 3.23 and 0.10. Mono saves 24 points, 60 TTF bytes and 348 SVG bytes. Narrow gains a little too. The other three faces are unchanged. [Five design measurements](15.json)

### 16 · Test a lower hyphen and matching dots on the tall marks

**Reject** The square dots on ! and ? work and make Mono smaller. Moving the hyphen toward the middle of the colon is a poor trade. It improves Mono but loses 7.20–32.42 points in all four other designs. Revert to 15 and evaluate the placement again. [Five design measurements](16.json)

### 17 · Raise the hyphen for serif faces

**Reject** Moving in the other direction gives Heavy and Mono a better hyphen but costs Narrow and Serif 22.81 and 34.81 points. The mark is highly sensitive to vertical placement. Use the base of the stroke as the guide instead of offsetting its center for serifs. [Five design measurements](17.json)

### 18 · Anchor the lower edge of the hyphen

**Keep** All five hyphens improve, from +3.14 in Narrow up to +43.49 in Mono. Matching the dots of ! and ? helps both affected faces and saves Mono another 16 points and 40 TTF bytes. The mean for all seven signs reaches 68.05%. The 448 px export checks pass in every face. [Five design measurements](18.json)

### 19 · Complete the set with 2, 3 and 5

**Keep** All five faces now have 46 distinct paths. The 20 additions average 66.43% overlap. Serif is the weakest at 58.48%, especially the wide 2. All ten digits share one advance. In the 81 example settings all new outlines have clear counters and no detected crossings. The original A–Z comparison image is identical to 0.2. [Five design measurements](19.json)

## Selection

[Trial 19](19.json) met the goal. The run covered 19 measured candidates on all five development designs, including three rejections. All new glyphs use measurements from the supplied image. No glyph outlines from the test files ship with Fontur. The [full trial table](measurements.md) records the costs. The [validation report](validation.md) covers the separate five inputs, browser exports and offline ZIP.
