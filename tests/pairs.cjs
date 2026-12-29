const {offline,download,open}=require('./project.cjs');
const pw=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const dest=process.argv[2]||'build/pairs';
fs.mkdirSync(dest,{recursive:true});
const phrase='AVATAR VAND WAVE Toffee Taiga Vejle Århus Væg';
async function check(name){
 const browser=await pw[name].launch();
 try{
  const {page,faults}=await offline(browser,1230);
  await page.fill('#text',phrase);
  const proof=await page.evaluate(()=>{
    const {items,width}=layout();
    return {xs:items.map(item=>item.x),width,pairs:[...opticalPairs(face.packet)]};
  });
  assert.ok(proof.pairs.length);
  const svg=await download(page,'#save');
  const actual=await page.evaluate(xml=>{
    const root=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
    return [...root.querySelectorAll('path')].map(q=>Number(q.parentNode.getAttribute('transform').match(/translate\((\d+)/)[1]));
  },svg.bytes.toString());
  assert.deepEqual(actual,proof.xs);
  const project=await download(page,'#saveProject');
  await open(page,project);
  assert.deepEqual((await download(page,'#save')).bytes,svg.bytes);
  await page.locator('#export').press('Enter');
  const ttf=await download(page,'#fontForm button[type=submit]');
  const file=dest+'/'+name+'.ttf';
  fs.writeFileSync(file,ttf.bytes);
  const widths=await page.evaluate(async ({data,text})=>{
    const f=await new FontFace('PairProof',Uint8Array.from(atob(data),c=>c.charCodeAt(0))).load();
    document.fonts.add(f);
    const span=document.createElement('span');
    span.style.cssText='font:100px PairProof;white-space:pre;position:absolute;letter-spacing:normal';
    document.body.append(span);
    span.textContent=text;
    const values=['normal','none'].map(mode=>{
      span.style.fontKerning=mode;
      return span.getBoundingClientRect().width;
    });
    span.remove();
    return values;
  },{data:ttf.bytes.toString('base64'),text:phrase});
  console.log(name,widths,proof.width/10);
  assert.ok(widths[0]<widths[1] && Math.abs(widths[0]-proof.width/10)<1);
  execFileSync('python3',['-c',`
import sys,json
from fontTools.ttLib import TTFont
from PIL import ImageFont
file,text=sys.argv[1:]
p=json.load(sys.stdin)
font=TTFont(file)
codes={g:chr(c) for c,g in font.getBestCmap().items()}
pairs={codes[a]+codes[b]:k for (a,b),k in font['kern'].kernTables[0].kernTable.items()}
assert dict(p['pairs'])==pairs
width=0
xs=[]
for i,c in enumerate(text):
    if i:width+=pairs.get(text[i-1:i+1],0)
    if c!=' ':xs.append(width)
    width+=font['hmtx'][font.getBestCmap()[ord(c)]][0]
assert xs==p['xs'] and width==p['width'],(len(xs),len(p['xs']),width,p['width'],[(i,x,y) for i,(x,y) in enumerate(zip(xs,p['xs'])) if x!=y][:3])
assert abs(ImageFont.truetype(file,1000).getlength(text)-width)<0.1,(width,ImageFont.truetype(file,1000).getlength(text))
`,file,phrase],{input:JSON.stringify(proof)});
  assert.deepEqual(faults,[]);
  console.log(name,proof.pairs.length,'pairs, SVG, TTF, shaped width and project OK');
 }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox','webkit'])await check(engine)})().catch(err=>{console.error(err);process.exitCode=1});
