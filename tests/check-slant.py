"""Measure the rendered left edge independently of the Blood fit."""
import sys
from pathlib import Path
from statistics import median
from PIL import Image,ImageFont,ImageDraw

def slope(font,ch):
    mask=Image.new('L',(1800,1024))
    ImageDraw.Draw(mask).text((40,820),ch,255,font=font,anchor='ls')
    def edge(y):
        return mask.crop((0,y,1800,y+1)).getbbox()[0]
    return median((edge(y)-edge(y+320))/320 for y in range(260,410,10))

fail=[]
for directory in sys.argv[1:]:
    files=sorted(Path(directory).glob('*.ttf'))
    assert len(files)==5
    for path in files:
        font=ImageFont.truetype(str(path),1000)
        data={c:round(slope(font,c),4) for c in 'KNREHhl'}
        print(path.stem,data)
        target=median(data[c] for c in 'KNR')
        if any(abs(data[c]-target)>.035 for c in 'EHhl'):
            fail.append(path.stem)
assert not fail,fail
