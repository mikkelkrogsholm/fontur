# Word rotation trial 06/03

Both builds were measured on the five fixed designs. With 116 alternates per face, the enabled exports produced these sizes and point counts.

| Design | First build bytes | Selected bytes | Points |
| --- | ---: | ---: | ---: |
| Heavy | 63,256 | 60,528 | 12,125 |
| Narrow | 63,804 | 61,076 | 12,307 |
| Slab | 68,056 | 65,328 | 14,141 |
| Serif | 69,472 | 66,744 | 14,440 |
| Mono | 63,844 | 61,116 | 12,318 |

HarfBuzz rejected the first build’s GSUB table on a Full Latin font with five forms for one letter and a few other varied letters. The selected build encodes dense glyph ranges in the shared coverages, making each validation of the reused sets cheaper. The same sparse configuration then passed HarfBuzz and workshop shaping. Arbitrarily interleaved glyph packets can still produce large coverages, so these share a copy per lookback distance. The regression with an interleaved packet and the 290-form test also passed.

Both builds reproduced trial 0.5/13 and 06/02 with contextual alternates off, apart from measurement time. The 33 TTFs, SVGs and specimen PNGs matched byte for byte.

WebKit painted the rotated initial with an ordinary space while reporting a width 2.816 px narrower at 32 px. It reported the expected width with mapped nonbreaking spaces. The workshop test checks the ordinary-space rendering, the advance of the within-word run and the full width using nonbreaking spaces in a separate measurement.
