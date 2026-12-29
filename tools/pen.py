"""Generate static pen weights for an unhinted simple TrueType font locally."""
from pathlib import Path
import json,subprocess,sys,shutil,tempfile
from fontTools.pens.areaPen import AreaPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

styles={300:'Light',400:'Regular',500:'Medium',700:'Bold',900:'Black'}

def records(font):
    if font['head'].unitsPerEm!=1000 or {'fvar','gvar','DSIG','CFF ','CFF2'} & set(font.keys()):
        raise ValueError('Expected unsigned static TrueType at 1000 UPM')
    for name in font.getGlyphOrder():
        g=font['glyf'][name]
        if name=='.notdef' or not g.numberOfContours:continue
        if g.isComposite() or g.program.getBytecode() or len(g.coordinates)>256:
            raise ValueError('Expected unhinted simple glyphs of at most 256 points')
        packet=[65,font['hmtx'][name][0],len(g.coordinates),1]
        for i,((x,y),flag) in enumerate(zip(g.coordinates,g.flags)):
            packet.extend([x,y,int(flag&1)+2*(i in g.endPtsOfContours)])
        yield name,packet

def metadata(f,w):
    style=styles[w]
    names=f['name']
    family=names.getBestFamilyName()
    full=family+' '+style
    ps=names.getDebugName(6).removesuffix('-Regular')+'-'+style
    values={1:family if w==700 else full,2:'Bold' if w==700 else 'Regular',
            3:ps+' '+names.getDebugName(5),4:full,6:ps,16:family,17:style}
    platforms={(r.platformID,r.platEncID,r.langID) for r in names.names if r.nameID==1}
    names.names=[r for r in names.names if r.nameID not in values]
    for args in platforms:
        for i,text in values.items():names.setName(text,i,*args)
    os=f['OS/2']
    os.usWeightClass=w
    os.fsSelection=(os.fsSelection & ~96) | (32 if w==700 else 0)
    f['head'].macStyle=(f['head'].macStyle & ~1) | int(w==700)
    os.recalcAvgCharWidth(f)
    glyphs=[f['glyf'][g] for g in f.getGlyphOrder() if f['glyf'][g].numberOfContours]
    os.usWinAscent=max(os.usWinAscent,max(g.yMax for g in glyphs))
    os.usWinDescent=max(os.usWinDescent,-min(g.yMin for g in glyphs))

def audit(font,paths,names):
    previous={}
    for weight,path in paths.items():
        face=TTFont(path)
        if face.getGlyphOrder()!=font.getGlyphOrder() or face['OS/2'].usWeightClass!=weight:
            raise ValueError('Unexpected glyph order or weight')
        for tag in ('cmap','GSUB','GPOS','GDEF'):
            if tag in font and font.getTableData(tag)!=face.getTableData(tag):
                raise ValueError('Unexpected change in '+tag)
        gs=face.getGlyphSet()
        for name in names:
            pen=AreaPen(gs)
            gs[name].draw(pen)
            ink=-pen.value
            if ink<=previous.get(name,0):
                raise ValueError('No safe weight progression for '+name)
            previous[name]=ink

def build(src,dest):
    if dest.exists():raise FileExistsError(dest)
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        stage=Path(tmp)/'family'
        generate(src,stage)
        stage.rename(dest)

def generate(src,dest):
    font=TTFont(src)
    if font['OS/2'].usWeightClass!=400 or font['OS/2'].fsSelection & 33:
        raise ValueError('Expected an upright Regular source')
    names,packets=zip(*records(font))
    paths={}
    output=json.loads(subprocess.check_output(['node',Path(__file__).with_suffix('.cjs')],
                          input=json.dumps(packets).encode()))
    dest.mkdir(mode=0o700,parents=True,exist_ok=False)
    for w,style in styles.items():
        path=dest/(src.stem+'-'+style+'.ttf')
        paths[w]=path
        if w==400:
            shutil.copyfile(src,path)
            continue
        f=TTFont(src,recalcTimestamp=False)
        held=[]
        for name,packet in zip(names,output[str(w)],strict=True):
            if not packet:
                held.append(name)
                continue
            g=f['glyf'][name]
            g.coordinates=GlyphCoordinates(zip(packet[4::3],packet[5::3]))
            g.recalcBounds(f['glyf'])
            f['hmtx'][name]=(packet[1],g.xMin)
        if len(held)==len(names):raise ValueError('No safe outlines')
        metadata(f,w)
        f.save(path)
    audit(font,paths,names)
    print(len(paths),'styles checked,',len(names),'drawings each')

if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
