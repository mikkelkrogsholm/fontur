"""Inspect exported outlines and shape the same strings as the Blood preview."""

import ctypes as C
import ctypes.util
import json
from pathlib import Path
import struct
import sys

from fontTools.ttLib import TTFont


class GlyphInfo(C.Structure):
    _fields_ = [(name, C.c_uint32) for name in ('gid', 'mask', 'cluster', 'var1', 'var2')]


class GlyphPosition(C.Structure):
    _fields_ = [(name, C.c_int32) for name in ('advance', 'y_advance', 'x', 'y', 'var')]


class Feature(C.Structure):
    _fields_ = [(name, C.c_uint32) for name in ('tag', 'value', 'start', 'end')]


hb = C.CDLL(ctypes.util.find_library('harfbuzz') or 'libharfbuzz.so.0')
P, U, I, S = C.c_void_p, C.c_uint32, C.c_int, C.c_char_p


def bind(name, result, *args):
    function = getattr(hb, 'hb_' + name)
    function.restype, function.argtypes = result, args
    return function


blob_create = bind('blob_create', P, S, U, I, P, P)
blob_destroy = bind('blob_destroy', None, P)
face_create = bind('face_create', P, P, U)
face_destroy = bind('face_destroy', None, P)
font_create = bind('font_create', P, P)
font_destroy = bind('font_destroy', None, P)
font_funcs = bind('ot_font_set_funcs', None, P)
buffer_create = bind('buffer_create', P)
buffer_destroy = bind('buffer_destroy', None, P)
buffer_add = bind('buffer_add_utf32', None, P, C.POINTER(U), I, U, I)
guess = bind('buffer_guess_segment_properties', None, P)
set_script = bind('buffer_set_script', None, P, U)
script_from_string = bind('script_from_string', U, S, I)
shape = bind('shape', None, P, P, C.POINTER(Feature), U)
infos = bind('buffer_get_glyph_infos', C.POINTER(GlyphInfo), P, C.POINTER(U))
positions = bind('buffer_get_glyph_positions', C.POINTER(GlyphPosition), P, C.POINTER(U))


def shape_text(font, text, script, enabled=True):
    buf = buffer_create()
    try:
        buffer_add(buf, (U * len(text))(*map(ord, text)), len(text), 0, len(text))
        set_script(buf, script_from_string(script, -1))
        guess(buf)
        off = Feature(int.from_bytes(b'calt', 'big'), 0, 0, 0xffffffff)
        shape(font, buf, None if enabled else C.byref(off), 0 if enabled else 1)
        count = U()
        found = infos(buf, C.byref(count))
        pos = positions(buf, None)
        assert [found[i].cluster for i in range(count.value)] == list(range(len(text))), text
        return [(found[i].gid, pos[i].advance) for i in range(count.value)]
    finally:
        buffer_destroy(buf)


def verify(dir_name, run):
    name = run['name']
    base_file = dir_name / (name + '-base.ttf')
    varied_file = dir_name / (name + '.ttf')
    data = varied_file.read_bytes()
    assert sum(word[0] for word in struct.iter_unpack('>I', data)) & 0xffffffff == 0xb1b0afba
    with TTFont(base_file, checkChecksums=2) as base, TTFont(varied_file, checkChecksums=2) as font:
        for table in font.reader.keys():
            font.reader[table]
        cmap = font.getBestCmap()
        assert font.reader['cmap'] == base.reader['cmap']
        assert 'GSUB' not in base
        gsub = font['GSUB'].table
        assert [r.ScriptTag for r in gsub.ScriptList.ScriptRecord] == ['DFLT', 'latn']
        assert all(r.Script.DefaultLangSys.FeatureIndex == [0] for r in gsub.ScriptList.ScriptRecord)
        assert [r.FeatureTag for r in gsub.FeatureList.FeatureRecord] == ['calt']
        assert gsub.FeatureList.FeatureRecord[0].Feature.LookupListIndex == [0]
        assert [l.LookupType for l in gsub.LookupList.Lookup][0] == 6
        assert all(l.LookupType == 1 for l in gsub.LookupList.Lookup[1:])
        originals = base.getGlyphOrder()
        order = font.getGlyphOrder()
        assert order[:len(originals)] == originals
        assert font.reader['glyf'].startswith(base.reader['glyf'])
        assert len(order) == len(originals) + len(run['alternates'])
        assert font['maxp'].numGlyphs == font['hhea'].numberOfHMetrics == len(order)
        assert len(font['loca'].locations) == len(order) + 1
        assert font['loca'].locations[-1] == len(font.reader['glyf'])
        assert all(font['hmtx'][glyph] == base['hmtx'][glyph] for glyph in originals)
        alt_gids = {}
        for i, record in enumerate(run['alternates'], len(originals)):
            code, advance, points, _ = record[:4]
            assert order[i] not in cmap.values()
            original = cmap[code]
            assert font['hmtx'][order[i]][0] == advance
            coords, ends, flags = font['glyf'][order[i]].getCoordinates(font['glyf'])
            assert list(coords) == list(zip(record[4::3], record[5::3]))
            assert list(ends) == [i for i, flags in enumerate(record[6::3]) if flags & 2]
            assert list(flags) == [f & 1 for f in record[6::3]]
            assert len(coords) == points
            alt_gids.setdefault(font.getGlyphID(original), []).append(i)
        drawn = [font['glyf'][glyph] for glyph in order if font['glyf'][glyph].numberOfContours]
        for axis in ['x', 'y']:
            for edge, aggregate in [('Min', min), ('Max', max)]:
                field = axis + edge
                assert getattr(font['head'], field) == aggregate(getattr(g, field) for g in drawn), field
        assert font['maxp'].maxPoints == max(len(g.coordinates) for g in drawn)
        assert font['maxp'].maxContours == max(g.numberOfContours for g in drawn)
        widths = [font['hmtx'][g][0] for g in order]
        hhea = font['hhea']
        os2 = font['OS/2']
        assert os2.xAvgCharWidth == (sum(widths) + len(widths)//2)//len(widths)
        assert hhea.advanceWidthMax == max(widths)
        assert hhea.minLeftSideBearing == min(g.xMin for g in drawn)
        assert hhea.minRightSideBearing == min(font['hmtx'][name][0] - font['glyf'][name].xMax
                                               for name in order if font['glyf'][name].numberOfContours)
        assert hhea.xMaxExtent == max(g.xMax for g in drawn)
        assert hhea.ascent >= font['head'].yMax and hhea.descent <= font['head'].yMin
        assert (os2.sTypoAscender, os2.sTypoDescender, os2.usWinAscent, os2.usWinDescent) == (
            hhea.ascent, hhea.descent, hhea.ascent, -hhea.descent)
        blob = blob_create(data, len(data), 0, None, None)
        hb_face = face_create(blob, 0)
        hb_font = font_create(hb_face)
        font_funcs(hb_font)
        try:
            for text, choices in run['previews']:
                nominal, expected = [], []
                for c, selected in zip(text, choices, strict=True):
                    glyph = cmap.get(ord(c), '.notdef')
                    gid = font.getGlyphID(glyph)
                    adv = font['hmtx'][glyph][0]
                    nominal.append((gid, adv))
                    actual = alt_gids[gid][selected - 1] if selected else gid
                    expected.append((actual, font['hmtx'][order[actual]][0]))
                # HarfBuzz splits a legacy kern adjustment across the two advances.
                if 'kern' in font:
                    pairs = font['kern'].kernTables[0].kernTable
                    for sequence in [nominal, expected]:
                        for j in range(1,len(sequence)):
                            a, left = sequence[j-1]
                            b, right = sequence[j]
                            k = pairs.get((order[a],order[b]),0)
                            sequence[j-1] = (a, left + k//2)
                            sequence[j] = (b, right + k-k//2)
                for script in [b'Latn', b'Cyrl']:
                    assert shape_text(hb_font, text, script) == expected, (name, script, text, expected, shape_text(hb_font, text, script))
                    assert shape_text(hb_font, text, script, False) == nominal, (name, script, text, nominal)
        finally:
            font_destroy(hb_font)
            face_destroy(hb_face)
            blob_destroy(blob)
        distinct = len({tuple(record[4:]) for record in run['alternates']})
        print(f'{name}: {len(order)} glyphs, {len(alt_gids)} varied letters, '
              f'{len(run["alternates"])} forms ({distinct} distinct outlines), '
              f'{sum(len(g.coordinates) for g in drawn)} points, '
              f'{len(data)} bytes, {len(run["previews"])} shaping cases')


def packet(path):
    """Recover a measurement font's exact outline order and advances."""
    with TTFont(path) as font:
        codes = {}
        for cp, name in sorted(font.getBestCmap().items()):
            codes.setdefault(name, cp)
        records = []
        for glyph in font.getGlyphOrder()[2:]:
            coords, ends, flags = font['glyf'][glyph].getCoordinates(font['glyf'])
            record = [codes[glyph], font['hmtx'][glyph][0], len(coords), 1]
            for i, ((x, y), flag) in enumerate(zip(coords, flags, strict=True)):
                record.extend((x, y, (flag & 1) | (2 if i in ends else 0)))
            records.append(record)
        return records


def main():
    if sys.argv[1] == '--records':
        print(json.dumps(packet(sys.argv[2])))
        return
    directory = Path(sys.argv[1])
    for run in json.loads((directory / 'context.json').read_text()):
        verify(directory, run)


if __name__ == '__main__':
    main()
