"""Write local-only SVG fixtures using the frozen benchmark font outlines."""
import hashlib
import json
import os
from pathlib import Path
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

root = Path(os.environ.get("FONTUR_FONTS", "/usr/share/fonts/truetype"))
groups = [('upright','five'), ('slanted','validation-07')]
if '--twenty' in sys.argv:
    groups += [('validation','vector-validation'), ('mixed','vector-012')]
if '--validation' in sys.argv:
    groups = [('validation','vector-validation')]
if '--holdout-013' in sys.argv:
    groups = [('holdout','holdout-013'), ('holdout','holdout-reserves-013')]
for group, manifest in groups:
    folder = Path(sys.argv[1]) / group
    folder.mkdir(parents=True, exist_ok=True)
    for name, file, digest in json.loads(Path(f'tests/designs/{manifest}.json').read_text()):
        path = root / file
        assert hashlib.sha256(path.read_bytes()).hexdigest() == digest
        with TTFont(path) as font:
            glyphs = font.getGlyphSet()
            cmap = font.getBestCmap()
            em = font['head'].unitsPerEm
            for kind, labels in [('seed','KONTUR'), ('alphabet','ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ')]:
                paths = []
                for i, ch in enumerate(labels):
                    pen = SVGPathPen(glyphs)
                    if '--quadratic' in sys.argv:
                        from fontTools.pens.cu2quPen import Cu2QuPen
                        glyphs[cmap[ord(ch)]].draw(Cu2QuPen(pen, em/4000))
                    else:
                        glyphs[cmap[ord(ch)]].draw(pen)
                    paths.append(f'<path transform="translate({2*i*em} 0)" d="{pen.getCommands()}"/>')
                data = (f'<svg xmlns="http://www.w3.org/2000/svg" aria-label="{labels}" viewBox="0 0 {2*len(labels)*em} {2*em}">'
                        f'<g transform="translate(0 {em}) scale(1 -1)">{"".join(paths)}</g></svg>')
                (folder / f'{name}-{kind}.svg').write_text(data)
