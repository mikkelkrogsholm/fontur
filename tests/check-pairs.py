"""Independently verify every emitted pair at one pixel per font unit."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
import sys
def verify(path):
    f=TTFont(path)
    font=ImageFont.truetype(str(path),1000)
    codes={g:chr(c) for c,g in f.getBestCmap().items()}
    cache={}
    def rows(c):
        if c not in cache:
            im=Image.new('L',(2000,1260))
            ImageDraw.Draw(im).text((30,1040),c,255,font=font,anchor='ls')
            cache[c]=[im.crop((0,y,2000,y+1)).getbbox() for y in range(1260)]
        return cache[c]
    pairs=f['kern'].kernTables[0].kernTable
    gaps=[]
    for (a,b),shift in pairs.items():
        x,y=codes[a],codes[b]
        nominal=f['hmtx'][a][0]+f['hmtx'][b][0]
        assert abs(font.getlength(x+y)-nominal-shift)<0.1,(path,x+y,shift)
        gap=min(r[0]+f['hmtx'][a][0]+shift-l[2] for l,r in zip(rows(x),rows(y)) if l and r)
        gaps.append((gap,x+y))
    print(path,len(gaps),min(gaps),sum(g[0]<20 for g in gaps))
    return min(gaps)[0]
results=[verify(f) for d in sys.argv[1:] for f in sorted(Path(d).glob('*.ttf'))]
assert results and min(results)>=20,results
