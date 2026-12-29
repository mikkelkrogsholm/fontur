const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const playwright=require('playwright-core');

const [output='build/project',selection='chromium',manifest='tests/designs/five.json']=process.argv.slice(2);
const app=pathToFileURL(path.resolve('Fontur.html')).href;
const phrases=['HIMMEL','NORDHAVET'];
const selectGlyph=(page,ch)=>page.locator('#glyphs button[data-char="'+ch+'"]').press('Enter');
const propose=(page,kind)=>page.locator('[data-proposal="'+kind+'"]').press('Space');
const record=(page,ch)=>page.evaluate(letter=>{
  const g=face.glyphs.get(letter);
  return [g.d,g.advance,g.made];
},ch);

async function offline(browser,width,start=''){
  // WebKit's offline flag blocks local navigation and FileReader, so deny HTTP(S) below.
  const webkit=browser.browserType().name()==='webkit';
  const context=await browser.newContext({viewport:{width,height:840},offline:!webkit,acceptDownloads:true});
  await context.route(/^https?:/,route=>route.abort());
  const page=await context.newPage();
  const faults=[];
  page.on('pageerror',err=>faults.push(String(err)));
  page.on('request',req=>{if(/^https?:/.test(req.url()))faults.push(req.url())});
  await page.goto(app+start);
  await page.waitForSelector('#glyphs button');
  return {context,page,faults};
}
async function download(page,id){
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator(id).press('Enter')]);
  return {bytes:fs.readFileSync(await file.path()),name:file.suggestedFilename()};
}
async function open(page,file,expected='Project opened.'){
  // A toast from the previous load must not satisfy this wait.
  await page.evaluate(()=>document.querySelector('#toast').hidden=true);
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#openProject').press('Enter')]);
  await chooser.setFiles({name:file.name,mimeType:'application/json',buffer:file.bytes});
  await page.waitForFunction(msg=>!document.querySelector('#toast').hidden&&
    document.querySelector('#toast').textContent.includes(msg),expected);
}
async function exportsFor(page,phrase,expectedFamily){
  await page.fill('#text',phrase);
  const svg=(await download(page,'#save')).bytes;
  await page.locator('#export').press('Enter');
  assert.equal(await page.inputValue('#family'),expectedFamily);
  const ttf=(await download(page,'#fontForm button[type=submit]')).bytes;
  return {svg,ttf};
}
async function naming(page,name){
  await page.locator('#export').press('Enter');
  await page.fill('#family',name);
  await page.locator('#cancel').press('Enter');
}
async function upload(page,[name,file,digest],invert){
  const raw=fs.readFileSync(path.join(process.env.FONTUR_FONTS||'/usr/share/fonts/truetype',file));
  assert.equal(createHash('sha256').update(raw).digest('hex'),digest,'Unexpected source for '+name);
  const png=await page.evaluate(async({data,invert})=>{
    const f=await new FontFace('ProjectFixture',Uint8Array.from(atob(data),c=>c.charCodeAt(0))).load();
    document.fonts.add(f);
    const canvas=document.createElement('canvas');
    canvas.width=2400;
    canvas.height=420;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=invert?'white':'black';
    ctx.font='325px ProjectFixture';
    [...'KONTUR'].forEach((ch,i)=>ctx.fillText(ch,i*400+40,330));
    document.fonts.delete(f);
    return canvas.toDataURL();
  },{data:raw.toString('base64'),invert});
  await page.setInputFiles('#file',{name:name+'.png',mimeType:'image/png',buffer:Buffer.from(png.split(',')[1],'base64')});
  await page.waitForFunction(label=>document.querySelector('#style').selectedOptions[0].textContent===label,name+'.png');
  if(invert)await page.check('#invert');
  await page.fill('#labels','KONTUR');
  assert.equal(await page.textContent('#glyphCount'),'46');
  return png;
}
async function mobileFit(page){
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Document overflows at 320px');
  for(const id of ['#open','#openProject','#saveProject','#save','#export','#reviewToggle']){
    const el=page.locator(id);
    const box=await el.boundingBox();
    assert.ok(box.x>=0&&box.x+box.width<=320,id+' outside viewport');
    assert.ok(await el.evaluate(node=>node.scrollWidth<=node.clientWidth),id+' clips its label');
  }
}
async function rejectedFiles(page,file){
  const snapshot=JSON.parse(file.bytes);
  const original=await page.evaluate(()=>JSON.stringify(captureProject()));
  const cases=[
    ['read the file','{'],
    ['version',JSON.stringify({...snapshot,version:99})],
    ['drawing record',JSON.stringify({...snapshot,review:{...snapshot.review,edits:{
      ...snapshot.review.edits,H:{...snapshot.review.edits.H,accepted:snapshot.review.edits.T.locked}
    }}})],
    ['protected source',JSON.stringify({...snapshot,review:{...snapshot.review,edits:{
      ...snapshot.review.edits,T:{...snapshot.review.edits.T,accepted:snapshot.review.edits.T.locked}
    }}})],
    ['supplied lock does not match',JSON.stringify({...snapshot,review:{...snapshot.review,edits:{
      ...snapshot.review.edits,T:{...snapshot.review.edits.T,locked:snapshot.review.edits.T.locked.map((v,i)=>i===1?v+1:v)}
    }}})],
    ['invalid drawing point',JSON.stringify({...snapshot,review:{...snapshot.review,edits:{
      ...snapshot.review.edits,H:{...snapshot.review.edits.H,accepted:snapshot.review.edits.H.accepted.map((v,i)=>i===6?99:v)}
    }}})],
    ['embedded PNG',JSON.stringify({...snapshot,image:{name:'outside.png',url:'https://example.test/outside.png'}})],
    ['decode this image',JSON.stringify({...snapshot,image:{name:'bad.png',url:'data:image/png;base64,AAAA'}})]
  ];
  for(const [msg,contents] of cases){
    await open(page,{name:'invalid.fontur',bytes:Buffer.from(contents)},msg);
    assert.equal(await page.evaluate(()=>JSON.stringify(captureProject())),original,'Rejected file altered the project');
  }
}
async function exercise(browser,width,{design,start='',source,family,invert=false,malformed=false}){
  let session=await offline(browser,width,start);
  const ink=source==='ink';
  const label=design?.[0]??source;
  const before={};
  let png,file,lockedT,lockedM,revisedH;
  try{
    const {page}=session;
    await page.uncheck('#fullLatin');
    if(design)png=await upload(page,design,invert);
    if(!ink){
      await naming(page,family);
      await page.uncheck('#extend');
      await page.getByRole('button',{name:'Construct L',exact:true}).press('Enter');
      await page.check('#extend');
      await page.uncheck('#danish');
      await page.uncheck('#digits');
      await page.uncheck('#marks');
    }
    await page.locator('#reviewToggle').press('Enter');
    await selectGlyph(page,'T');
    lockedT=await record(page,'T');
    await page.locator('#reviewLock').press('Space');
    if(!ink){
      await selectGlyph(page,'M');
      lockedM=await record(page,'M');
      assert.equal(lockedM[2],true);
      await page.locator('#reviewLock').press('Enter');
    }
    await selectGlyph(page,'H');
    const originalH=await record(page,'H');
    await propose(page,'Pen');
    await page.locator('#pressure').press('End');
    await page.locator('#symmetric').press('Space');
    await page.locator('#crossing').press('Space');
    await page.locator('#saveProject').press('Space');
    await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Accept or discard'));
    assert.ok(await page.locator('#reviewAccept').isVisible());
    await page.locator('#reviewAccept').press('Enter');
    revisedH=await record(page,'H');
    assert.notEqual(revisedH[0],originalH[0]);
    assert.equal(revisedH[1],originalH[1]);
    await propose(page,'Wide');
    await page.locator('#reviewDiscard').press('Enter');
    assert.deepEqual(await record(page,'H'),revisedH);
    if(!ink){
      await page.locator('#space').press('End');
      await page.locator('#width').press('Home');
      await page.waitForFunction(()=>document.querySelector('output[for=width]').textContent==='65%');
      if(design)await page.locator('#threshold').press('ArrowRight');
      assert.deepEqual(await record(page,'M'),lockedM);
    }
    assert.deepEqual(await record(page,'T'),lockedT);
    assert.deepEqual(await record(page,'H'),revisedH);
    await page.uncheck('#guides');
    await page.locator('[data-view=outline]').press('Enter');
    for(const phrase of phrases)before[phrase]=await exportsFor(page,phrase,family);
    file=await download(page,'#saveProject');
    assert.match(file.name,/\.fontur$/);
    const project=JSON.parse(file.bytes);
    assert.equal(project.version,2);
    assert.equal(project.sample===null,ink);
    assert.equal(project.source,source);
    assert.deepEqual(project.image,design?{name:label+'.png',url:png}:null);
    assert.deepEqual(project.review.pen,{pressure:100,symmetric:false,crossing:true});
    assert.equal(project.review.edits.H.options.kind,'Pen');
    assert.equal(project.review.edits.H.discarded.kind,'Wide');
    assert.equal(project.review.edits.T.locked[3],+ink);
    assert.deepEqual(Object.keys(project.review.edits).sort(),ink?['H','T']:['H','M','T']);
    if(!ink){
      assert.deepEqual(project.settings.recipes,['true','false','true','false','false']);
      assert.deepEqual(project.settings.checks,[invert,true,false,false,false]);
    }
    assert.deepEqual(session.faults,[]);
  }finally{await session.context.close()}

  session=await offline(browser,width);
  try{
    const {page}=session;
    await open(page,file);
    assert.equal(await page.inputValue('#text'),'NORDHAVET');
    assert.equal(await page.inputValue('#labels'),'KONTUR');
    assert.equal(await page.getAttribute('[data-view=outline]','aria-pressed'),'true');
    assert.equal(await page.locator('#guides').isChecked(),false);
    assert.equal(await page.textContent('#reviewHeading'),'Review H');
    assert.equal(await page.getAttribute('#reviewToggle','aria-pressed'),'true');
    assert.equal(await page.getAttribute('#glyphs [data-char=H]','aria-pressed'),'true');
    assert.equal(await page.getAttribute('#glyphs [data-char=T]','aria-description'),ink?'Locked':'Locked, Protected source');
    assert.equal(await page.inputValue('#pressure'),'100');
    assert.equal(await page.locator('#symmetric').isChecked(),false);
    assert.equal(await page.locator('#crossing').isChecked(),true);
    if(design){
      assert.equal(await page.getAttribute('#raw','src'),png);
      assert.equal(await page.locator('#style').evaluate(select=>select.selectedOptions[0].textContent),label+'.png');
    }else assert.equal(await page.inputValue('#style'),ink?'ink':'1');
    assert.deepEqual(await record(page,'T'),lockedT);
    if(lockedM)assert.deepEqual(await record(page,'M'),lockedM);
    assert.deepEqual(await record(page,'H'),revisedH);
    assert.deepEqual((await download(page,'#saveProject')).bytes,file.bytes);
    for(const phrase of phrases)assert.deepEqual(await exportsFor(page,phrase,family),before[phrase]);
    if(malformed)await rejectedFiles(page,file);
    if(width===320)await mobileFit(page);
    assert.deepEqual(session.faults,[]);
    console.log(label,width+'px','exact records, SVG and TTF for '+phrases.join(' and ')+
      (malformed?', eight rejected files with current project intact.':'.'));
  }finally{await session.context.close()}
}

async function activeSourceOnly(browser){
  const session=await offline(browser,752);
  const {page}=session;
  try{
    await page.uncheck('#fullLatin');
    await page.setInputFiles('#file',{name:'other-workspace.svg',mimeType:'image/svg+xml',buffer:fs.readFileSync('examples/kontur.svg')});
    await page.waitForFunction(()=>document.querySelector('#style').value==='custom');
    await page.fill('#labels','KONTUR');
    await page.locator('#reviewToggle').press('Enter');
    await selectGlyph(page,'H');
    await page.locator('#reviewLock').press('Enter');

    await page.selectOption('#style','0');
    await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Display');
    await page.fill('#labels','KONTU7');
    await page.fill('#text','HIMMEL');
    const file=await download(page,'#saveProject');
    const project=JSON.parse(file.bytes);
    assert.equal(project.source,'display');
    assert.equal(project.image,null);
    assert.deepEqual(project.review.edits,{});
    assert.ok(!file.bytes.includes('other-workspace'));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Header overflows at 752px');

    const substitute={...project,image:{name:'outside.svg',url:await page.getAttribute('#raw','src')}};
    await open(page,{name:'invalid.fontur',bytes:Buffer.from(JSON.stringify(substitute))},'cannot replace a built-in');
    await page.selectOption('#style','1');
    await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Slab');
    await open(page,file);
    assert.equal(await page.inputValue('#style'),'0');
    assert.equal(await page.inputValue('#labels'),'KONTU7');
    assert.equal(await page.inputValue('#text'),'HIMMEL');
    assert.ok(await page.locator('#style option[value=custom]').evaluate(option=>option.hidden));
    assert.deepEqual(session.faults,[]);
    console.log('Display 752px, relabelled preset recovered, unrelated upload and lock excluded, built-in source substitution refused.');
  }finally{await session.context.close()}
}

async function main(){
  const designs=JSON.parse(fs.readFileSync(manifest));
  fs.mkdirSync(output,{recursive:true});
  const engines=selection==='all'?['chromium','firefox','webkit']:[selection];
  for(const engine of engines){
    const browser=await playwright[engine].launch();
    try{
      console.log(engine);
      const fixtures=engine==='chromium'?designs:designs.slice(0,1);
      for(const [i,design] of fixtures.entries())
        await exercise(browser,i===0?320:1300,{design,source:'custom',family:'Project '+design[0],invert:i===1,malformed:i===0});
      await exercise(browser,320,{start:'#slab',source:'slab',family:'Project Slab'});
      await exercise(browser,320,{start:'#ink',source:'ink',family:'Fontur Ink Workshop'});
      if(engine==='chromium')await activeSourceOnly(browser);
    }finally{await browser.close()}
  }
}

if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1});
module.exports={offline,download,open,exportsFor,record,selectGlyph,propose,upload,phrases};
