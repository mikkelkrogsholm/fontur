"""Inspect a full Latin brush export in memory. All brush points are on-curve."""
import json
import sys
from base64 import b64decode
from io import BytesIO

import freetype
from fontTools.pens.recordingPen import RecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from shapely.geometry import Polygon
from shapely.validation import explain_validity


def check(points, ends):
    first, last = ends
    assert last == len(points) - 1
    rings = [points[:first+1], points[first+1:]]
    rings.sort(key=lambda r: Polygon(r).area, reverse=True)
    polygon = Polygon(rings[0], rings[1:])
    if not polygon.is_valid:
        return explain_validity(polygon)
    hole, = polygon.interiors
    if not hole.is_ccw or polygon.exterior.is_ccw:
        return 'Winding'
    if polygon.exterior.intersects(hole):
        return 'Contact'
    if any(len(set(r)) != len(r) for r in rings):
        return 'Repeated vertex'
    return polygon.area


data = json.load(sys.stdin)
raw = {w: b64decode(b) for w, b in data['fonts'].items()}
fonts = {w: TTFont(BytesIO(b), checkChecksums=2) for w, b in raw.items()}
vf = fonts.pop('variable')
assert len(vf.getBestCmap()) == 350
face = freetype.Face(BytesIO(raw['variable']))
record = data['record']
masters = {}
issues = {}
exact = {}
scaled = {}
fixed = []
name = vf.getBestCmap()[103]
regular = list(vf['glyf'][name].coordinates)
face.set_pixel_sizes(0, vf['head'].unitsPerEm)
for w in range(300, 901):
    face.set_var_design_coords((w,))
    face.load_char('g', freetype.FT_LOAD_NO_SCALE | freetype.FT_LOAD_NO_HINTING)
    outline = face.glyph.outline
    assert all(t & 1 for t in outline.tags)
    result = check(outline.points, outline.contours)
    if isinstance(result, str):
        issues[w] = result
    if str(w) in fonts:
        font = fonts[str(w)]
        assert font.getBestCmap() == vf.getBestCmap()
        name = font.getBestCmap()[103]
        glyph = font['glyf'][name]
        assert list(glyph.coordinates) == outline.points and glyph.endPtsOfContours == outline.contours
        assert font['hmtx'][name][0] == face.glyph.metrics.horiAdvance
        if outline.points == regular:
            fixed.append(w)
        if w == 400:
            assert list(zip(record[4::3], record[5::3])) == outline.points
        masters[w] = result
    # Compare fractional design coordinates against FreeType's integer
    # design grid and its 26.6 outline at one pixel per design unit.
    pen = RecordingPen()
    vf.getGlyphSet(location={'wght': w})[name].draw(pen)
    coords = [args[0] for op, args in pen.value if op in ('moveTo', 'lineTo')]
    result = check(coords, outline.contours)
    if isinstance(result, str):
        exact[w] = result
    face.load_char('g', freetype.FT_LOAD_NO_HINTING | freetype.FT_LOAD_NO_BITMAP)
    scaled_outline = face.glyph.outline
    result = check(scaled_outline.points, scaled_outline.contours)
    if isinstance(result, str):
        scaled[w] = result
    if w in issues:
        # Some consumers save intermediate instances as new integer TTFs.
        # Distinguish quantization from a defect in the variable outline.
        stream = BytesIO()
        instance = instantiateVariableFont(vf, {'wght': w})
        instance.save(stream)
        saved = TTFont(stream)['glyf'][name]
        print('Reinstanced TTF at', w, check(list(saved.coordinates), saved.endPtsOfContours))
print('Ink areas', masters, 'same as Regular', fixed)
for label, problems in [('integer', issues), ('fractional', exact), ('26.6', scaled)]:
    print(label, len(problems), list(problems.items())[:5])
assert not issues and not exact and not scaled
assert fixed == [400]
areas = list(masters.values())
assert all(a < b for a,b in zip(areas, areas[1:]))
