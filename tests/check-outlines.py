"""Look for contour crossings, clipped counters and touching ink in new glyphs."""
from pathlib import Path
from sys import argv

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from shapely.geometry import Polygon
from shapely.validation import explain_validity


class Curves(BasePen):
    def __init__(self):
        super().__init__(None)
        self.rings = []

    def _moveTo(self, p):
        self.points = [p]

    def _lineTo(self, p):
        self.points.append(p)

    def _qCurveToOne(self, control, end):
        start = self.points[-1]
        for j in range(1, 25):
            t = j / 24
            self.points.append(tuple((1-t)**2*a + 2*t*(1-t)*b + t*t*c
                                     for a, b, c in zip(start, control, end)))

    def _closePath(self):
        self.rings.append(Polygon(self.points))


def check(ttf):
    cmap = ttf.getBestCmap()
    glyphs = ttf.getGlyphSet()
    checked = 0
    for ch in 'ÆØÅ0123456789.,:-!?@':
        if ord(ch) not in cmap:
            continue
        pen = Curves()
        glyphs[cmap[ord(ch)]].draw(pen)
        checked += 1
        for p in pen.rings:
            assert p.is_valid, (ch, explain_validity(p))
            if p.exterior.is_ccw:
                assert sum(q.contains(p) for q in pen.rings if not q.exterior.is_ccw) == 1, (ch, 'orphan counter')
        for i, p in enumerate(pen.rings):
            for q in pen.rings[:i]:
                assert p.boundary.disjoint(q.boundary), (ch, 'touching outlines')
                if p.exterior.is_ccw == q.exterior.is_ccw:
                    assert p.disjoint(q), (ch, 'overlap')
    return checked


if __name__ == '__main__':
    files = sorted(Path(argv[1]).glob('*.ttf'))
    assert files
    if Path(argv[1]).name == 'settings':
        assert len(files) == 81
    for file in files:
        try:
            n = check(TTFont(file))
            if '--complete' in argv:
                assert n == 20
        except AssertionError as e:
            raise AssertionError((file.name, *e.args)) from e
    print(len(files), 'fonts passed contour checks')
