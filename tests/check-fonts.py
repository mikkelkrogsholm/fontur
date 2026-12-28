"""Independent check of the TTF files created by tests/measure.cjs."""
from pathlib import Path
from sys import argv
from io import BytesIO
import json

from fontTools.ttLib import TTFont
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.recordingPen import RecordingPen


def contours(glyphs, name):
    recording = RecordingPen()
    glyphs[name].draw(recording)
    for operation, args in recording.value:
        if operation == "moveTo":
            pen = AreaPen(glyphs)
        getattr(pen, operation)(*args)
        if operation == "closePath":
            yield pen.value


def verify(file):
    font = TTFont(file, checkChecksums=2)
    for tag in font.keys()[1:]:
        font[tag]
    ink = font['name'].getDebugName(1) == 'Fontur Ink'
    if file.name == 'Fontur-Ink.ttf':
        assert ink
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    assert len({cmap[cp] for cp in range(65, 91)}) == 26
    expected = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ0123456789.,:-!?@'
    letters = [c for c in expected if ord(c) in cmap]
    if ink or '--complete' in argv:
        assert len(letters) == len(expected), (file, letters)
        assert font['maxp'].numGlyphs == len(letters) + 2
        assert glyphs[cmap[32]].width == 290
        assert len({glyphs[cmap[cp]].width for cp in range(48, 58)}) == 1
    assert len({cmap[ord(c)] for c in letters}) == len(letters)
    for letter in letters:
        cp = ord(letter)
        if letter.isalpha():
            assert cmap[cp] == cmap[ord(letter.lower())]
        name = cmap[cp]
        glyph = font['glyf'][name]
        areas = list(contours(glyphs, name))
        assert any(a < 0 for a in areas) and sum(areas) < 0, (file, letter, areas)
        assert glyph.xMin >= -10 and glyph.xMax <= glyphs[name].width + 10, (file, letter, 'width')
        assert glyph.yMin >= -180 and glyph.yMax <= 920, (file, letter, 'height')
        assert font['head'].yMin <= glyph.yMin and glyph.yMax <= font['head'].yMax, (file, letter, 'head bounds')
        if ink:
            assert 0 <= glyph.xMin < glyph.xMax <= glyphs[name].width, (file, letter, 'width')
            assert -50 <= glyph.yMin < glyph.yMax <= 770, (file, letter, 'height')
            holes = 2 if letter in 'ABMYØÅ8' else int(letter in 'DOPQRVÆ0469@')
            assert sum(a > 0 for a in areas) == holes, (file, letter, areas)
        # Standard workshops can use a separate Q tail or an open R.
        elif letter not in 'QR':
            holes = 2 if letter in 'BØÅ8' else int(letter in 'ADOPÆ0469@')
            assert sum(a > 0 for a in areas) == holes, (file, letter, areas)
    if ink:
        verify_ink(font, cmap, expected)
    out = BytesIO()
    font.save(out)
    out.seek(0)
    assert TTFont(out).getBestCmap() == cmap
    print(file.name, len(letters), 'mappings, bounds, contours and round trip passed')


def verify_ink(font, cmap, expected):
    assert font['name'].getDebugName(2) == 'Regular'
    assert font['head'].unitsPerEm == 1000
    assert set(cmap) == set(map(ord, expected + expected[:29].lower() + ' '))
    rows = json.loads((Path(__file__).resolve().parents[1] / 'examples' / 'ink.json').read_text())
    assert len(rows) == len(expected) and {row[0] for row in rows} == set(map(ord, expected))
    assert {chr(cp) for cp, _, _, made, *_ in rows if not made} == set('KMRUY')
    assert sum(row[2] for row in rows) == 3055
    for cp, width, count, made, *words in rows:
        assert made in (0, 1)
        name = cmap[cp]
        glyph = font['glyf'][name]
        coordinates, endpoints, flags = glyph.getCoordinates(font['glyf'])
        assert count == len(coordinates) and len(words) == 3 * count
        points = list(zip(words[::3], words[1::3], words[2::3]))
        assert list(coordinates) == [(x, y) for x, y, _ in points], chr(cp)
        assert list(flags) == [flag & 1 for _, _, flag in points], chr(cp)
        assert endpoints == [i for i, (_, _, flag) in enumerate(points) if flag & 2], chr(cp)
        assert font['hmtx'][name] == (width, glyph.xMin), chr(cp)


if __name__ == '__main__':
    files = sorted(Path(argv[1]).glob('*.ttf'))
    assert len(files) == (4 if Path(argv[1]).name == 'docs' else 5)
    for file in files:
        verify(file)
