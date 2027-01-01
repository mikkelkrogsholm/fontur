"""Read dense-pen.cjs variable exports from stdin and check design-space geometry."""
from base64 import b64decode
from io import BytesIO
import json
import sys

import freetype
from fontTools.ttLib import TTFont
from shapely.geometry import Polygon
from shapely.validation import explain_validity


def check_outline(points, ends, where):
    first, last = ends
    assert last == len(points) - 1
    rings = [points[:first + 1], points[first + 1:]]
    rings.sort(key=lambda r: Polygon(r).area, reverse=True)
    polygon = Polygon(rings[0], rings[1:])
    assert polygon.is_valid, (where, explain_validity(polygon))
    hole, = polygon.interiors
    assert not polygon.exterior.is_ccw and hole.is_ccw, (where, 'winding')
    assert polygon.exterior.disjoint(hole), (where, 'touching counter')
    for ring in rings:
        assert len(set(ring)) == len(ring), (where, 'duplicate point')
    return polygon.area


fonts = json.load(sys.stdin)
assert [f['width'] for f in fonts] == list(range(8, 57))
for export in fonts:
    data = b64decode(export['data'])
    font = TTFont(BytesIO(data), checkChecksums=2)
    record = export['record']
    glyph = font.getBestCmap()[65]
    raw = font['glyf'][glyph]
    assert list(raw.coordinates) == list(zip(record[4::3], record[5::3]))
    assert font['hmtx'][glyph][0] == record[1]
    assert [i for i, flag in enumerate(record[6::3]) if flag == 3] == raw.endPtsOfContours
    weights = [i.coordinates['wght'] for i in font['fvar'].instances]
    assert weights == [300, 400, 500, 700, 900]
    face = freetype.Face(BytesIO(data))
    areas = {}
    for weight in range(300, 901):
        face.set_var_design_coords((weight,))
        face.load_char('A', freetype.FT_LOAD_NO_SCALE | freetype.FT_LOAD_NO_HINTING)
        outline = face.glyph.outline
        where = export['width'], weight
        assert outline.contours == raw.endPtsOfContours and all(t & 1 for t in outline.tags), where
        areas[weight] = check_outline(outline.points, outline.contours, where)
    assert areas[300] < areas[400] < areas[900], export["width"]
print('Verified 49 variable fonts at 601 integer weights each, including all five named masters.')
