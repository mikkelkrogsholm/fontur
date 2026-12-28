# Fontur 0.6 · Blood 0.0.26 verification

On 29 December 2026 the local toolchain upgrade from 0.0.25 passed against the shipped 0.6.0 build at `4691bbf`. The new compiler reduced the standalone WebAssembly module from 470,463 to 468,358 bytes. The drawing and export code is unchanged. The compact library and its ZIP retain all five original file hashes.

## Five designs

The [fixed input set](../../tests/designs/five.json) reproduced the [Full Latin measurements](../0.5/13-latin.json) exactly. Both builds produced the following results. The lowercase score measures agreement with the reference drawings and the last column compares the two exported formats at 448 pixels.

| Design | Code points | Lowercase score | Points | TTF bytes | SVG bytes | SVG/TTF overlap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Heavy | 350 | 70.41 | 9,385 | 37,160 | 101,898 | 99.88% |
| Narrow | 350 | 60.18 | 9,527 | 37,572 | 101,659 | 99.81% |
| Slab | 350 | 64.46 | 10,801 | 40,520 | 112,145 | 99.85% |
| Serif | 350 | 46.64 | 11,016 | 41,548 | 113,425 | 99.77% |
| Mono | 350 | 49.29 | 9,528 | 37,592 | 101,629 | 99.82% |

All 38 comparisons were byte-exact. These covered ten compact SVG and TTF files, three comparison sheets, twenty Full Latin font, vector and proof files and five contextual TTFs. Visual review covered capitals, figures, punctuation, Danish letters and mixed-case words. The existing differences from reference designs remain visible, especially on Serif.

## Verification

The [0.6 checks](trials.md) passed with 39 Blood tests and zero lint findings. Independent font checks covered the five Full Latin designs and another 34 settings exports. The rebuilt offline archive exported SVGs and reproduced all four catalogue fonts. Chromium, Firefox and WebKit passed the workshop, project, alternate import, contextual shaping and library checks. Cross-browser project transfers preserved SVG and TTF bytes offline.

Keep the new compiler pin and offline package. This local build keeps the 0.6.0 app version.
