# Fontur 0.2 trials

Start from [0.1.0 at 86f11f2](https://github.com/mikkelkrogsholm/fontur/tree/86f11f2). Use up to 20 changes, one at a time. Stop when the five design tests, the app and independent validation meet the goal or when the budget of measured changes runs out. Keep the latest accepted engine and compare changed shapes with that engine and the locked baseline. Repeated builds of the same candidate do not count.

The original six KONTUR outlines must stay unchanged. Look for a distinct, usable A–Z with no missing letters, recognizable strokes and open counters. Match the 20 unseen drawings more closely than 0.1 in each of the five designs. Keep the font editable by tracking points and file size.

## Method

The [five designs](../../tests/designs/five.json) are local TrueType fonts with locked SHA-256 fingerprints. Heavy is Lato Black, Narrow is DejaVu Sans Condensed, Slab is DejaVu Serif Bold, Serif is Liberation Serif and Mono is Liberation Mono Regular. The benchmark draws KONTUR with clear gaps and passes only those six images, their labels and fixed controls to Blood. It renders all remaining targets separately after export. The generator has no access to the font files or family names.

Use `./build.sh` and `node tests/measure.cjs build/measure`. Set `FONTUR_FONTS` to the root containing the listed folders if needed. The output folder includes a reference and result sheet, SVGs, fonts and a JSON report. These local test artifacts are excluded from Git. The reference typefaces are not bundled in Fontur.

* **Hidden** is the mean alpha intersection over union in percent across all 20 unseen letters. Missing letters contribute zero. A large gain can come from filling gaps. **Earlier** separately tracks the five letters available in 0.1 with all suggestions enabled (F, E, L, I and H). **Traced** covers only the six input letters.
* The reference drawing is centered and scaled to a 112 px ink height, keeping its aspect ratio. Fontur uses a 112 px cap height and centers the advance. The per-letter scores reward both shape and width. They cannot tell whether a letter is aesthetically pleasing.
* **Export** compares a browser-rendered TrueType glyph with the corresponding vector preview, averaged over present letters. Also track the number of unique paths, control and on-curve points, font and SVG bytes, and the median engine time in ms of three warm runs in Chromium. Timings are descriptive and vary between runs.
* Each trial uses the same source hash check and a visual review. The enhanced construction flag is ignored by 0.1. Real inputs may include styles the recipes cannot reconstruct.

### 00 · Fixed baseline

**Reference.** [Original measurements](00.json) cover 11 of 26 capitals per design. The mean hidden score is 18.28%, or 73.12% for the five existing suggestions alone. Mirrored feet join across H in both serifs, creating two unwanted counters.

### 01 · Angular capitals from the upright and round donors

**Keep** Seven more capitals raise coverage to 18 on every design. Mean hidden overlap rises from 18.28% to 40.57% with 75 additional points per font. The traced and earlier five outlines stay intact. M is pinched at its upper corners and much too wide on Mono, and heavy A has a tiny counter. [Five design measurements](01.json)

### 02 · Open the counters around the H crossbar

**Keep** Restrict mirrored terminals and measure H against the upright donor. This removes two false holes from both Slab and Serif and improves Heavy. Narrow and Mono lose 12.93 and 23.74 points on H because K is a poor width model. Total hidden score gains 1.11 points. [Five design measurements](02.json)

### 03 · Borrow width from N for H

**Keep** N shares two verticals with H. It recovers 42.89 points on Mono H and 12.53 on Narrow H. Slab H drops 6.09, retaining a correct gap and staying well above its 0.1 result. The first implementation failed a native test in the old manual mode, so both modes now retain the N sample. [Five design measurements](03.json)

### 04 · Measure the O and build B, D and P

**Keep** All three gain coverage for each design. The mean hidden score reaches 52.28%. B has two clear counters. Serif P scores just 28.89% and needs a better width model. The SVG writer now emits the same intermediate points that TrueType implies between consecutive quadratic controls. [Five design measurements](04.json)

### 05 · Restore breathing room in A

**Keep** A wider apex, a lower crossbar and less diagonal weight improve A in four designs, with an overall 0.62 point gain at constant cost. Slab A loses 6.55 but its counter is now visibly open at small sizes. [Five design measurements](05.json)

### 06 · Make M joins continuous

**Keep** Place the meeting point further into each upright and use the outer pen edge at the shoulder. The previously pinched junction opens. M improves on all five and uses the same point count. Mono still needs a narrower advance. [Five design measurements](06.json)

### 07 · Open the oval for C and G and splice a tail into Q

**Keep** All five now reach 24 capitals. Clipped quadratic arcs keep the G counter open and Q distinct from the O sample. The 91 extra points per design increase hidden overlap by 9.48 points. Q is less convincing in Serif and Mono. [Five design measurements](07.json)

### 08 · Adjust broad capitals to the proportions of T and O

**Keep** T as wide as O and a bare stem suggest limited room for M and W. M gains 36.54 and 47.37 points in Narrow and Mono respectively. The change costs Narrow W 14.73 points and makes Mono W look squeezed, so W needs its own response. [Five design measurements](08.json)

### 09 · Make room for both valleys in W

**Keep** Let W reach its natural width sooner and raise its minimum expansion. This recovers the full Narrow W loss and gives Mono W another 9.40 points. The other designs stay unchanged. [Five design measurements](09.json)

### 10 · Carry stem serifs into B, D and P

**Keep** Measuring the left overhang improves hidden overlap by 3.62 points in Slab and 4.21 in Serif. This costs 14 points and 72 font bytes each. The other three designs are unaffected. Removing an unnecessary Copy annotation cleared a Blood lint notice and a full rerun confirmed unchanged results. [Five design measurements](10.json)

### 11 · Complete the set with J and S

**Keep** All five now export 26 distinct letters, with mean hidden overlap at 69.46%. The new J has a readable hook but is much too wide on Narrow (7.37%) and Serif (13.08%). The S curves remain smooth on the three example drawings. Independent parsing and round trips pass on all five. [Five design measurements](11.json)

### 12 · Shorten the J sweep and cut before the upright tangent

**Keep** Four designs improve, including Serif J from 13.08% to 76.07%. Mono J loses 38.40 points and is visibly too narrow. The overall gain is 1.25 points for two more points per glyph. The mismatch in Mono warrants a separate test of how wide the T is relative to the O. [Five design measurements](12.json)

### 13 · Use N as a width limit for bare E, F and L

**Keep** Narrow gains 15.90, 16.18 and 24.92 points on E, F and L. Mono L also gains 12.95, while E loses 23.60 and F loses 3.04. Mean overlap for the five original suggestions rises from 80.08% to 81.81%. Three designs are unchanged. [Five design measurements](13.json)

### 14 · Make room for narrow shapes when T spans more than O

**Keep** A gradual width adjustment restores both E and F on Mono and recovers 16.39 points on J. Four designs are unchanged. Mono J remains 22.01 points below its trial 11 score, in part because it lacks the long top bar. [Five design measurements](14.json)

### 15 · Share the fallback upright between manual and full construction

**Keep** A broken K previously stopped F, E, L, I and H even when N had a straight stem. The new native case constructs all twenty missing shapes in the artificial four-donor test and still supports manual F. All five standard SVG and TTF pairs are byte-identical to trial 14. [Five design measurements](15.json)

### 16 · Fit serif feet on A and V inside the original advance

**Reject** The new contrast suits the Slab drawing but compresses the opening. V loses 8.23 points in Slab and 4.11 in Serif. Serif A also loses 10.80 points. This adds 16 points and 80 font bytes to each serif design. Restore 15 and try allowing room for the projecting ends. [Five design measurements](16.json)

### 17 · Make space for the projected serifs on A and V

**Keep** Adding one and a half times the measured projection to the total advance avoids squeezing the diagonals. Against 15, Slab gains 21.35 on A and 9.45 on V. Serif gains 14.13 and 24.48. The other three designs are unchanged. The two serif fonts add 80 bytes each. [Five design measurements](17.json)

### 18 · Carry a broad crossbar into I and J

**Keep** When the T extends well beyond the O with a bare stem, fit shorter bars to I and J and allow the hook to spread. Mono I gains 38.56 points and J gains 45.03, improving on both previous attempts. This costs ten points and 52 font bytes on Mono. The remaining four sets stay the same. [Five design measurements](18.json)

### 19 · Pack short coordinate differences in TrueType

**Keep** Use [OpenType simple glyph flags](https://learn.microsoft.com/en-us/typography/opentype/spec/glyf#simple-glyph-description) for zero and small deltas. Mean size falls from 4,688 to 3,414 bytes (27.2%). FontTools decoded the same coordinates, contour ends, flags, mappings and metrics in all five pairs. All five SVGs are byte-identical to 18. [Five design measurements](19.json)

### 20 · Keep the arms of E and F apart at all three slider settings

**Keep** The supplied Slab example revealed an extra hole in E. Across 27 combinations of width, crossbar height and arm length, the old tips closed E in 18 settings and F in seven. Reserving clearance from the next arm or the foot fixes all 25 failures. All three examples now have the expected contours at every tested position. The five development fonts and SVGs remain byte-identical to 19. [Five design measurements](20.json)

## Selection

Trial 20 met the 0.2 goal. The run stopped after 20 trials. We kept 19 changes and rejected trial 16. The 100 evaluated hidden letters now score 73.11% on average. For the 25 letters that both versions can construct, mean overlap rose from 73.12% to 84.42%. Each design improved on both measures. The six traced paths in every font retained their original fingerprints.

Q, S and W have the lowest mean overlap across the five fixed designs. The Q reserves space above the baseline for its tail. A narrow J can still have a much wider hook than the drawing. The output is useful for trying a display alphabet and deciding which letters to draw next.

[Full measurements](measurements.md) · [Final tests on ten additional designs](validation.md)
