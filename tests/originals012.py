"""Check supplied path coordinates, advances and provenance across measured builds."""
import sys
import struct
from pathlib import Path

root = Path('build/012')
def supplied(path):
    data = path.read_bytes()
    words = struct.unpack('<' + str(len(data)//4) + 'i',data)
    result = {}
    i = 0
    while i < len(words):
        cp, advance, count, made = words[i:i+4]
        assert count >= 3 and made in (0,1) and advance > 0
        j = i + 4 + 3*count
        if not made:
            assert cp not in result
            result[cp] = words[i:j]
        i = j
    assert i == len(words) and set(result) == set(map(ord,'KONTUR'))
    return result

originals = {p.relative_to(root/'00'): supplied(p) for p in (root/'00').glob('*/*.packet')}
assert len(originals) == 20
for trial in sys.argv[1:]:
    for path, records in originals.items():
        assert supplied(root/trial/path) == records, (trial,path)
    print(trial, 'all 120 supplied records identical')
