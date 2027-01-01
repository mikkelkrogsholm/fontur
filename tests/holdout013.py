"""Compare offline workshops on the frozen ten-family holdout and two reserves.

Run from Fontur with npm ci, Playwright Chromium and the trial012 Python
dependencies installed. FONTUR_HOLDOUT_FONTS defaults to /usr/share/fonts.
Keep all generated seeds and specimens local. Use a fresh build directory.
Contour rejections are reported separately from post-export strict failures.
The optional --quadratic pass changes SVG encoding for diagnostics only.
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import os
from pathlib import Path
from statistics import mean
import struct
import subprocess
import sys

tests = Path(__file__).resolve().parent
repo = tests.parent
manifest = tests / 'designs/holdout-013.json'
frozen = '6fa4e3a437516459cdf77f9c563093f22fd6a07d35ec559a3d72f1fae00b69f5'
reserves = tests / "designs/holdout-reserves-013.json"
extra = "8758f5ac405caa567a3edc146ff784b6613960328fff21edfbfd64f5d1733136"
fonts = Path(os.environ.get('FONTUR_HOLDOUT_FONTS', '/usr/share/fonts')).resolve()
env = dict(os.environ, FONTUR_FONTS=str(fonts))


def read(path):
    return json.loads(path.read_text())


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def measure(job):
    work, group, kind = job
    out = work / group
    sources = out / 'manifest.json'
    if kind == 'compact':
        args = ['node', tests/'measure.cjs', out, '--extended', sources]
    else:
        args = ['node', tests/'latin.cjs', out, sources, '--packets', '--report-rejected']
    log = out / (kind+'.log')
    with log.open('w') as stream:
        result = subprocess.run(args, cwd=work, env=env, stdout=stream, stderr=subprocess.STDOUT)
    if (kind == 'compact' and result.returncode == 1 and (out/'measure.json').exists()
            and 'Close contours, separate touching edges' in log.read_text()):
        # measure.cjs records successful designs and flags any rejected seed.
        # Only paired, explicit contour rejections are allowed in report().
        return
    if result.returncode:
        raise RuntimeError(f'{log}\n{log.read_text()}')


def supplied(path):
    data = path.read_bytes()
    words = struct.unpack('<' + str(len(data)//4) + 'i', data)
    result = {}
    i = 0
    while i < len(words):
        cp, advance, count, made = words[i:i+4]
        assert count >= 3 and made in (0, 1) and advance > 0
        j = i + 4 + 3*count
        if not made:
            assert cp not in result
            result[cp] = words[i:j]
        i = j
    assert i == len(words) and set(result) == set(map(ord, 'KONTUR'))
    return result


def inspect(job):
    work, name, compact, latin = job
    if 'rejected' in latin:
        assert name not in compact
        assert name+' '+latin['rejected'] in (work/'compact.log').read_text()
        return dict(status='rejected', reason=latin['rejected'])
    c = compact[name]
    lower = latin['lowercase']
    assert c['count'] == c['distinct'] == 46 and latin['coverage']['mapped'] == 350
    assert lower['all']['drawnCount'] == lower['all']['referenceCount']
    check = subprocess.run([sys.executable, tests/'check-latin.py', name+'.ttf'],
                           cwd=work/'latin', capture_output=True, text=True)
    diagnostics = check.stdout + check.stderr
    (work/(name+'.strict.log')).write_text(diagnostics)
    scores = {**c['score'], **{ch: v['score'] for ch,v in lower['byChar'].items()}}
    metrics = dict(caps=c['hidden'], lower=lower['all']['mean'], ascii=lower['ascii']['mean'],
                   extra=c['extra'], export=c['proofMatch'], points=c['points'], ttf=c['bytes'],
                   svg=c['svgBytes'], latinPoints=latin['points'], latinTTF=latin['ttfBytes'],
                   latinSVG=latin['svgBytes'], latinExport=latin['exportOverlap448']['mean'])
    return dict(status='exported', strict=check.returncode == 0, diagnostics=diagnostics,
                metrics=metrics, scores=scores, lowerCount=lower['all']['referenceCount'],
                originalHash=c['originals'], coreHash=latin['coreHash'])


def report(root):
    results = {}
    primary = {row[0] for row in read(manifest)}
    jobs = {}
    for group in ('upright','slanted'):
        for label in ('base','next'):
            work = root/label/group
            compact = {v['name']:v for v in read(work/'measure.json')}
            latin = read(work/'latin.json')['designs']
            inputs = read(work/'manifest.json')
            assert len(inputs) == len(latin)
            for (name, _, source), item in zip(inputs, latin):
                assert name == item['name'] and source == item['sourceHash']
                jobs[name,label] = (work, name, compact, item)
    with ThreadPoolExecutor(max_workers=4) as pool:
        checks = dict(zip(jobs, pool.map(inspect,jobs.values())))
    for name, _, _ in read(manifest)+read(reserves):
        a,b = (checks[name,label] for label in ('base','next'))
        row = dict(panel='primary' if name in primary else 'reserve', base=a, next=b,
                   seedHash=digest(root/'holdout'/(name+'-seed.svg')))
        results[name] = row
        if 'rejected' in (a['status'],b['status']):
            print(name, a['status'], b['status'])
            continue
        old, new = (jobs[name,label][0] / (name+'.packet') for label in ('base','next'))
        row['originalsMatch'] = supplied(old) == supplied(new)
        assert row['originalsMatch'] and a['originalHash'] == b['originalHash']
        assert a['lowerCount'] == b['lowerCount']
        row['delta'] = {k: round(b['metrics'][k]-v,4) for k,v in a['metrics'].items()}
        row['letters'] = {ch: round(b['scores'][ch]-v,2) for ch,v in a['scores'].items()
                          if v is not None and b['scores'][ch] != v}
        m = b['metrics']
        print(name, a['metrics']['lower'], m['lower'], row['delta']['lower'],
              'strict', a['strict'], b['strict'], 'Latin points, TTF, SVG',
              m['latinPoints'],m['latinTTF'],m['latinSVG'],row['letters'])
    summaries = {}
    for panel in ('primary','reserve','combined'):
        cohort = [r for r in results.values() if panel == 'combined' or r['panel'] == panel]
        pairs = [r for r in cohort if 'delta' in r]
        stats = dict(selected=len(cohort),paired=len(pairs),
                     wins=sum(r['delta']['lower']>0 for r in pairs),
                     losses=sum(r['delta']['lower']<0 for r in pairs))
        for label in ('base','next'):
            stats[label+'Rejected'] = [name for name,r in results.items()
                                       if r in cohort and r[label]['status'] == 'rejected']
            stats[label+'Invalid'] = [name for name,r in results.items()
                                      if r in cohort and r[label].get('strict') is False]
            stats[label] = {k:round(mean(r[label]['metrics'][k] for r in pairs),4)
                            for k in (pairs[0][label]['metrics'] if pairs else [])}
        summaries[panel] = stats
        print(panel, stats)
    (root/'comparison.json').write_text(json.dumps(dict(inputs=read(root/'inputs.json'),
        panels=summaries,designs=results),ensure_ascii=False,indent=2)+'\n')
    if summaries['combined']['nextInvalid']:
        sys.exit('Strict contour findings. See *.strict.log and comparison.json.')
    if set(summaries['combined']['nextRejected']) - set(summaries['combined']['baseRejected']):
        sys.exit('New source rejection. See comparison.json.')


def run():
    quadratic = '--quadratic' in sys.argv
    if quadratic:
        sys.argv.remove('--quadratic')
    if len(sys.argv) != 4:
        sys.exit('Usage: python3 tests/holdout013.py BASE/Fontur.html NEXT/Fontur.html build/holdout-run [--quadratic]')
    old, new, root = [Path(p).resolve() for p in sys.argv[1:]]
    if digest(manifest) != frozen or digest(reserves) != extra:
        sys.exit('Holdout selection differs from the frozen manifest')
    rows = read(manifest)
    supplemental = read(reserves)
    root.mkdir(parents=True, exist_ok=False)
    seeds = root/'holdout'
    env.update(SHEET_DIR=str(seeds), SHEET_SUFFIX='-seed', VECTOR_SEEDS=str(seeds))
    engines = {}
    jobs = []
    for label, src in [('base',old),('next',new)]:
        work = root/label
        work.mkdir()
        (work/'Fontur.html').write_bytes(src.read_bytes())
        engines[label] = digest(work/'Fontur.html')
        for group, group_rows in [('upright',rows[:5]+supplemental[:1]),('slanted',rows[5:]+supplemental[1:])]:
            out = work/group
            out.mkdir()
            (out/'manifest.json').write_text(json.dumps(group_rows,indent=2))
            jobs.extend((work,group,kind) for kind in ['compact','latin'])
    (root/'inputs.json').write_text(json.dumps(dict(manifest=frozen,reserves=extra,html=engines,quadratic=quadratic),indent=2))
    subprocess.run([sys.executable, tests/'sheet-sources.py', root, '--holdout-013'] + (['--quadratic'] if quadratic else []),
                   cwd=repo, env=env, check=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(measure,jobs))
    report(root)


if __name__ == '__main__':
    run()
