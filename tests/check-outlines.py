"""Look for contour crossings, clipped counters and touching ink in new glyphs."""
from pathlib import Path
from sys import argv

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from shapely.geometry import Polygon
from shapely.validation import explain_validity


INK_FAMILIES = {'Fontur Ink', 'Fontur Ink Workshop'}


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
    ink = ttf['name'].getDebugName(1) in INK_FAMILIES
    characters = 'ÆØÅ0123456789.,:-!?@'
    if ink:
        characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' + characters
    checked = 0
    for ch in characters:
        if ord(ch) not in cmap:
            continue
        pen = Curves()
        glyphs[cmap[ord(ch)]].draw(pen)
        checked += 1
        for p in pen.rings:
            assert p.is_valid, (ch, explain_validity(p))
        if ink:
            depths = [sum(q.contains(p) for q in pen.rings if q is not p) for p in pen.rings]
            if ch == '0':
                assert sorted(depths) == [0, 1, 2], (ch, 'missing nested ink dot')
            for p, depth in zip(pen.rings, depths):
                assert p.exterior.is_ccw == bool(depth % 2), (ch, 'winding')
                assert depth <= 1 or ch == '0' and depth == 2, (ch, 'unexpected nesting')
        else:
            for p in pen.rings:
                if p.exterior.is_ccw:
                    assert sum(q.contains(p) for q in pen.rings if not q.exterior.is_ccw) == 1, (ch, 'orphan counter')
        for i, p in enumerate(pen.rings):
            for q in pen.rings[:i]:
                assert p.boundary.disjoint(q.boundary), (ch, 'touching outlines')
                if p.exterior.is_ccw == q.exterior.is_ccw:
                    nested = ink and (p.contains(q) or q.contains(p))
                    assert p.disjoint(q) or nested, (ch, 'overlap')
    return checked


if __name__ == '__main__':
    files = sorted(Path(argv[1]).glob('*.ttf'))
    assert files
    if Path(argv[1]).name == 'settings':
        assert len(files) == 81
    for file in files:
        try:
            font = TTFont(file)
            n = check(font)
            if '--complete' in argv:
                assert n == (46 if font['name'].getDebugName(1) in INK_FAMILIES else 20)
        except AssertionError as e:
            raise AssertionError((file.name, *e.args)) from e
    print(len(files), 'fonts passed contour checks')
