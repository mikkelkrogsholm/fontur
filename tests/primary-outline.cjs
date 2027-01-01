const {offline,download,open,selectGlyph}=require('./project.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright-core');
const {execFileSync}=require('node:child_process');
const dest=process.argv[2]||'build/primary';
fs.mkdirSync(dest,{recursive:true});
const svg=fs.readFileSync('examples/kontur.svg','utf8').match(/ d="(M102 [^"]+)"/)[1];
async function check(name){
 const browser=await pw[name].launch();
 try{
  const {page,faults}=await offline(browser,1200);
  page.setDefaultTimeout(7500);
  const press=id=>page.locator(id).press('Enter');
  const load=async(custom)=>{
    await page.setInputFiles('#outlineFile',{name:'round.svg',mimeType:'image/svg+xml',
      buffer:custom||Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><path d="'+svg+'"/></svg>')});
    await page.waitForSelector('#reviewProposedFigure');
  };
  await page.fill('#text','D');
  await press('#reviewToggle');
  await page.fill('#glyphSearch','D');
  await selectGlyph(page,'D');
  await press('#reviewLock');
  await load();
  assert.ok(await page.isHidden('#reviewAccept'));
  await press('#reviewDiscard');
  await press('#reviewLock');
  for(let n=0;n<5;n++){
    await page.setInputFiles('#outlineFile',{name:'box.svg',mimeType:'image/svg+xml',
      buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h'+(40+n*4)+'v100H0Z"/></svg>')});
    await page.waitForSelector('#reviewProposedFigure');
    await press('#reviewKeepAlternate');
  }
  const before=await page.evaluate(()=>contextRecords('D'));
  assert.equal(before.length,5);
  await load();
  assert.ok(await page.isHidden('#reviewKeepAlternate'));
  const d=await page.evaluate(()=>reviewDraft.glyph.d);
  await press('#reviewAccept');
  const saved=await download(page,'#saveProject');
  assert.equal(JSON.parse(saved.bytes).version,5);
  await open(page,saved);
  assert.deepEqual(await page.evaluate(()=>contextRecords('D')),before);
  assert.ok((await download(page,'#save')).bytes.toString().includes(d));
  await press('#export');
  await page.waitForFunction(()=>document.querySelector('#exportProof').style.fontFamily==='CurrentProof');
  const file=dest+'/'+name+'-primary.ttf';
  fs.writeFileSync(file,(await download(page,'#fontForm button[type=submit]')).bytes);
  execFileSync('python3',['-c',`
from fontTools.ttLib import TTFont
import json,sys
f=TTFont(sys.argv[1])
g=f['glyf'][f.getBestCmap()[ord('D')]]
r=json.loads(sys.argv[2])[4:]
assert list(g.coordinates)==list(zip(r[::3],r[1::3]))
assert g.numberOfContours==2 and len(g.coordinates)==82
`,file,JSON.stringify(JSON.parse(saved.bytes).review.edits.D.accepted)]);
  await page.keyboard.press('Escape');
  await load(fs.readFileSync('examples/struktur-d.svg'));
  const arc=await page.evaluate(()=>Array.from(reviewDraft.record));
  arc[3]=1; // Accept promotes the imported draft to a constructed primary.
  await press('#reviewAccept');
  const project=await download(page,'#saveProject');
  await open(page,project);
  assert.deepEqual(await page.evaluate(()=>Array.from(face.records.get('D'))),arc);
  assert.deepEqual(faults,[]);
  console.log(name,'primary locked, accepted, reopened and exported');
 }finally{await browser.close()}
}
(async()=>{for(const name of ['chromium','firefox','webkit'])await check(name)})().catch(err=>{console.error(err);process.exitCode=1});
