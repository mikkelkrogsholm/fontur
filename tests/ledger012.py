"""Write the selected local measurements to a Markdown review table."""
import json
import sys
from pathlib import Path

columns = ['caps','lower','extra','export','points','svg','ttf','latinPoints','latinSVG','latinTTF','latinExport']
limits = dict(caps=76,lower=65,extra=70,export=99.85)
out = ['# Per-design measurements', '', 'All overlaps are percentages. SVG and TTF sizes are bytes. The first point and size columns refer to the compact set.','']
for trial in sys.argv[1:]:
    report = json.loads(Path(f'build/012/{trial}/summary.json').read_text())
    missing = [k for k,v in limits.items() if report['mean'][k]<v]
    out += [f'## Trial {trial}', '', 'Below target — '+', '.join(missing) if missing else 'All four mean thresholds met.', '',
            '| Design | Caps | Lower | Extras | Compact 448 | Points | SVG | TTF | Latin points | Latin SVG | Latin TTF | Latin 448 |',
            '| --- |'+' ---: |'*len(columns)]
    for name,row in [*report['designs'].items(),('**Mean**', report['mean'])]:
        out.append('| '+name+' | '+' | '.join(str(row[k]) for k in columns)+' |')
    out.append('')
Path('docs/0.12/results.md').write_text('\n'.join(out)+'\n')
