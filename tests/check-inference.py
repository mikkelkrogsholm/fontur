"""Report ten KONTUR trials, checking paired controls and supplied glyphs."""
from pathlib import Path
from statistics import mean
import json
import sys

def read(path):
    return json.loads(path.read_text())

def rows(root):
    result = {}
    for group in ('upright', 'slanted'):
        folder = root / group
        scores = read(folder / 'measure.json')
        latin = read(folder / 'latin.json')['designs']
        assert len(scores) == len(latin) == 5
        for r, l in zip(scores, latin):
            name = r['name']
            assert name == l['name'] and l['coverage']['mapped'] == 350
            assert r['count'] == r['distinct'] == 46
            assert len(r['score']) == 46
            hidden = [r['score'][c] for c in 'ABCDEFGHIJLMPQSVWXYZ']
            assert abs(mean(hidden) - r['hidden']) < .00501
            result[group + '/' + name] = {
                'hidden': r['hidden'], 'lower': l['lowercase']['all']['mean'],
                'extra': r['extra'], 'points': r['points'], 'ttf': r['bytes'], 'svg': r['svgBytes'],
                'latin_points': l['points'], 'latin_ttf': l['ttfBytes'], 'latin_svg': l['svgBytes'],
                'export': r['proofMatch'], 'latin_export': l['exportOverlap448']['mean'],
                'originals': r['originals'], 'source': l['sourceHash']}
    assert len(result) == 10
    return result

baseline, candidate = map(Path, sys.argv[1:3])
raster = rows(baseline)
initial = rows(baseline / 'vector/seed')
vector = rows(candidate / 'vector/seed')
assert rows(candidate) == raster
for group in ('upright', 'slanted'):
    for path in (baseline / group).rglob('*'):
        if path.suffix in ('.ttf', '.svg', '.png', '.packet'):
            assert path.read_bytes() == (candidate / path.relative_to(baseline)).read_bytes(), path
for name, r in vector.items():
    assert r['source'] == initial[name]['source'] == raster[name]['source']
    assert r['originals'] == initial[name]['originals'], name
    print(name, raster[name]['hidden'], initial[name]['hidden'], *list(r.values())[:-2])
for label, data in [('raster', raster), ('initial', initial), ('candidate', vector)]:
    print(label, {k: round(mean(row[k] for row in data.values()), 3)
                  for k in next(iter(data.values())) if k not in ('originals', 'source')})
for prefix in ('upright', 'slanted', ''):
    gains = [r['hidden'] - raster[k]['hidden'] for k, r in vector.items() if k.startswith(prefix)]
    print(prefix or 'total', round(mean(gains), 3), 'points, wins', sum(g > 0 for g in gains), '/', len(gains))
    if '--require-win' in sys.argv:
        assert mean(gains) > 0
