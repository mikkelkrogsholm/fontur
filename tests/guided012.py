"""Generate n separately, then score both exports with the same FreeType rasterizer."""
from pathlib import Path
import hashlib
import json
import os
from statistics import mean
import sys
import unicodedata
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

trial = Path(sys.argv[1])
folder = trial / 'guided'
root = Path(os.environ.get('FONTUR_FONTS','/usr/share/fonts/truetype'))
groups = [('upright','five'),('slanted','validation-07'),('validation','vector-validation'),('mixed','vector-012')]
scores = json.loads((trial/'summary.json').read_text())['designs']

def load(path):
    with TTFont(path) as f:
        cap = f['glyf'][f.getBestCmap()[84]].yMax
        return ImageFont.truetype(str(path),round(112*f['head'].unitsPerEm/cap))

def render(face,c):
    bitmap = Image.new('L',(460,320))
    ImageDraw.Draw(bitmap).text((230,205),c,font=face,anchor='ms',fill=255)
    assert bitmap.getbbox()
    return bitmap

def overlap(a,b):
    return 100*ImageStat.Stat(ImageChops.darker(a,b)).sum[0]/ImageStat.Stat(ImageChops.lighter(a,b)).sum[0]

cases,rows=[],[]
for group,manifest in groups:
    for name,file,digest in json.loads(Path(f'tests/designs/{manifest}.json').read_text()):
        path=root/file
        assert hashlib.sha256(path.read_bytes()).hexdigest()==digest
        if sys.argv[2]=='sources':
            with TTFont(path) as font:
                glyphs=font.getGlyphSet()
                pen=SVGPathPen(glyphs)
                glyphs[font.getBestCmap()[110]].draw(pen)
                outline=f'<svg xmlns="http://www.w3.org/2000/svg"><path transform="scale(1 -1)" d="{pen.getCommands()}"/></svg>'
                cases.append(dict(group=group,name=name,outline=outline))
            continue
        key=group+'/'+name
        chars=[c for c,v in scores[key]['scores'].items() if v is not None and c.islower()
               and unicodedata.normalize('NFD',c)[0]!='n' and c!='ŉ']
        faces=[load(path),load(trial/group/'latin'/(name+'.ttf')),load(folder/(group+'-'+name+'.ttf'))]
        pairs=[]
        for c in chars:
            a,b,d=[render(f,c) for f in faces]
            pairs.append((overlap(a,b),overlap(a,d)))
        before,after=map(mean,zip(*pairs))
        rows.append((key,len(chars),before,after))
if cases:
    print(json.dumps(cases))
else:
    assert len(rows)==20
    print('Independent FreeType check excluding n and its accented forms')
    for key,count,x,y in rows:
        print(key,count,round(x,3),round(y,3))
    print('Mean',*[round(mean(r[i] for r in rows),4) for i in (2,3)])
    (folder/'comparison.json').write_text(json.dumps(rows,indent=2))
