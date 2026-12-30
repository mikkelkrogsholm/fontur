"""Measure side-by-side ink profiles in exported fonts, after shaping."""
from pathlib import Path
import json,sys,statistics
from PIL import Image,ImageFont,ImageDraw
from fontTools.ttLib import TTFont
words='AVATAR VAND WAVE TOWER Toffee Taiga Vejle Århus Yvonne Flyve Tokyo Væg Faglig Vogn Luft Blåbær Kaffe København'.split()
pairs=sorted(set(w[i:i+2] for w in words for i in range(len(w)-1)))
def audit(path):
    font=ImageFont.truetype(str(path),500)
    def profile(c):
        im=Image.new('L',(960,760))
        ImageDraw.Draw(im).text((40,600),c,255,font=font,anchor='ls')
        return [im.crop((0,y,960,y+1)).getbbox() for y in range(220,690,2)]
    profiles={c:profile(c) for c in set(''.join(words)+'Hn')}
    def score(p):
        a,b=p
        step=font.getlength(p,features=['-liga','-calt'])-font.getlength(b)
        gaps=sorted(2*(step+y[0]-x[2]) for x,y in zip(profiles[a],profiles[b]) if x and y)
        if not gaps:return (0,0)
        return min(gaps),statistics.mean(gaps[:max(1,len(gaps)//2)])
    target=statistics.mean(score(p)[1] for p in ['HH','nn','Hn'])
    data={p:score(p) for p in pairs}
    ttf=TTFont(path)
    return dict(pairs=len(ttf['kern'].kernTables[0].kernTable) if 'kern' in ttf else 0,
        gapError=round(statistics.mean(abs(v[1]-target) for v in data.values()),2),
        minGap=round(min(v[0] for v in data.values()),2),
        words={w:font.getlength(w,features=['-liga','-calt']) for w in words},
        gaps=data,target=target)
def family_spacing(root):
    group="imports" if "--imports" in sys.argv else "families"
    paths=sorted((root/group).glob("*/*.ttf"))
    assert len(paths)==50
    data={str(p.relative_to(root/group)):audit(p) for p in paths}
    (root/("import-spacing.json" if group=="imports" else "family-spacing.json")).write_text(json.dumps(data,indent=2))

if "--families" in sys.argv:
    family_spacing(Path(sys.argv[1]))
    sys.exit(0)

root=Path(sys.argv[1])
rows={}
for group in ('upright','slanted'):
    for path in sorted((root/group/'latin').glob('*.ttf')):
        r=audit(path)
        key=group+'/'+path.stem
        rows[key]=r
        print(key,r['pairs'],r['gapError'],r['minGap'],round(r['target']))
assert len(rows)==10
(root/'spacing.json').write_text(json.dumps(rows,indent=2))
