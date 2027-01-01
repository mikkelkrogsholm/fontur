"""Audit variable.cjs output with FontTools, FreeType, Shapely and HarfBuzz.

Usage: python3 tests/check-variable.py build/012/NN [output-directory]
Checks every glyph, including .notdef, space and unencoded contextual forms.
Compare variable GPOS positioning with each static kern reference.
"""
import ctypes
import json
from pathlib import Path
import runpy
import sys
from struct import unpack_from

import freetype
from fontTools.ttLib import TTFont
from fontTools.ttLib.sfnt import calcChecksum
from fontTools.varLib.instancer import instantiateVariableFont

STYLES = {300: 'Light', 400: 'Regular', 500: 'Medium', 700: 'Bold', 900: 'Black'}
LATIN = runpy.run_path(str(Path(__file__).with_name('check-latin.py')))
HB = runpy.run_path(str(Path(__file__).with_name('check-context.py')))
LOAD = freetype.FT_LOAD_NO_SCALE | freetype.FT_LOAD_NO_HINTING | freetype.FT_LOAD_NO_BITMAP


def check_tables(font, data, context):
    assert calcChecksum(data) == 0xB1B0AFBA
    assert LATIN['REQUIRED_TABLES'] | {'fvar', 'gvar', 'HVAR', 'STAT'} <= set(font.keys())
    tags = []
    for tag in font.reader.keys():
        font.reader[tag]  # Verify individual checksums, including unparsed tables.
        tags.append(tag)
    assert sorted(tags) == [data[i:i+4].decode() for i in range(12, 12+16*len(tags), 16)]
    tables, search, selector, remainder = unpack_from('>4H', data, 4)
    assert tables == len(tags) and selector == tables.bit_length()-1
    assert search == 16 << selector and remainder == 16*tables-search
    assert 'MVAR' in font and 'kern' not in font
    assert ('GPOS' in font) == ('GDEF' in font)
    count = font['maxp'].numGlyphs
    assert count == len(font.getGlyphOrder()) == font['gvar'].glyphCount
    assert len(font['loca'].locations) == count + 1
    assert font['head'].flags & 0x22 == 2 and font['gvar'].axisCount == 1
    for glyph, tuples in font['gvar'].variations.items():
        for item in tuples:
            assert len(item.coordinates) == len(font['glyf'][glyph].coordinates)+4
            assert None not in item.coordinates
            left, right, top, bottom = item.coordinates[-4:]
            assert left == top == bottom == (0, 0) and right[1] == 0
    assert ('GSUB' in font) == bool(context)
    if context == 'pairs':
        assert count == 7 and set(font.getBestCmap()) == {32, 65, 72, 86, 97, 160}
        assert 'GPOS' in font
    elif context:
        assert count == 4 and len(font.getBestCmap()) == 3
    else:
        assert set(font.getBestCmap()) == LATIN['REPERTOIRE']
    names = font['name']
    name = names.getDebugName
    assert names.getBestFamilyName() == 'Proof Family'
    assert names.getBestSubFamilyName() == 'Regular'
    assert name(25) == 'ProofFamily'
    assert font['OS/2'].usWeightClass == 400
    assert font['OS/2'].fsSelection & 96 == 64 and not font['head'].macStyle & 1
    axis, = font['fvar'].axes
    assert axis.axisTag == 'wght' and name(axis.axisNameID) == 'Weight'
    assert (axis.minValue, axis.defaultValue, axis.maxValue, axis.flags) == (300, 400, 900, 0)
    assert [(i.coordinates, name(i.subfamilyNameID), i.flags) for i in font['fvar'].instances] == [
        ({'wght': w}, style, 0) for w, style in STYLES.items()]
    stat = font['STAT'].table
    weight, = stat.DesignAxisRecord.Axis
    assert weight.AxisTag == 'wght' and name(weight.AxisNameID) == 'Weight'
    assert name(stat.ElidedFallbackNameID) == 'Regular'
    assert [(v.Value, name(v.ValueNameID)) for v in stat.AxisValueArray.AxisValue] == list(STYLES.items())
    for v in stat.AxisValueArray.AxisValue:
        assert v.AxisIndex == 0
        if v.Value == 400:
            assert v.Format == 3 and v.LinkedValue == 700 and v.Flags == 2
        else:
            assert v.Format == 1 and v.Flags == 0


def check_layout(data, refs, context):
    blob = HB['blob_create'](data, len(data), 0, None, None)
    face = HB['face_create'](blob, 0)
    handle = HB['font_create'](face)
    try:
        HB['font_funcs'](handle)
        set_coords = HB['bind']('font_set_var_coords_design', None, HB['P'],
                                ctypes.POINTER(ctypes.c_float), HB['U'])
        width = HB['bind']('font_get_glyph_h_advance', HB['I'], HB['P'], HB['U'])
        union = set().union(*(kern(ref) for ref in refs.values()))
        for w, ref in refs.items():
            set_coords(handle, (ctypes.c_float * 1)(w), 1)
            for gid, glyph in enumerate(ref.getGlyphOrder()):
                assert width(handle, gid) == ref['hmtx'][glyph][0], (w, glyph, 'HarfBuzz advance')
            # Shape each pair active anywhere, including zero shifts at this master.
            reverse = {glyph: chr(cp) for cp, glyph in ref.getBestCmap().items()}
            shifts = kern(ref)
            for a, b in union:
                actual = HB['shape_text'](handle, reverse[a]+reverse[b], b'latn', False)
                expected = [(ref.getGlyphID(a), ref['hmtx'][a][0]+shifts.get((a,b),0)),
                            (ref.getGlyphID(b), ref['hmtx'][b][0])]
                assert actual == expected, (w, a, b, actual, expected)
            if not context:
                continue
            alt = 6 if context == 'pairs' else 3
            for enabled, expected in [(False, [2, 2, 2]), (True, [2, alt, 2])]:
                actual = HB['shape_text'](handle, 'AAA', b'latn', enabled)
                assert [gid for gid, _ in actual] == expected, (w, actual)
                for i, (gid, advance) in enumerate(actual):
                    glyph = ref.getGlyphName(gid)
                    following = ref.getGlyphName(expected[i+1]) if i+1 < len(expected) else None
                    assert advance == ref['hmtx'][glyph][0]+shifts.get((glyph,following),0), (w, gid, advance)
    finally:
        HB['font_destroy'](handle)
        HB['face_destroy'](face)
        HB['blob_destroy'](blob)


def outline(font, glyph):
    coords, ends, flags = font['glyf'][glyph].getCoordinates(font['glyf'])
    return list(coords), list(ends), [f & 1 for f in flags]


def compare(instance, face, gid, glyph, left, right, where):
    points, ends, tags = outline(instance, glyph)
    advance, bearing = instance['hmtx'][glyph]
    face.load_glyph(gid, LOAD)
    loaded = face.glyph
    ft = loaded.outline
    a, ea, ta = outline(left, glyph)
    b, eb, tb = outline(right, glyph)
    assert ends == ea == eb == ft.contours, (where, 'contours')
    assert tags == ta == tb == [t & 1 for t in ft.tags], (where, 'point types')
    assert len(points) == len(a) == len(b) == len(ft.points), (where, 'points')
    assert bearing == getattr(instance['glyf'][glyph], 'xMin', 0), (where, 'origin')
    if left is right:
        assert points == a == ft.points, (where, 'outline')
        assert (advance, bearing) == left['hmtx'][glyph] == (
            loaded.metrics.horiAdvance, loaded.metrics.horiBearingX), (where, 'metrics')
    else:
        # F2DOT14 axis normalization slightly shifts the exact half-way point.
        # FreeType returns rounded font units. FontTools retains fractional points.
        for p, q, first, last in zip(points, ft.points, a, b):
            for x, y, lo, hi in zip(p, q, first, last):
                mid = (lo + hi) / 2
                assert abs(x-mid) < .1 and abs(y-mid) <= .51, (where, x, y, mid)
        width = (left['hmtx'][glyph][0] + right['hmtx'][glyph][0]) / 2
        assert abs(advance-width) <= .5 and abs(loaded.metrics.horiAdvance-width) <= .5, where
        assert abs(loaded.metrics.horiBearingX-bearing) <= 1, (where, 'bearing')


def kern(font):
    return font['kern'].kernTables[0].kernTable if 'kern' in font else {}


def positioning(font):
    if 'GPOS' not in font:
        return {}
    layout = font['GPOS'].table
    assert [r.FeatureTag for r in layout.FeatureList.FeatureRecord] == ['kern']
    assert [r.ScriptTag for r in layout.ScriptList.ScriptRecord] == ['DFLT', 'latn']
    lookup, = layout.LookupList.Lookup
    pairs, = lookup.SubTable
    assert lookup.LookupType == 2 and pairs.Format == 1
    assert len(pairs.Coverage.glyphs) == len(pairs.PairSet)
    shifts = {}
    for first, group in zip(pairs.Coverage.glyphs, pairs.PairSet):
        for record in group.PairValueRecord:
            key = first, record.SecondGlyph
            assert key not in shifts
            shifts[key] = record.Value1.XAdvance
    return shifts


def audit(directory):
    path = directory/'Variable.ttf'
    data = path.read_bytes()
    vf = TTFont(path, checkChecksums=2)
    context = directory.name if directory.name in ('context','pairs') else None
    check_tables(vf, data, context)
    refs = {w: TTFont(directory/(style+'.ttf')) for w, style in STYLES.items()}
    check_layout(data, refs, context)
    base = kern(refs[400])
    defaults = positioning(vf)
    assert set(defaults) == set().union(*(kern(ref) for ref in refs.values()))
    assert {k:v for k,v in defaults.items() if v} == base
    varying = {}
    differences = {}
    geometry = []
    for i, (w, style) in enumerate(STYLES.items(), 1):
        ref = refs[w]
        assert ref['OS/2'].usWeightClass == w and ref['name'].getBestSubFamilyName() == style
        assert ref['name'].getBestFamilyName() == vf['name'].getBestFamilyName()
        assert ref.getBestCmap() == vf.getBestCmap() and ref.getGlyphOrder() == vf.getGlyphOrder()
        if context:
            assert vf.reader['GSUB'] == ref.reader['GSUB']
        other = kern(ref)
        varying[w] = sum(base.get(k, 0) != other.get(k, 0) for k in base.keys() | other.keys())
        face = freetype.Face(str(path), index=i << 16)
        assert face.style_name.decode() == style and face.get_var_design_coords() == (w,)
        assert all(face.get_char_index(cp) == ref.getGlyphID(g) for cp, g in ref.getBestCmap().items())
        shifts = sample(directory, vf, w, face, ref, ref, geometry)
        differences[w] = sum(shifts.get(k, 0) != other.get(k, 0) for k in shifts.keys() | other.keys())
        assert not differences[w], (directory, w, differences[w])
    face = freetype.Face(str(path))
    for lo, hi in zip(STYLES, list(STYLES)[1:]):
        w = (lo+hi)//2
        face.set_var_design_coords((w,))
        sample(directory, vf, w, face, refs[lo], refs[hi], geometry)
    print(directory.name, len(data), 'bytes, geometry findings', len(geometry), flush=True)
    return dict(bytes=len(data), glyphs=len(vf.getGlyphOrder()), geometry=geometry,
                regularKernPairs=len(base), variableKernPairs=len(defaults),
                varyingKernPairs=varying, differingKernPairs=differences)


def sample(directory, vf, w, face, left, right, geometry):
    instance = instantiateVariableFont(vf, {'wght': w}, optimize=False, updateFontNames=left is right)
    if left is right:
        assert instance.getBestCmap() == left.getBestCmap()
        assert instance.getGlyphOrder() == left.getGlyphOrder()
        for field in ('sTypoAscender','sTypoDescender','usWinAscent','usWinDescent','sxHeight'):
            assert getattr(instance['OS/2'],field) == getattr(left['OS/2'],field), (directory,w,field)
        assert instance['hhea'].ascent == left['hhea'].ascent
        assert instance['hhea'].descent == left['hhea'].descent
        outlines = vf.getGlyphSet(location={'wght':w})
        for glyph, (advance, _) in left['hmtx'].metrics.items():
            assert abs(outlines[glyph].width-advance) < .01
        for name_id in (1, 2, 4, 6):
            assert instance['name'].getDebugName(name_id) == left['name'].getDebugName(name_id)
        assert instance['head'].macStyle == left['head'].macStyle
        assert instance['OS/2'].fsSelection & 32 == left['OS/2'].fsSelection & 32
    assert instance['OS/2'].usWeightClass == w
    for gid, glyph in enumerate(instance.getGlyphOrder()):
        where = f'{directory.name} {w} {glyph}'
        compare(instance, face, gid, glyph, left, right, where)
        if left is not right:
            pen = LATIN['SampledContours']()
            instance['glyf'][glyph].draw(pen, instance['glyf'])
            LATIN['check_contours'](pen.rings, lambda msg: geometry.append(f'{where} {msg}'))
    shifts = positioning(instance)
    if left is not right:
        a, b = kern(left), kern(right)
        for key in shifts.keys() | a.keys() | b.keys():
            midpoint = (a.get(key,0)+b.get(key,0))/2
            assert abs(shifts.get(key,0)-midpoint) <= .51, (directory,w,key,midpoint)
    return shifts


if __name__ == '__main__':
    source = Path(sys.argv[1])
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else source/'variable'
    dirs = [out/'context', out/'pairs']
    for group in ('upright', 'slanted', 'validation', 'mixed'):
        packets = sorted((source/group).glob('*.packet'))
        assert len(packets) == 5, group
        dirs.extend(out/(group+'-'+p.stem) for p in packets)
    results = {d.name: audit(d) for d in dirs}
    (out/'report.json').write_text(json.dumps(results, indent=2)+'\n')
    findings = [msg for result in results.values() for msg in result['geometry']]
    assert not findings, (len(findings), findings[:10])
    print('22 variable fonts checked at five masters and four midpoints. GPOS matches static kerning.')
