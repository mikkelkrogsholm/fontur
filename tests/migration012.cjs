// Reopen drawings from the frozen workshop after the engine changes.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const pw=require('playwright-core');
const {offline,download,open,selectGlyph,record,propose}=require('./project.cjs');
const url=n=>pathToFileURL(path.resolve('build/012',n,'Fontur.html')).href;
async function run(engine){
 const browser=await pw[engine].launch();
 try{
  const {page,faults}=await offline(browser,1140);
  page.setDefaultTimeout(9000);
  const press=id=>page.locator(id).press('Enter');
  await page.goto(url('00'));
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),press('#openSheet')]);
  await dialog.setFiles('examples/kontur.svg');
  await page.waitForFunction(()=>custom?.name==='kontur.svg');
  await page.fill('#labels','KONTUR');
  await page.fill('#text','Højt');
  await press('#reviewToggle');
  for(const c of ['K','M','H']){
   await page.fill('#glyphSearch',c);
   await selectGlyph(page,c);
   if(c==='H'){
    await propose(page,'Pen');
    await press('#reviewAccept');
   }else await press('#reviewLock');
  }
  const get=()=>Promise.all([...'KONTURMH'].map(c=>record(page,c)));
  const before=await get();
  const saved=await download(page,'#saveProject');
  const review=JSON.parse(saved.bytes).review;
  assert.ok(review.edits.K.locked && review.edits.M.locked && review.edits.H.accepted);
  await page.goto(url(process.argv[2]));
  await open(page,saved);
  assert.deepEqual(await get(),before);
  await open(page,await download(page,'#saveProject'));
  assert.deepEqual(await get(),before);
  assert.deepEqual(faults,[]);
  console.log(engine,'frozen supplied, locked and accepted records retained');
 }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox','webkit'])await run(engine)})().catch(err=>{console.error(err);process.exitCode=1});
