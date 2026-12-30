"""Measure geometry, name linkage and weight progression in all exported families."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.areaPen import AreaPen
import subprocess,sys,json
styles={'Light':300,'Regular':400,'Medium':500,'Bold':700,'Black':900}
def audit(d):
    proc=subprocess.run([sys.executable,'tests/check-latin.py',d],capture_output=True,text=True)
    (d/'strict.log').write_text(proc.stdout+proc.stderr)
    metrics={}
    areas=[]
    shapes=[]
    for style,weight in styles.items():
        path=d/(style+'.ttf')
        f=TTFont(path)
        assert f['OS/2'].usWeightClass==weight
        assert bool(f['head'].macStyle&1)==bool(f['OS/2'].fsSelection&32)==(weight==700)
        assert bool(f['OS/2'].fsSelection&64)==(weight==400)
        names=f['name']
        assert names.getBestFamilyName()=='Proof Family'
        assert names.getBestSubFamilyName()==style
        assert names.getDebugName(6)=='ProofFamily-'+style
        assert len(f.getBestCmap())==350
        gs=f.getGlyphSet()
        records={}
        signature={}
        points=0
        for cp,g in f.getBestCmap().items():
            if cp in (32,160):continue
            item=f['glyf'][g]
            signature[cp]=(list(item.endPtsOfContours),list(item.flags))
            points+=len(item.coordinates)
            pen=AreaPen(gs)
            gs[g].draw(pen)
            records[chr(cp)]=-pen.value
        shapes.append(signature)
        areas.append(records)
        metrics[style]=dict(points=points,bytes=path.stat().st_size,ink=round(sum(records.values())),H=round(records['H']))
    assert all(s==shapes[0] for s in shapes)
    errors=[''.join(c for c in a if b[c]<a[c]-0.01) for a,b in zip(areas,areas[1:])]
    unchanged=[''.join(c for c in a if abs(b[c]-a[c])<0.01) for a,b in zip(areas,areas[1:])]
    relative=[round(100*m['ink']/metrics['Regular']['ink'],1) for m in metrics.values()]
    print(d.name,relative,'reversals',list(map(len,errors)),'ties',list(map(len,unchanged)),proc.stdout.splitlines()[-1],flush=True)
    return d.name,dict(metrics=metrics,relative=relative,reversals=errors,unchanged=unchanged,strict=proc.returncode==0)
dest=Path(sys.argv[1])
mode='imports' if '--imports' in sys.argv else 'families'
dirs=sorted((dest/mode).glob('*'))
assert len(dirs)==10
with ThreadPoolExecutor(5) as pool:
    results=dict(pool.map(audit,dirs))
(dest/('imports.json' if mode=='imports' else 'family.json')).write_text(json.dumps(results,indent=2))
assert all(x['strict'] and not any(x['reversals']) and not any(x['unchanged']) for x in results.values())

# Check the actual HarfBuzz substitution and the ink of both glyphs.
import runpy
hb=runpy.run_path('tests/check-context.py')
previous=[0,0]
for style in styles:
    path=dest/'context-weights'/(style+'.ttf')
    data=path.read_bytes()
    blob=hb['blob_create'](data,len(data),0,None,None)
    face=hb['face_create'](blob,0)
    font=hb['font_create'](face)
    hb['font_funcs'](font)
    try:
        ids=[gid for gid,_ in hb['shape_text'](font,'AAA',b'latn')]
        assert ids[0]==ids[2]!=ids[1]
        f=TTFont(path)
        gs=f.getGlyphSet()
        for i,gid in enumerate(ids[:2]):
            pen=AreaPen(gs)
            gs[f.getGlyphName(gid)].draw(pen)
            assert -pen.value>previous[i]
            previous[i]=-pen.value
    finally:
        hb['font_destroy'](font)
        hb['face_destroy'](face)
        hb['blob_destroy'](blob)
print('Contextual weights checked')
