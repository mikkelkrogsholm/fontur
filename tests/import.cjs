const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const app=read('web/app.js');
const {openTypeface,adjustDrawing,splitDrawings,joinDrawings,familyFont,weights}=new Function('binary',
  [read('web/engine.js'),app.slice(app.indexOf('const alphabet='),app.indexOf('const blankSpace=')),
   read('web/typeface.js'),'return {openTypeface,adjustDrawing,splitDrawings,joinDrawings,familyFont,weights}'].join('\n')
)(fs.readFileSync('build/fontur.wasm').toString('base64'));
const load=f=>openTypeface(Uint8Array.from(fs.readFileSync(f)));
const dir=process.argv[2];
for(const group of ['upright','slanted']){
  const root=path.join(dir,group);
  for(const name of fs.readdirSync(root).filter(n=>n.endsWith('.packet'))){
    const base=name.split('.')[0];
    const expected=splitDrawings(new Int32Array(Uint8Array.from(fs.readFileSync(path.join(root,name))).buffer));
    const full=load(path.join(root,'latin',base+'.ttf')),small=load(path.join(root,base+'.ttf'));
    console.log(group,base,full.source.size,small.source.size,small.expanded.size);
    assert.equal(full.source.size,348);
    assert.equal(small.source.size,46);
    assert.equal(small.expanded.size,348);
    for(const [ch,r] of expected){
      const copy=r.slice();copy[3]=0;
      assert.deepEqual(full.source.get(ch),copy,ch);
      if(small.source.has(ch))assert.deepEqual(small.expanded.get(ch),copy);
    }
    const old=full.source.get('A');
    assert.deepEqual(adjustDrawing(old),old);
    const edited=adjustDrawing(old,{spacing:10,width:95});
    assert.notEqual(edited[1],old[1]);
    const target=path.join(dir,'imports',group+'-'+base);
    fs.mkdirSync(target,{recursive:true});
    const packet=joinDrawings([...expected.keys()].map(c=>full.source.get(c)));
    for(const [w,style] of weights){
      const bytes=familyFont(packet,'Proof Family',w);
      assert(Buffer.from(bytes).equals(fs.readFileSync(path.join(dir,'families',group+'-'+base,style+'.ttf'))),style);
    }
    const draft=new Map(small.expanded);
    draft.set('A',edited);
    for(const [w,style] of weights){
      const bytes=familyFont(joinDrawings([...draft.values()]),'Proof Family',w);
      fs.writeFileSync(path.join(target,style+'.ttf'),bytes);
      if(w===400)assert.deepEqual(openTypeface(bytes).source.get('A'),edited);
    }
  }
}
// Reject unsupported inputs before reading outlines. Confirm that a mixed
// script source creates a new, Latin-only file with signed bearings intact.
assert.throws(()=>openTypeface(new Uint8Array(8)));
const fake=new Uint8Array(44);
fake[1]=1;fake[5]=2;
fake.set(Buffer.from('glyf'),12);
fake.set(Buffer.from('fvar'),28);
assert.throws(()=>openTypeface(fake),/static TrueType/);
const baseDir='/usr/share/fonts/truetype/';
for(const file of ['dejavu/DejaVuSans.ttf','liberation/LiberationSerif-Regular.ttf','lato/Lato-Regular.ttf']){
  const input=baseDir+file;
  const src=load(input),j=src.source.get('j');
  assert.equal(src.source.size,348);
  assert(Math.min(...j)<-180);
  assert.deepEqual(adjustDrawing(j),j);
  const target=path.join(dir,path.basename(file));
  for(const w of weights.keys()){
    const data=familyFont(joinDrawings([...src.source.values()]),'Latin Copy',w);
    if(w===400){
      assert.deepEqual(openTypeface(data).source.get('j'),j);
      fs.writeFileSync(target,data);
    }
  }
  require('node:child_process').execFileSync('python3',['-c',`
from fontTools.ttLib import TTFont
import sys
a,b=[TTFont(p) for p in sys.argv[1:]]
assert {ord('Ω'), ord('Ж')} <= a.getBestCmap().keys()
assert not {ord('Ω'),ord('Ж')} & b.getBestCmap().keys()
assert len(b.getBestCmap())==350
for ch in 'jAæøå':
    orig=a.getBestCmap()[ord(ch)]
    copy=b.getBestCmap()[ord(ch)]
    ratio=1000/a['head'].unitsPerEm
    assert abs(a['hmtx'][orig][0]*ratio-b['hmtx'][copy][0])<=0.51
    for field in ('xMin','yMin','xMax','yMax'):
        assert abs(getattr(a['glyf'][orig],field)*ratio-getattr(b['glyf'][copy],field))<=1.1
`,input,target]);
  console.log(file,'Latin subset, 5 weights, signed coordinates and metrics');
}
