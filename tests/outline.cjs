const {offline,download,open,selectGlyph}=require('./project.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright-core');
const {execFileSync}=require('node:child_process');
const dest=process.argv[2]||'build/outline';
fs.mkdirSync(dest,{recursive:true});
const svg=d=>'<svg xmlns="http://www.w3.org/2000/svg"><path d="'+d+'"/></svg>';
const artwork=svg('M0 20 H80 Q100 20 100 40 V120 H0 Z M20 40 v60 h60 v-60 z M49 0 h2 v2 h-2z');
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
  for(const attr of ['style="stroke:black"','onload="alert()"','fill-rule="evenodd"','fill="none"','stroke="black"']){
   bad.push(artwork.replace('<path','<path '+attr));
  }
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
