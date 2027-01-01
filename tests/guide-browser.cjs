const assert=require('node:assert/strict');
const fs=require('node:fs');
const pw=require('playwright-core');
const {offline,open,download,selectGlyph}=require('./project.cjs');
const dest=process.argv[2]||'build/guide-browser';
fs.mkdirSync(dest,{recursive:true});
const outline=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 100V0H14V10Q26 0 42 0Q73 0 73 35V100H59V35Q59 14 41 14Q14 19 14 43V100Z"/></svg>');
async function run(name){
  const browser=await pw[name].launch();
  try{
    const {page,faults}=await offline(browser,name==='webkit'?390:1250);
    page.setDefaultTimeout(7500);
    const press=id=>page.locator(id).press('Enter');
    const select=async c=>{await page.fill('#glyphSearch',c);await selectGlyph(page,c)};
    const load=async()=>{
      await page.setInputFiles('#outlineFile',{name:'arch.svg',mimeType:'image/svg+xml',buffer:outline});
      await page.waitForSelector('#reviewProposedFigure');
    };
    const drawings=()=>page.evaluate(()=>Object.fromEntries([...face.records].map(([c,r])=>[c,Array.from(r)])));
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),press('#openSheet')]);
    await chooser.setFiles('examples/kontur.svg');
    await page.waitForFunction(()=>custom?.name==='kontur.svg');
    await page.fill('#labels','KONTUR');
    await page.fill('#text','h m n r u ñ');
    await press('#reviewToggle');
    await press('#guideNext');
    assert.equal(await page.evaluate(()=>reviewSelection()),'n');
    await press('#reviewLock');
    await press('#guideNext');
    assert.equal(await page.evaluate(()=>reviewSelection()),'o');
    await select('n');
    await press('#reviewLock');
    const wide='[data-proposal="Wide"]';
    await press(wide);
    await press('#guidePreview');
    assert.ok(await page.isVisible('#guideAccept'));
    const unchanged=await drawings();
    await press('#reviewDiscard');
    assert.deepEqual(await drawings(),unchanged);
    await press(wide);
    await press('#guidePreview');
    // Simulate a stale preview by protecting a dependent before acceptance.
    await page.evaluate(()=>{reviewWorkspace().edits.h={locked:Array.from(face.records.get('h'))}});
    await press('#guideAccept');
    assert.deepEqual(await drawings(),unchanged);
    assert.ok(await page.evaluate(()=>!reviewWorkspace().edits.n?.accepted&&!reviewDraft));
    await page.evaluate(()=>{delete reviewWorkspace().edits.h;refreshReview()});
    await select('h');
    await press('#reviewLock');
    await select('r');
    await press(wide);
    await press('#reviewAccept');
    await select('m');
    await load();
    await press('#reviewKeepAlternate');
    const forms=await page.evaluate(()=>contextRecords('m'));
    assert.equal(forms.length,1);
    await select('n');
    const before=await drawings();
    const preview=async()=>{
      await load();
      await press('#guidePreview');
      await page.waitForSelector('#guideAccept');
      const chars=await page.locator('[data-related]').evaluateAll(items=>items.map(el=>el.dataset.related));
      for(const c of ['u','ñ'])assert.ok(chars.includes(c),c+' missing from '+chars);
      for(const c of 'KONTURhmrĥŕ')assert.ok(!chars.includes(c),'protected '+c);
      assert.ok(await page.locator('[data-related] svg').count()>=chars.length);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      assert.deepEqual(await drawings(),before);
      return chars;
    };
    await preview();
    await page.waitForSelector('#toast',{state:'hidden'});
    await page.locator('#reviewPanel').screenshot({path:dest+'/'+name+'.png'});
    await press('#saveProject');
    assert.match(await page.textContent('#toast'),/Accept or discard/);
    const saved=await page.evaluate(()=>captureProject());
    assert.ok(!saved.review.edits.n?.accepted&&!saved.review.edits.u?.accepted);
    await press('#reviewDiscard');
    assert.deepEqual(await drawings(),before);
    assert.ok(await page.isHidden('#guideAccept'));
    const changed=await preview();
    await press('#guideAccept');
    const after=await drawings();
    assert.notDeepEqual(after.n,before.n);
    assert.deepEqual(after.ñ.slice(4,after.n.length),after.n.slice(4),'ñ should inherit the imported arch');
    for(const c of Object.keys(before)){
      if(changed.includes(c)||c==='n')assert.notDeepEqual(after[c],before[c],c);
      else assert.deepEqual(after[c],before[c],c);
    }
    const project=await download(page,'#saveProject');
    await open(page,project);
    assert.deepEqual(await drawings(),after);
    assert.deepEqual(await page.evaluate(()=>contextRecords('m')),forms);
    await press('#export');
    const withForms=await download(page,'#fontForm button[type=submit]');
    require('node:child_process').execFileSync('python3',['-c',`
from io import BytesIO
from fontTools.ttLib import TTFont
import sys
f=TTFont(BytesIO(sys.stdin.buffer.read()))
assert len(f.getBestCmap())==350 and len(f.getGlyphOrder())==351
assert any(r.FeatureTag=='calt' for r in f['GSUB'].table.FeatureList.FeatureRecord)
`],{input:withForms.bytes});
    await page.keyboard.press('Escape');
    await page.locator('#contextEnabled').uncheck();
    assert.deepEqual(await page.evaluate(()=>contextRecords('m')),forms);
    await press('#export');
    const file=await download(page,'#fontForm button[type=submit]');
    fs.writeFileSync(dest+'/'+name+'.ttf',file.bytes);
    assert.deepEqual(faults,[]);
    console.log(name,changed.join(''),'preview, discard, accept, protection, alternate, reopen and export passed');
  }finally{await browser.close()}
}
(async()=>{
  for(const name of ['chromium','firefox','webkit'])await run(name);
  require('node:child_process').execFileSync('python3',['tests/check-latin.py',dest],{stdio:'inherit'});
})().catch(err=>{console.error(err);process.exitCode=1});
