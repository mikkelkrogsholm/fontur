"""Independent check of the TTF files created by tests/measure.cjs."""
from pathlib import Path
from sys import argv
from io import BytesIO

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
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    assert len({cmap[cp] for cp in range(65, 91)}) == 26
    expected = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ0123456789.,:-!?@'
    letters = [c for c in expected if ord(c) in cmap]
    if '--complete' in argv:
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
        # Q can use a separate tail contour. R may be an open design.
        if letter not in 'QR':
            holes = 2 if letter in 'BØÅ8' else int(letter in 'ADOPÆ0469@')
            assert sum(a > 0 for a in areas) == holes, (file, letter, areas)
    out = BytesIO()
    font.save(out)
    out.seek(0)
    assert TTFont(out).getBestCmap() == cmap
    print(file.name, len(letters), 'mappings, bounds, contours and round trip passed')


if __name__ == '__main__':
    files = sorted(Path(argv[1]).glob('*.ttf'))
    assert len(files) == (3 if Path(argv[1]).name == 'docs' else 5)
    for file in files:
        verify(file)
