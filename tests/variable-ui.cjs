// node tests/variable-ui.cjs [screenshot-directory] [chromium firefox webkit]
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const pw=require('playwright-core');
const {offline,download}=require('./project.cjs');
const [output='build/variable-ui',...engines]=process.argv.slice(2);
const source='docs/Fontur-Display.ttf';
fs.mkdirSync(output,{recursive:true});

async function loaded(page,studio,choice){
  await page.waitForFunction(({studio,choice})=>{
    const sample=document.querySelector(studio?'#typeProof':'#weightSample');
    if(!studio&&sample.dataset.loaded!==choice)return false;
    const family=sample.style.fontFamily;
    return family.startsWith(studio?'Studio':'CurrentProof')&&
      [...document.fonts].some(f=>f.family===family&&f.status==='loaded');
  },{studio,choice});
}

async function preview(page,studio,prefix){
  const axis=studio?'#typeAxis':'#axis';
  const proof=page.locator(studio?'#typeProof':'#weightSample');
  const dialog=page.locator(studio?'#studio':'#naming');
  const weight=studio?'#typeWeight':'#weight';
  const button=studio?'#typeSave':'#saveLabel';
  await page.selectOption(weight,'variable');
  await loaded(page,studio,'variable');
  assert.equal(await page.textContent(button),'Save variable TTF');
  assert.equal(await page.inputValue(axis),'400');
  assert(await page.isVisible(axis+'Tools'));
  const images=[];
  for(const w of ['300','567','900']){
    await page.fill(axis,w);
    assert.equal(await page.textContent(axis+'Value'),w);
    assert.equal(await proof.evaluate(el=>getComputedStyle(el).fontVariationSettings),'"wght" '+w);
    const file=prefix+(studio?'studio':'workshop')+'-'+w;
    const shot=await proof.screenshot({path:file+'-proof.png',caret:'hide'});
    assert(!images.some(previous=>previous.equals(shot)),file+' unchanged proof');
    images.push(shot);
    if(w==='567'){
      await page.locator(axis).evaluate(el=>el.scrollIntoView({block:'center'}));
      await page.screenshot({path:file+'.png'});
    }
    assert(await dialog.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
        document.documentElement.scrollWidth<=innerWidth&&el.scrollWidth<=el.clientWidth&&
        [...el.querySelectorAll('button,select,input')].filter(n=>n.offsetWidth).every(n=>{
          const box=n.getBoundingClientRect();
          return box.left>=r.left&&box.right<=r.right;
        });
    }),file+' dialog overflows');
  }
}

async function regular(page,studio){
  await loaded(page,studio,'400');
  assert.equal(await page.inputValue(studio?'#typeWeight':'#weight'),'400');
  assert(await page.isHidden(studio?'#typeAxisTools':'#axisTools'));
  assert.equal(await page.textContent(studio?'#typeSave':'#saveLabel'),'Save TTF');
  for(const id of studio?['#typeProof']:['#weightSample','#exportProof','#exportContextProof'])
    assert.equal(await page.locator(id).evaluate(el=>el.style.fontVariationSettings),'');
}

async function checkExport(page,studio,prefix){
  const button=page.locator(studio?'#typeSave':'#fontForm button[type=submit]');
  await button.scrollIntoViewIfNeeded();
  await page.screenshot({path:prefix+(studio?'studio':'workshop')+'-save.png'});
  const file=await download(page,studio?'#typeSave':'#fontForm button[type=submit]');
  const family=studio?'Studio Test':'Workshop Test';
  assert.equal(file.name,family.replace(' ','-')+'-Variable.ttf');
  // Keep the large binary payloads out of Playwright's per-element serializer.
  const matches=await page.evaluate(({data,input,family})=>{
    const packet=input?joinDrawings([...openTypeface(Uint8Array.from(atob(input),
      ch=>ch.charCodeAt(0))).expanded.values()]):face.packet;
    const expected=variableFont(packet,family,input?undefined:face.context?.packet);
    const actual=atob(data);
    return expected.length===actual.length&&expected.every((byte,i)=>byte===actual.charCodeAt(i));
  },{family,data:file.bytes.toString('base64'),input:studio?fs.readFileSync(source,'base64'):null});
  assert(matches,family+' variable bytes');
}

async function run(browser,width){
  const name=browser.browserType().name();
  const prefix=path.join(output,name+'-'+width+'-');
  const {page,context,faults}=await offline(browser,width);
  page.setDefaultTimeout(10000);
  try{
    await page.click('#export');
    await page.fill('#family','Workshop Test');
    await preview(page,false,prefix);
    await checkExport(page,false,prefix);
    await page.click('#export');
    await regular(page,false);
    await page.click('#cancel');

    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#openType')]);
    await chooser.setFiles(source);
    await page.waitForSelector('#studio[open]');
    await regular(page,true);
    assert.equal(await page.locator('#typeChar option').count(),348);
    await page.fill('#typeName','Studio Test');
    await page.fill('#typeProof','SØNDAG');
    await preview(page,true,prefix);
    assert(!await page.isChecked('#latinCopy'));
    assert(await page.isDisabled('#typeSave')&&await page.isDisabled('#typeZip'));
    await page.check('#latinCopy');
    assert(await page.isEnabled('#typeSave')&&await page.isEnabled('#typeZip'));
    await checkExport(page,true,prefix);
    await page.selectOption('#typeWeight','400');
    await regular(page,true);
    await page.click('#leaveStudio');
    assert.deepEqual(faults,[]);
    console.log(name,width,'both proofs, downloads, consent, reset and dialog fit passed');
  }finally{await context.close()}
}

(async()=>{
  for(const engine of engines.length?engines:['chromium','firefox','webkit']){
    const browser=await pw[engine].launch();
    try{for(const width of [1280,320])await run(browser,width)}
    finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
