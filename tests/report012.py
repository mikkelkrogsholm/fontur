"""Summarise the locked KONTUR-only benchmark without excluding failed designs."""
import json,sys
from pathlib import Path
from statistics import mean
root=Path('build/012')
def read(p):
    return json.loads(p.read_text())
def load(trial):
    result={}
    digests=set()
    for group,manifest in [('upright','five'),('slanted','validation-07'),('validation','vector-validation'),('mixed','vector-012')]:
        d=root/trial/group
        m=read(d/'measure.json')
        l=read(d/'latin.json')['designs']
        assert len(l)==len(m)==5
        for (name,_,digest),r,t in zip(read(Path('tests/designs/'+manifest+'.json')),m,l):
            assert name==r['name']==t['name'] and digest==t['sourceHash']
            if digest in digests:
                raise ValueError(f"Duplicate source in {group}/{name}")
            digests.add(digest)
            assert r['count']==r['distinct']==46 and t['coverage']['mapped']==350
            assert t['lowercase']['all']['drawnCount']==t['lowercase']['all']['referenceCount']
            result[group+'/'+name]=dict(caps=r['hidden'],lower=t['lowercase']['all']['mean'],extra=r['extra'],export=r['proofMatch'],points=r['points'],ttf=r['bytes'],svg=r['svgBytes'],latinPoints=t['points'],latinTTF=t['ttfBytes'],latinSVG=t['svgBytes'],latinExport=t['exportOverlap448']['mean'],originals=r['originals'],scores={**r['score'],**{k:v['score'] for k,v in t['lowercase']['byChar'].items()}})
    assert len(digests)==len(result)==20
    return result
base=load('00')
for trial in sys.argv[1:]:
    rows=load(trial)
    keys=list(next(iter(rows.values())))[:-2]
    print('trial',trial,*keys)
    for k,r in rows.items():
        assert r['originals']==base[k]['originals']
        print(k,*[r[f] for f in keys])
    summary={k:round(mean(r[k] for r in rows.values()),4) for k in keys}
    print('mean',trial,summary)
    print(' '.join(k+str(round(mean(r['scores'][k] for r in rows.values() if r['scores'][k]!=None))) for k in 'ABCDEFGHIJLMPQSVWXYZabcdefghijklmnopqrstuvwxyzæøåÆØÅ0123456789.,:-!?@'))
    (root/trial/'summary.json').write_text(json.dumps(dict(mean=summary,designs=rows),indent=2)+'\n')
