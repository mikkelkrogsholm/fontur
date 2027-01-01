"""Verify direct outline fidelity and shared vertical metrics on ten designs."""
import json
from pathlib import Path
import sys
from fontTools.ttLib import TTFont

dest = Path(sys.argv[1]) / 'vector'
result = json.loads((dest / 'proof.json').read_text())
assert len(result) == 30
for key, row in result.items():
    kind = key.split('-')[-1]
    assert len(row['scores']) == {'seed': 6, 'alphabet': 29, 'full': 46}[kind]
    assert row['minimum'] >= 98 and row['overlap'] >= 99, (key, row)
    if kind == 'alphabet':
        with TTFont(dest / 'latin' / (key + '.ttf')) as font:
            top = {ch: font['glyf'][font.getBestCmap()[ord(ch)]].yMax for ch in 'T01h'}
            assert max(top.values()) - min(top.values()) <= 3, (key, top)
            print(key, top)
