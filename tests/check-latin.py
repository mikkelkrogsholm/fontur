"""Validate Fontur Latin TTF exports with fontTools and Shapely (no reference fonts).

Pass one or more files or directories of .ttf files. By default any defect
fails the run. Use --report-inherited to keep geometry findings in the 46
core drawings visible while making only those findings nonfatal.
"""
import argparse
from io import BytesIO
from pathlib import Path
from struct import error as StructError
import sys
import unicodedata

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont, TTLibError
from fontTools.ttLib.sfnt import calcChecksum
from shapely.errors import ShapelyError
from shapely.geometry import Polygon
from shapely.validation import explain_validity


REPERTOIRE = (
    set(range(0x20, 0x7F)) | set(range(0xA0, 0x100)) | set(range(0x100, 0x180))
    | set(map(ord, 'ȘșȚțẞ–—‘’‚“”„•…‹›€−∞≠≤≥≈√™‰†‡←→'))
)
CORE = set(map(ord, 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ0123456789.,:-!?@'))
SPACES = {0x20, 0xA0}
REQUIRED_TABLES = {'cmap', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'OS/2', 'post'}
CURVE_STEPS = 32


def label(cp):
    if cp is None:
        return '.notdef'
    char = chr(cp)
    return f'U+{cp:04X} {char!r} ({unicodedata.name(char, "unnamed")})'


class SampledContours(BasePen):
    def __init__(self):
        super().__init__(None)
        self.rings = []

    def _moveTo(self, point):
        self.points = [point]

    def _lineTo(self, point):
        self.points.append(point)

    def _qCurveToOne(self, control, end):
        start = self.points[-1]
        for j in range(1, CURVE_STEPS + 1):
            t = j / CURVE_STEPS
            u = 1 - t
            self.points.append(tuple(u*u*a + 2*u*t*b + t*t*c
                                     for a, b, c in zip(start, control, end)))

    def _closePath(self):
        self.rings.append(Polygon(self.points))

    def _endPath(self):
        raise ValueError('open contour in a TrueType drawing')


def check_contours(rings, report):
    valid = []
    for i, ring in enumerate(rings, 1):
        if not ring.is_valid or ring.area == 0:
            report(f'contour {i} is invalid: {explain_validity(ring)}')
        else:
            valid.append((i, ring))

    for i, ring in valid:
        depth = sum(other.contains(ring) for j, other in valid if j != i)
        if ring.exterior.is_ccw != bool(depth % 2):
            expected = 'counterclockwise counter' if depth % 2 else 'clockwise ink'
            report(f'contour {i} at nesting depth {depth} must be {expected}')
        for j, other in valid:
            if j < i and ring.boundary.intersects(other.boundary):
                report(f'contours {j} and {i} intersect or touch')


def shape_signature(rings):
    """Compare positioned ink independent of contour order and start points."""
    return tuple(sorted(ring.simplify(0).normalize().wkb for ring in rings))


def verify(file, report_inherited):
    errors = 0
    inherited = 0

    def fail(message, cp=None, geometry=False):
        nonlocal errors, inherited
        if geometry and cp in CORE:
            inherited += 1
            if not report_inherited:
                errors += 1
            category = 'inherited contour'
        else:
            errors += 1
            category = 'error'
        print(f'{file}: {category}: {message}', file=sys.stderr)

    def require(condition, message):
        if not condition:
            fail(message)

    data = file.read_bytes()
    require(len(data) % 4 == 0, 'sfnt is not padded to a four-byte boundary')
    require(calcChecksum(data) == 0xB1B0AFBA, 'invalid whole-font sfnt checksum')
    with TTFont(BytesIO(data), checkChecksums=2) as font:
        font.ensureDecompiled()
        if missing := REQUIRED_TABLES - set(font.keys()):
            fail('missing required tables: ' + ', '.join(sorted(missing)))
            return errors
        require(font.sfntVersion == '\x00\x01\x00\x00', 'expected a TrueType sfnt')
        cmap = font.getBestCmap() or {}
        unicode_tables = [table for table in font['cmap'].tables if table.isUnicode()]
        require(bool(unicode_tables), 'missing Unicode cmap subtables')
        require(
            {(table.platformID, table.platEncID) for table in unicode_tables} >= {(0, 3), (3, 1)},
            'missing Unicode BMP or Windows Unicode BMP cmap subtable',
        )
        for table in unicode_tables:
            subtable = f'cmap {table.platformID}/{table.platEncID} format {table.format}'
            for relation, codes in (('missing', REPERTOIRE - table.cmap.keys()),
                                    ('unexpected', table.cmap.keys() - REPERTOIRE)):
                if codes:
                    fail(f'{subtable}: {relation} {len(codes)} mappings: '
                         + ', '.join(map(label, sorted(codes))))
            if table.cmap.keys() == cmap.keys():
                for cp, name in table.cmap.items():
                    require(cmap[cp] == name, f'{subtable}: disagrees on the glyph for {label(cp)}')

        order = font.getGlyphOrder()
        mapped = set(cmap.values())
        required_count = len(REPERTOIRE)
        require(font['maxp'].numGlyphs == len(order) == required_count,
                f'expected {required_count} glyph IDs including .notdef; found {len(order)}')
        require(order[0] == '.notdef' and mapped == set(order[1:]),
                'cmap must cover all glyph IDs except .notdef')
        glyf, hmtx = font['glyf'], font['hmtx']
        loca = font['loca'].locations
        require(len(loca) == len(order) + 1 and loca[0] == 0
                and all(a <= b for a, b in zip(loca, loca[1:]))
                and loca[-1] == font.reader.tables['glyf'].length,
                'loca offsets do not cover the glyf table in order')
        if SPACES <= cmap.keys():
            space, nbsp = (cmap[cp] for cp in sorted(SPACES))
            require(space == nbsp, 'SPACE and NO-BREAK SPACE must share one blank glyph')
            for cp in sorted(SPACES):
                name = cmap[cp]
                require(glyf[name].numberOfContours == 0 and hmtx[name] == (290, 0),
                        f'{label(cp)} must be blank with advance 290 and left side bearing 0')

        head, hhea, os2, maxp = (font[tag] for tag in ('head', 'hhea', 'OS/2', 'maxp'))
        require(head.unitsPerEm == 1000 and head.magicNumber == 0x5F0F3CF5,
                'invalid head unitsPerEm or magic number')
        signatures = {}
        shapes = {}
        owners = {}
        for cp, name in sorted(cmap.items()):
            if cp in SPACES or name not in order:
                continue
            if name in owners:
                fail(f'{label(cp)} shares its ink glyph ID with {label(owners[name])}')
            owners[name] = cp

        advances = []
        bounds = []
        right_bearings = []
        point_counts = []
        contour_counts = []
        for name in order:
            cp = owners.get(name)
            caption = label(cp) if cp is not None or name == '.notdef' else name
            glyph = glyf[name]
            advance, lsb = hmtx[name]
            advances.append(advance)
            require(1 <= advance <= 5000, f'{caption}: advance {advance} outside [1, 5000]')
            if glyph.numberOfContours == 0 and cp is None and name != '.notdef':
                continue
            if glyph.numberOfContours <= 0:
                fail(f'{caption}: expected a nonempty simple TrueType outline')
                continue
            coords, ends, _ = glyph.getCoordinates(glyf)
            if not coords or len(ends) != glyph.numberOfContours or ends[-1] != len(coords) - 1:
                fail(f'{caption}: invalid point or contour count')
                continue
            xs, ys = zip(*coords)
            measured = (min(xs), min(ys), max(xs), max(ys))
            x0, y0, x1, y1 = measured
            require(measured == (glyph.xMin, glyph.yMin, glyph.xMax, glyph.yMax),
                    f'{caption}: saved glyf bounds '
                    f'{(glyph.xMin, glyph.yMin, glyph.xMax, glyph.yMax)} '
                    f'disagree with point bounds {measured}')
            # Match the legacy export's ten-unit tolerance for control overhangs.
            require(-10 <= x0 < x1 <= advance + 10 and -180 <= y0 < y1 <= 1200,
                    f'{caption}: point bounds {measured} outside '
                    f'[-10, {advance + 10}] × [-180, 1200] for advance {advance}')
            require(lsb == x0, f'{caption}: left side bearing {lsb} differs from xMin {x0}')
            bounds.append(measured)
            right_bearings.append(advance - x1)
            point_counts.append(len(coords))
            contour_counts.append(len(ends))
            pen = SampledContours()
            try:
                glyph.draw(pen, glyf)
                check_contours(pen.rings, lambda message: fail(
                    f'{caption}: {message}', cp, geometry=True))
                if cp is not None:
                    shape = shape_signature(pen.rings)
                    if shape in signatures:
                        fail(f'{caption} duplicates the ink shape of {label(signatures[shape])}')
                    signatures.setdefault(shape, cp)
                    shapes[cp] = shape
            except (ValueError, ShapelyError) as error:
                fail(f'{caption}: cannot check contour geometry: {error}', cp, geometry=True)

        for cp in shapes:
            if unicodedata.category(chr(cp)) != 'Ll':
                continue
            upper = chr(cp).upper()
            # Unicode full uppercase maps ß to SS; Fontur also exports ẞ.
            if cp == 0xDF:
                upper = 'ẞ'
            if len(upper) == 1 and upper != chr(cp) and ord(upper) in shapes:
                require(shapes[cp] != shapes[ord(upper)],
                        f'{label(cp)} aliases its uppercase {label(ord(upper))}')
        require(len(signatures) == 348, f'expected 348 distinct ink shapes; found {len(signatures)}')
        if bounds:
            x0, y0, x1, y1 = zip(*bounds)
            envelope = (min(x0), min(y0), max(x1), max(y1))
            require((head.xMin, head.yMin, head.xMax, head.yMax) == envelope,
                    f'head bounds disagree with measured envelope {envelope}')
            require((hhea.advanceWidthMax, hhea.minLeftSideBearing,
                     hhea.minRightSideBearing, hhea.xMaxExtent)
                    == (max(advances), min(x0), min(right_bearings), max(x1)),
                    'hhea horizontal extrema disagree with glyph metrics')
            require(hhea.descent <= envelope[1] and hhea.ascent >= envelope[3],
                    'hhea vertical metrics clip the measured envelope')
            require((os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap,
                     os2.usWinAscent, os2.usWinDescent)
                    == (hhea.ascent, hhea.descent, hhea.lineGap, hhea.ascent, -hhea.descent),
                    'OS/2 vertical metrics disagree with hhea')
            require(os2.sCapHeight == 720 and 0 < os2.sxHeight <= os2.sCapHeight,
                    'OS/2 cap height or x-height outside the Fontur design range')
            require((os2.usFirstCharIndex, os2.usLastCharIndex) == (min(REPERTOIRE), max(REPERTOIRE)),
                    'OS/2 character range disagrees with the required repertoire')
            require((maxp.maxPoints, maxp.maxContours) == (max(point_counts), max(contour_counts)),
                    'maxp point and contour maxima disagree with glyf')
        if not errors:
            print(f'{file}: {len(cmap)} mappings, {len(signatures)} distinct ink shapes, '
                  f'{inherited} inherited contour findings')
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('paths', nargs='+', type=Path)
    parser.add_argument('--report-inherited', action='store_true',
                        help='report core contour findings without failing on them')
    args = parser.parse_args()
    files = []
    for path in args.paths:
        candidates = sorted(path.glob('*.ttf')) if path.is_dir() else [path] if path.is_file() else []
        if not candidates:
            parser.error(f'no TTF files at {path}')
        files.extend(candidates)

    failures = 0
    for file in files:
        try:
            failures += verify(file, args.report_inherited)
        except (TTLibError, OSError, AssertionError, StructError, ValueError, IndexError, KeyError) as error:
            print(f'{file}: invalid TrueType data: {error or type(error).__name__}', file=sys.stderr)
            failures += 1
    print(f'{len(files)} font(s) checked, {failures} failing checks')
    return int(bool(failures))


if __name__ == '__main__':
    sys.exit(main())
