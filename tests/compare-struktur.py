"""Compare the two ten-design runs, including direct glyph record hashes."""
from collections import Counter
import json
from pathlib import Path
import sys

reference, trial = map(Path, sys.argv[1:])
counts = Counter()
for source in sorted(reference.rglob('*')):
    if not source.is_file() or source.suffix not in {'.svg', '.ttf', '.png', '.json', '.packet', '.sha256'}:
        continue
    target = trial / source.relative_to(reference)
    if source.name == 'measure.json':
        def stable(path):
            rows = json.loads(path.read_text())
            assert len(rows) == 5
            return [{k: v for k, v in row.items() if k != 'ms'} for row in rows]
        assert stable(source) == stable(target), target
    else:
        assert source.read_bytes() == target.read_bytes(), target
    counts[source.suffix] += 1
assert counts == {'.ttf': 128, '.png': 28, '.svg': 20, '.json': 11, '.packet': 10, '.sha256': 1}, counts
print('All outputs match, excluding compact benchmark timings', counts)
