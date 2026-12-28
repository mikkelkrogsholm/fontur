"""Read real Unicode cmap mappings, outlines and advances for tests/latin.cjs."""
import base64
from hashlib import sha256
from io import BytesIO
import json
from sys import argv

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont


def inspect(file, remap_soft_hyphen):
    font = TTFont(file)
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()
    drawings = {}
    mapping = {}
    for cp, name in cmap.items():
        glyph_id = font.getGlyphID(name)
        if cp > 0xFFFF or glyph_id == 0:
            continue
        if name not in drawings:
            pen = DecomposingRecordingPen(glyphs)
            glyphs[name].draw(pen)
            # Ignore glyph names, IDs and instructions. Compare the drawn outlines.
            drawings[name] = sha256(repr(pen.value).encode()).hexdigest() if pen.value else None
        mapping[chr(cp)] = [glyph_id, glyphs[name].width, drawings[name]]

    metrics = {'units': font['head'].unitsPerEm, 'mapping': mapping}
    # Browsers hide U+00AD in unbroken text. Remap its actual glyph to a
    # private-use code point in a separate proof font, never the saved export.
    if remap_soft_hyphen and mapping.get('\u00AD', [None, None, None])[2]:
        for table in font['cmap'].tables:
            if table.isUnicode() and 0x00AD in table.cmap:
                table.cmap[0xE000] = table.cmap[0x00AD]
        out = BytesIO()
        font.recalcTimestamp = False
        font.save(out)
        metrics['softHyphenProof'] = base64.b64encode(out.getvalue()).decode('ascii')
    return metrics


if __name__ == '__main__':
    print(json.dumps(inspect(argv[1], '--soft-hyphen-proof' in argv)))
