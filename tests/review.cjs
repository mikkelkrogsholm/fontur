const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

const app=pathToFileURL(path.resolve('Fontur.html')).href;
const output=process.argv[2]||'build/review';
const designs=require('./designs/five.json');
const grid=(page,ch)=>page.getByRole('button',{name:'Review '+ch,exact:true});
const proposal=(page,kind)=>page.getByRole('button',{name:kind,exact:true});
const record=(page,ch)=>page.evaluate(c=>{
  const g=face.glyphs.get(c);
  return [g.d,g.advance,g.made];
},ch);
const word=page=>page.locator('#art svg g > g > path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d')));

async function download(page,selector){
  const [file]=await Promise.all([page.waitForEvent('download'),page.click(selector)]);
  return {name:file.suggestedFilename(),bytes:fs.readFileSync(await file.path())};
}
async function font(page,name){
  await page.click('#export');
  assert.equal(await page.inputValue('#family'),name);
  return (await download(page,'#fontForm button[type=submit]')).bytes;
}
async function upload(page,name,file){
  const raw=fs.readFileSync(path.join(process.env.FONTUR_FONTS||'/usr/share/fonts/truetype',file));
  const png=await page.evaluate(async data=>{
    const f=await new FontFace('ReviewFixture',Uint8Array.from(atob(data),c=>c.charCodeAt(0))).load();
    document.fonts.add(f);
    const canvas=document.createElement('canvas');
    canvas.width=2400;
    canvas.height=420;
    const ctx=canvas.getContext('2d');
    ctx.font='325px ReviewFixture';
    [...'KONTUR'].forEach((ch,i)=>ctx.fillText(ch,i*400+40,330));
    document.fonts.delete(f);
    return canvas.toDataURL().split(',')[1];
  },raw.toString('base64'));
  await page.setInputFiles('#file',{name:name+'.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.waitForFunction(label=>document.querySelector('#style').selectedOptions[0].textContent===label&&
    document.querySelector('#found').textContent==='6 shapes',name+'.png');
  await page.fill('#labels','KONTUR');
  assert.equal(await page.textContent('#glyphCount'),'46');
}
async function agreement(page,ttf,svg,text){
  return page.evaluate(async({bytes,markup,text})=>{
    const font=await new FontFace('ReviewExport',Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))).load();
    document.fonts.add(font);
    try{
      const [,width,height]=markup.match(/viewBox="0 -190 (\d+) (\d+)"/);
      const canvas=document.createElement('canvas');
      const scale=448/720;
      canvas.width=Math.ceil(width*scale)+4;
      canvas.height=Math.ceil(height*scale)+4;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const image=new Image();
      image.src='data:image/svg+xml;base64,'+btoa(markup);
      await image.decode();
      ctx.drawImage(image,2,0,width*scale,height*scale);
      const svgAlpha=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.font=(1000*scale)+'px ReviewExport';
      ctx.textRendering='geometricPrecision';
      ctx.fillText(text,2,910*scale);
      const ttfAlpha=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let common=0,total=0;
      for(let i=3;i<svgAlpha.length;i+=4){
        common+=Math.min(svgAlpha[i],ttfAlpha[i]);
        total+=Math.max(svgAlpha[i],ttfAlpha[i]);
      }
      return 100*common/total;
    }finally{document.fonts.delete(font)}
  },{bytes:ttf.toString('base64'),markup:svg.toString(),text});
}
async function openOffline(browser,width,start=''){
  const context=await browser.newContext({viewport:{width,height:840},offline:true,acceptDownloads:true});
  const page=await context.newPage();
  const faults=[];
  page.on('pageerror',err=>faults.push(String(err)));
  page.on('request',req=>{if(/^https?:/.test(req.url()))faults.push(req.url())});
  await page.goto(app+start);
  await page.waitForSelector('#glyphs button');
  return {context,page,faults};
}
async function exercise(browser,name,file,width){
  const {context,page,faults}=await openOffline(browser,width);
  try{
    await page.uncheck('#fullLatin');
    await upload(page,name,file);
    const versions=await Promise.all(['T','H','K','8'].map(ch=>record(page,ch)));
    const [originalT,originalH,originalK,original8]=versions;
    await page.fill('#text','FONTUR');
    await page.getByRole('button',{name:'Append H',exact:true}).click();
    assert.equal(await page.inputValue('#text'),'FONTURH');
    await page.fill('#text','FONTUR');
    await page.locator('#reviewToggle').press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'),'reviewHeading');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('id'),'reviewLock');
    for(const kind of ['Narrow','Wide','Pen']){
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('data-proposal'),kind);
    }
    assert.equal(await grid(page,'H').getAttribute('aria-pressed'),'true');
    assert.match(await page.textContent('#reviewWord'),/H is absent/);
    assert.equal(await page.inputValue('#text'),'FONTUR');
    await page.locator('#reviewShow').press('Space');
    assert.equal(await page.inputValue('#text'),'H');
    await page.locator('[data-proof=HIMMEL]').press('Enter');
    assert.equal(await page.inputValue('#text'),'HIMMEL');
    await page.fill('#text','Himmel himmel');
    const before=await word(page);
    assert.equal(before[0],originalH[0]);
    assert.equal(before[6],originalH[0]);
    const initialSvg=(await download(page,'#save')).bytes;
    const initialTTF=await font(page,'Fontur Custom');

    await proposal(page,'Pen').press('Enter');
    await page.locator('#pressure').press('End');
    assert.equal(await page.locator('output[for=pressure]').textContent(),'100%');
    const dense=await word(page);
    await page.locator('#symmetric').press('Space');
    assert.notDeepEqual(await word(page),dense);
    await page.locator('#crossing').press('Space');
    const draft=await word(page);
    assert.notDeepEqual(draft,before);
    assert.equal(draft[0],draft[6]);
    assert.deepEqual(await record(page,'H'),originalH);
    assert.deepEqual((await download(page,'#save')).bytes,initialSvg);
    assert.deepEqual(await font(page,'Fontur Custom'),initialTTF);

    await page.locator('#reviewDiscard').press('Enter');
    assert.deepEqual(await word(page),before);
    assert.ok(await page.locator('#reviewProposedFigure').isHidden());
    await proposal(page,'Pen').press('Space');
    await page.locator('#pressure').press('End');
    await page.locator('#symmetric').press('Space');
    await page.locator('#crossing').press('Space');
    assert.deepEqual(await word(page),draft);
    await page.locator('#reviewAccept').press('Enter');
    const revised=await record(page,'H');
    assert.equal(revised[0],draft[0]);
    assert.equal(revised[1],originalH[1]);
    await page.locator('#reviewLock').press('Space');
    assert.match(await page.textContent('#reviewStatus'),/Revised · Locked/);
    assert.ok(await page.locator('#reviewKinds').isHidden());

    await grid(page,'T').press('Enter');
    assert.match(await page.textContent('#reviewStatus'),/Protected source/);
    assert.ok(await page.locator('#reviewKinds').isHidden());
    await page.locator('#reviewLock').press('Space');
    await page.locator('[data-proof=NORDHAVET]').press('Enter');
    assert.equal(await page.inputValue('#text'),'NORDHAVET');
    await page.locator('#space').press('End');
    await page.waitForFunction(()=>document.querySelector('output[for=space]').textContent==='230 / 1000 em');
    await page.locator('#width').press('Home');
    await page.waitForFunction(()=>document.querySelector('output[for=width]').textContent==='65%');
    assert.deepEqual(await record(page,'T'),originalT);
    assert.deepEqual(await record(page,'H'),revised);
    const adjustedK=await record(page,'K');
    assert.notEqual(adjustedK[0],originalK[0]);
    assert.notEqual(adjustedK[1],originalK[1]);
    await page.locator('#reviewLock').press('Space');
    const unlockedT=await record(page,'T');
    assert.notEqual(unlockedT[0],originalT[0]);
    assert.notEqual(unlockedT[1],originalT[1]);
    await page.locator('#reset').press('Enter');
    assert.deepEqual(await record(page,'H'),revised);

    await page.locator('#signsTab').press('Enter');
    await grid(page,'8').press('Enter');
    assert.equal(await grid(page,'8').getAttribute('aria-pressed'),'true');
    assert.equal(await page.inputValue('#text'),'NORDHAVET');
    assert.ok(await proposal(page,'Pen').isHidden());
    await proposal(page,'Wide').press('Enter');
    const wideAdvance=await page.evaluate(()=>reviewDraft.glyph.advance);
    assert.ok(wideAdvance>=original8[1]);
    if(wideAdvance!==original8[1])assert.match(await page.textContent('#reviewNote'),/Advance changes/);
    await page.locator('#reviewAccept').press('Enter');
    const wide=await record(page,'8');
    assert.notEqual(wide[0],original8[0]);
    await proposal(page,'Narrow').press('Enter');
    assert.match(await page.textContent('#reviewNote'),/Exports use the current drawing/);
    const narrowFromBase=await page.evaluate(()=>Array.from(proposeGlyph(baseFace.records.get('8'),{kind:'Narrow'})));
    assert.deepEqual(await page.evaluate(()=>Array.from(reviewDraft.record)),narrowFromBase);
    await page.locator('#reviewDiscard').press('Enter');
    assert.deepEqual(await record(page,'8'),wide);
    await page.locator('#reviewRevert').press('Enter');
    assert.deepEqual(await record(page,'8'),original8);
    await proposal(page,'Wide').press('Enter');
    await page.uncheck('#digits');
    assert.equal(await grid(page,'H').getAttribute('aria-pressed'),'true');
    assert.ok(await page.locator('#reviewAccept').isHidden());
    await page.check('#digits');
    await page.locator('#signsTab').press('Enter');
    await grid(page,'8').press('Enter');
    await proposal(page,'Wide').press('Enter');
    await page.fill('#labels','KONTU7');
    assert.ok(await page.locator('#reviewAccept').isHidden());
    await page.fill('#labels','KONTUR');
    assert.ok(await page.locator('#reviewAccept').isHidden());

    await page.fill('#text','himmel HIMMEL');
    const editedSvg=(await download(page,'#save')).bytes;
    const editedTTF=await font(page,'Fontur Custom');
    assert.notDeepEqual(editedSvg,initialSvg);
    assert.notDeepEqual(editedTTF,initialTTF);
    const score=await agreement(page,editedTTF,editedSvg,'himmel HIMMEL');
    assert.ok(score>99.3,score);
    const state=await page.evaluate(()=>captureWorkshop());
    assert.match(state.image.url,/^data:image\/png/);
    assert.equal(state.source,'custom');
    assert.deepEqual(state.review.workspaces['custom/KONTUR'].edits.H.locked,
      state.review.workspaces['custom/KONTUR'].edits.H.accepted);
    assert.equal(state.review.workspaces['custom/KONTUR'].edits.H.discarded.kind,'Pen');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));

    await page.selectOption('#style','1');
    await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Slab');
    assert.equal(await page.getAttribute('#reviewLock','aria-pressed'),'false');
    assert.notDeepEqual(await record(page,'H'),revised);
    await page.selectOption('#style','custom');
    await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Custom');
    assert.deepEqual(await record(page,'H'),revised);
    assert.equal(await grid(page,'8').getAttribute('aria-pressed'),'true');
    await page.locator('#lettersTab').press('Enter');
    await grid(page,'H').press('Enter');
    assert.equal(await page.getAttribute('#reviewLock','aria-pressed'),'true');
    await page.locator('#reviewLock').press('Enter');
    await page.locator('#reviewRevert').press('Enter');
    assert.deepEqual(await record(page,'H'),originalH);
    await proposal(page,'Pen').press('Enter');
    await page.locator('#reviewAccept').press('Enter');
    await page.locator('#reviewLock').press('Enter');
    const replacement=designs.find(([other])=>other!==name);
    await upload(page,...replacement);
    assert.deepEqual(await page.evaluate(()=>captureWorkshop().review.workspaces['custom/KONTUR'].edits),{});
    assert.equal(await page.getAttribute('#reviewLock','aria-pressed'),'false');
    assert.notDeepEqual(await record(page,'H'),revised);
    assert.deepEqual(faults,[]);
    console.log(name,width+'px','protected T, lock through spacing and width, repeated H, draft isolation, both exports,'+
      ' source switch and reset passed. SVG/TTF '+score.toFixed(2)+'% at 448 px.');
  }finally{await context.close()}
}

async function ink(browser,width){
  const {context,page,faults}=await openOffline(browser,width,'#ink');
  try{
    const originalT=await record(page,'T');
    const originalH=await record(page,'H');
    const fixed=['#sourceControls','#buildControls','#spacingControls','#reset','[data-view=source]'];
    for(const id of fixed)assert.ok(await page.locator(id).isHidden());
    const official=fs.readFileSync('docs/Fontur-Ink.ttf');
    assert.deepEqual(await font(page,'Fontur Ink'),official);
    await page.locator('#reviewToggle').press('Space');
    for(const ch of 'KMRUY'){
      await grid(page,ch).press('Enter');
      assert.match(await page.textContent('#reviewStatus'),/Protected source/);
      assert.ok(await page.locator('#reviewKinds').isHidden());
    }
    await grid(page,'T').press('Enter');
    assert.ok(await proposal(page,'Narrow').isVisible());
    await proposal(page,'Narrow').press('Enter');
    await page.locator('#reviewAccept').press('Enter');
    const revisedT=await record(page,'T');
    assert.notDeepEqual(revisedT,originalT);
    await page.locator('#reviewLock').press('Space');
    await grid(page,'H').press('Enter');
    await page.locator('[data-proof=NORDHAVET]').press('Enter');
    await proposal(page,'Pen').press('Enter');
    await page.locator('#crossing').press('Space');
    await page.locator('#pressure').press('End');
    await proposal(page,'Pen').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(output,'ink-review-'+width+'.png'),fullPage:true});
    await page.locator('#reviewAccept').press('Enter');
    const revisedH=await record(page,'H');
    assert.notDeepEqual(revisedH,originalH);
    const ttf=await font(page,'Fontur Ink Workshop');
    assert.notDeepEqual(ttf,official);
    const svg=(await download(page,'#save')).bytes;
    const score=await agreement(page,ttf,svg,'NORDHAVET');
    assert.ok(score>99.3,score);
    await page.selectOption('#style','0');
    await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Display');
    await page.selectOption('#style','ink');
    assert.deepEqual(await record(page,'T'),revisedT);
    assert.deepEqual(await record(page,'H'),revisedH);
    await page.locator('#reviewRevert').press('Enter');
    await grid(page,'T').press('Enter');
    await page.locator('#reviewLock').press('Enter');
    await page.locator('#reviewRevert').press('Enter');
    assert.deepEqual(await record(page,'T'),originalT);
    assert.deepEqual(await record(page,'H'),originalH);
    assert.deepEqual(await font(page,'Fontur Ink'),official);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(faults,[]);
    console.log('Ink',width+'px','exact official TTF before edits and after reversion, protected KMRUY,'+
      ' editable and lockable T, distinct export name. SVG/TTF '+score.toFixed(2)+'% at 448 px.');
  }finally{await context.close()}
}

(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch();
  try{
    for(const [i,[name,file]] of designs.entries())await exercise(browser,name,file,i%2?375:1300);
    for(const width of [375,1300])await ink(browser,width);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
