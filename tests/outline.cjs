const {offline,download,open,selectGlyph}=require('./project.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright-core');
const {execFileSync}=require('node:child_process');
const dest=process.argv[2]||'build/outline';
fs.mkdirSync(dest,{recursive:true});
const svg=d=>'<svg xmlns="http://www.w3.org/2000/svg"><path d="'+d+'"/></svg>';
const artwork=svg('M0 20 H80 Q100 20 100 40 V120 H0 Z M20 40 v60 h60 v-60 z M49 0 h2 v2 h-2z');
// Single-path export from Kontur's ink loop.
const loop=`<svg xmlns="http://www.w3.org/2000/svg" width="340" height="220" viewBox="0 0 340 220" fill-rule="evenodd">
  <g id="color-1" fill="#283760">
    <path d="M153.38 38.44C191.7 33.9 246.61 47.81 259.32 89.65C273.27 135.56 222.86 165 184.62 169.55C146.3 174.11 91.4 160.15 78.68 118.35C64.7 72.46 115.13 42.96 153.38 38.44ZM86.45 112.61C94.25 150.23 145.41 163.5 178 161.14C211.11 158.74 260.06 136.47 251.54 95.4C243.74 57.73 192.62 44.5 160 46.85C126.87 49.24 77.93 71.53 86.45 112.61Z"/>
  </g>
</svg>`;
function winding(record){
 const signs=[];
 let first=4,area=0;
 for(let i=4;i<record.length;i+=3){
  const end=record[i+2]===3,next=end?first:i+3;
  area+=record[i]*record[next+1]-record[next]*record[i+1];
  if(end){signs.push(Math.sign(area));area=0;first=i+3}
 }
 return signs;
}
async function check(name){
 const browser=await pw[name].launch();
 try{
  const {page,faults}=await offline(browser,name==='webkit'?390:1200);
  page.setDefaultTimeout(8000);
  const press=id=>page.locator(id).press('Enter');
  await page.fill('#text','KK');
  await press('#reviewToggle');
  await press('#structure summary');
  await page.waitForFunction(()=>document.querySelector('#structure canvas'));
  await page.fill('#glyphSearch','K');
  await selectGlyph(page,'K');
  assert.match(await page.textContent('#structureLabel'),/Current · K/);
  const bad=['','M0 0 L1 0 1 1','M0 0A0 1 2 3 4 5Z','M0 0L10 10L0 10L6 0Z','M0 0H100V100H0V.001Z','M0 0H100V100H0ZM.001 20v5h5v-5z','M0 0,,2 2 0 3Z','M0 0L1 1 2 2Z',
    'M0 0h1e999v1Z','M0 0h20v20zM1 1h.00001v.00001z'].map(svg);
  for(const t of ['scale(0)','rotate(2 3)','translate(NaN)','scale(1e9)','skew(90)','scale(2),']){
   bad.push(artwork.replace('<path','<path transform="'+t+'"'));
  }
  for(const fragment of ['<script/>','<path d="M1 1Z"/>','<g/>'])bad.push(artwork.replace('<path',fragment+'<path'));
  for(const attr of ['style="stroke:black"','onload="alert()"','fill-rule="bogus"','fill="none"','fill="url(#ink)"','fill="var(--ink)"','stroke="black"']){
   bad.push(artwork.replace('<path','<path '+attr));
  }
  const same=svg('M0 0H100V100H0ZM20 20H80V80H20Z');
  const even=same.replace('<svg','<svg fill-rule="evenodd"');
  const group=same.replace('<path','<g fill-rule="evenodd" fill="rgb(15,35,55)"><path').replace('</svg>','</g></svg>');
  bad.push(same,even.replace('<path','<path fill-rule="nonzero"'),
    loop.replace('evenodd','parity'),loop.replace('color-1','arbitrary'),
    loop.replace('#283760','url(#paint)'),loop.replace('#283760','rgb(0,0,256)'),
    loop.replace('<g ','<g style="fill:red" '),loop.replace('<g ','<g fill-rule="inherit" '));
  const [rootRule,groupRule,pathRule,mirrored,inkLoop]=await page.evaluate(samples=>samples.map(s=>
   Array.from(fitOutline(s,face.records.get('K')))),[
    even,group,same.replace('<path','<path fill-rule="evenodd"'),
    even.replace('<path','<path transform="scale(-1 1)"'),loop
   ]);
  assert.deepEqual(groupRule,rootRule);
  assert.deepEqual(pathRule,rootRule);
  for(const record of [rootRule,mirrored,inkLoop])assert.deepEqual(winding(record),[-1,1]);
  assert.ok(inkLoop[2]>8);
  const transformed='<svg xmlns="http://www.w3.org/2000/svg" transform="translate(4 5)"><g transform="scale(2 3)"><g transform="translate(5 6)"><path transform="skewX(45)" d="M0 0H50V40H0Z"/></g></g></svg>';
  bad.push(transformed.replace('<g ','<g onclick="alert()" '),transformed.replace('scale(2 3)','bogus(2)'));
  const [nested,flat,smooth,explicit,arc]=await page.evaluate(samples=>samples.map(s=>
   Array.from(fitOutline(s,face.records.get('K')))),[
    transformed,svg('M14 23H114L194 143H94Z'),
    svg('M0 30 Q20 0 40 30 T80 30 V100 H0 Z'),svg('M0 30 Q20 0 40 30 Q60 60 80 30 V100 H0 Z'),
    svg('M100 0 A100 100 0 0 1 0 100 L0 0 Z')
   ]);
  assert.deepEqual(nested,flat);
  assert.deepEqual(smooth,explicit);
  assert.ok(arc[2]>4);
  const accepted=await page.evaluate(list=>list.filter(s=>{
   try{fitOutline(s,face.records.get('K'));return true}catch{return false}
  }),bad);
  assert.deepEqual(accepted,[]);
  const paths=Array.from(fs.readFileSync('examples/kontur.svg','utf8').matchAll(/ d="([^"]+)"/g),m=>svg(m[1]));
  const counts=await page.evaluate(samples=>samples.map((sample,i)=>{
    const ch='KONTUR'[i];
    const record=fitOutline(sample,face.records.get(ch));
    const g=unpack(record).get(ch);
    if(!inspectStructure(g))throw Error('Missing skeleton for '+ch);
    return g.count;
  }),paths);
  assert.equal(counts.length,6);
  console.log(name,'KONTUR path counts',counts);
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),press('#reviewOutline')]);
  await chooser.setFiles({name:'outline.svg',mimeType:'image/svg+xml',buffer:Buffer.from(artwork)});
  await page.waitForSelector('#reviewProposedFigure');
  assert.match(await page.textContent('#structureLabel'),/Draft · K/);
  const draft=await page.evaluate(()=>({record:Array.from(reviewDraft.record),d:reviewDraft.glyph.d}));
  assert.equal(draft.record[2],14);
  assert.equal(draft.d.split('Z').length,4);
  assert.match(draft.d,/Q/);
  await press('#reviewKeepAlternate');
  const project=await download(page,'#saveProject');
  assert.deepEqual(JSON.parse(project.bytes).review.context.forms.K[0],draft.record);
  await open(page,project);
  assert.ok((await download(page,'#save')).bytes.toString().includes(draft.d));
  await press('#export');
  await page.waitForFunction(()=>document.querySelector('#exportProof').style.fontFamily==='CurrentProof');
  const file=dest+'/'+name+'.ttf';
  fs.writeFileSync(file,(await download(page,'#fontForm button[type=submit]')).bytes);
  execFileSync('python3',['-c',`
from fontTools.ttLib import TTFont
import json,sys
f=TTFont(sys.argv[1])
r=json.loads(sys.argv[2])[4:]
assert 'GSUB' in f
g=f['glyf'][f.getGlyphOrder()[-1]]
assert g.numberOfContours==3 and list(g.endPtsOfContours)==[5,9,13]
assert list(g.coordinates)==list(zip(r[::3],r[1::3]))
assert [v&1 for v in g.flags]==[v&1 for v in r[2::3]]
`,file,JSON.stringify(draft.record)]);
  assert.deepEqual(faults,[]);
  console.log(name,'outline, stroke overlay, project, SVG and TrueType OK');
 }finally{await browser.close()}
}
(async()=>{for(const name of ['chromium','firefox','webkit'])await check(name)})().catch(e=>{console.error(e);process.exitCode=1});
