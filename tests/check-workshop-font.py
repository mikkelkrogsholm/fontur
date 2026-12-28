"""Compare a workshop TTF download against the active drawings sent on stdin."""
import json
import sys

from fontTools.ttLib import TTFont


packet = json.load(sys.stdin)
records = {}
start = 0
while start < len(packet):
    cp, advance, count, _ = packet[start:start + 4]
    end = start + 4 + 3 * count
    assert cp not in records and count > 0 and end <= len(packet), f'U+{cp:04X}: malformed record'
    records[cp] = (advance, list(zip(packet[start + 4:end:3], packet[start + 5:end:3],
                                     packet[start + 6:end:3])))
    start = end

with TTFont(sys.argv[1]) as font:
    cmap = font.getBestCmap()
    spaces = {0x20, 0xA0}
    assert len(records) == 348 and set(cmap) == set(records) | spaces
    assert len({cmap[cp] for cp in records}) == 348
    glyf = font['glyf']
    metrics = font['hmtx']
    for cp in spaces:
        assert glyf[cmap[cp]].numberOfContours == 0 and metrics[cmap[cp]] == (290, 0)
    assert cmap[0x20] == cmap[0xA0]
    for cp, (advance, points) in records.items():
        name = cmap[cp]
        coords, ends, flags = glyf[name].getCoordinates(glyf)
        assert metrics[name] == (advance, min(p[0] for p in points)), f'U+{cp:04X}: incorrect metrics'
        assert list(coords) == [(x, y) for x, y, _ in points], f'U+{cp:04X}: incorrect outline points'
        assert list(ends) == [i for i, (_, _, f) in enumerate(points) if f & 2], f'U+{cp:04X}: incorrect contours'
        assert [f & 1 for f in flags] == [f & 1 for _, _, f in points], f'U+{cp:04X}: incorrect point flags'
