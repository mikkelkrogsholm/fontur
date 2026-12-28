const assert=require('node:assert/strict');
const fs=require('node:fs');
const {gzipSync,gunzipSync}=require('node:zlib');
const playwright=require('playwright-core');
const {offline,download,open,exportsFor,record,selectGlyph,propose,upload,phrases}=require('./project.cjs');

const engines=['chromium','firefox','webkit'];
const fixtures=[
  {name:'Display',start:'#display',source:'display',family:'Fontur Display',locks:'KONTUR'},
  {name:'SVG upload',source:'custom',family:'Fontur Custom',locks:'T'},
  {name:'PNG upload',source:'custom',family:'Fontur Custom',locks:'T',raster:true},
  {name:'Ink',start:'#ink',source:'ink',family:'Fontur Ink Workshop',locks:'KT'}
];
const heavy=JSON.parse(fs.readFileSync('tests/designs/five.json'))[0];
const fileFor=project=>({name:'portable.fontur',bytes:Buffer.from(JSON.stringify(project))});

async function create(browser,fixture){
  const session=await offline(browser,900,fixture.start);
  const {page}=session;
  try{
    await page.uncheck('#fullLatin');
    if(fixture.raster)await upload(page,heavy,true);
    else if(fixture.source==='custom'){
      await page.setInputFiles('#file',{
        name:'kontur.svg',mimeType:'image/svg+xml',buffer:fs.readFileSync('examples/kontur.svg')
      });
      await page.waitForFunction(()=>document.querySelector('#style').value==='custom');
      await page.fill('#labels','KONTUR');
    }
    await page.locator('#reviewToggle').press('Enter');
    const locks={};
    for(const ch of fixture.locks){
      await selectGlyph(page,ch);
      locks[ch]=await record(page,ch);
      await page.locator('#reviewLock').press('Enter');
    }
    await selectGlyph(page,'H');
    const original=await record(page,'H');
    await propose(page,'Pen');
    await page.locator('#crossing').press('Space');
    await page.locator('#reviewAccept').press('Enter');
    const revised=await record(page,'H');
    assert.notDeepEqual(revised,original);
    await propose(page,'Wide');
    await page.locator('#reviewDiscard').press('Enter');
    if(fixture.source!=='ink'){
      await page.locator('#space').press('ArrowRight');
      await page.locator('#threshold').press('ArrowRight');
    }
    for(const [ch,drawing] of Object.entries(locks))assert.deepEqual(await record(page,ch),drawing);
    await page.uncheck('#guides');
    await page.locator('[data-view=outline]').press('Enter');
    const proofs={};
    for(const phrase of phrases)proofs[phrase]=await exportsFor(page,phrase,fixture.family);
    const file=await download(page,'#saveProject');
    const project=JSON.parse(file.bytes);
    assert.equal(project.source,fixture.source);
    assert.equal(project.image!==null,fixture.source==='custom');
    assert.equal(project.sample!==null,fixture.source!=='ink');
    assert.equal(project.review.edits.H.options.kind,'Pen');
    assert.equal(project.review.edits.H.discarded.kind,'Wide');
    assert.deepEqual(Object.keys(project.review.edits).sort(),[...fixture.locks,'H'].sort());
    assert.deepEqual(session.faults,[]);
    const sample=project.sample;
    const sizes=sample?
      `${sample.w}×${sample.h}, ${2*sample.w*sample.h} raw bytes, ${Buffer.from(sample.data,'base64').length} gzip bytes`:
      'no traced sample';
    console.log(browser.browserType().name(),fixture.name,`${file.bytes.length}-byte project (${sizes})`);
    return {file,project,proofs,locks,revised};
  }finally{await session.context.close()}
}

async function rejectSamples(page,project){
  const {sample}=project;
  const length=2*sample.w*sample.h;
  const damaged=Buffer.from(sample.data,'base64');
  damaged[damaged.length-8]^=1;
  const extra=gzipSync(Buffer.alloc(length+1000000));
  extra.writeUInt32LE(length,extra.length-4);
  const foreign=gunzipSync(Buffer.from(sample.data,'base64'));
  for(let offset=0;offset<foreign.length;offset+=sample.w)
    foreign.subarray(offset,offset+sample.w).reverse();
  const invalidChannels=gunzipSync(Buffer.from(sample.data,'base64'));
  invalidChannels[0]=255;
  invalidChannels[length/2]=255;
  const cases=[
    [{...sample,w:sample.w+1},'invalid working sample'],
    [{...sample,data:'!!!!'},'invalid working sample'],
    [{...sample,data:damaged.toString('base64')},'invalid working sample'],
    [{...sample,data:extra.toString('base64')},'invalid working sample'],
    [{...sample,data:gzipSync(invalidChannels).toString('base64')},'invalid working sample'],
    [{...sample,data:gzipSync(foreign).toString('base64')},'does not match the project source']
  ];
  for(const [invalid,message] of cases){
    await open(page,fileFor({...project,sample:invalid}),message);
    assert.deepEqual(JSON.parse((await download(page,'#saveProject')).bytes),project);
  }
  console.log('Six invalid working samples rejected with the current project intact.');
}

async function reselect(page,project){
  const original=await page.inputValue('#style');
  await page.selectOption('#style','2');
  await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Relay');
  const relay=JSON.parse((await download(page,'#saveProject')).bytes);
  assert.equal(relay.source,'relay');
  assert.equal(relay.image,null);
  assert.deepEqual(relay.review.edits,{});
  assert.notDeepEqual(relay.sample,project.sample);
  await page.selectOption('#style',original);
  await page.waitForFunction(key=>reviewState.source===key,original);
  const recovered=JSON.parse((await download(page,'#saveProject')).bytes);
  assert.equal(recovered.source,project.source);
  assert.deepEqual(recovered.image,project.image);
  assert.deepEqual(recovered.sample,project.sample);
  assert.deepEqual(recovered.review.edits,project.review.edits);
}

async function check(browser,origin,fixture,{file,project,proofs,locks,revised}){
  const engine=browser.browserType().name();
  const session=await offline(browser,900);
  const {page}=session;
  try{
    await open(page,file);
    assert.deepEqual((await download(page,'#saveProject')).bytes,file.bytes);
    for(const [ch,drawing] of Object.entries(locks))assert.deepEqual(await record(page,ch),drawing);
    assert.deepEqual(await record(page,'H'),revised);
    for(const phrase of phrases)assert.deepEqual(await exportsFor(page,phrase,fixture.family),proofs[phrase]);
    if(origin==='chromium'&&engine==='firefox'&&fixture.source==='display')await rejectSamples(page,project);
    if(fixture.source!=='ink')await reselect(page,project);
    assert.deepEqual(session.faults,[]);
    console.log(`${origin} → ${engine} · ${fixture.name} · exact SVG and TTF for ${phrases.join(' and ')} · zero HTTP requests`);
  }finally{await session.context.close()}
}

async function main(){
  const browsers={};
  try{
    for(const engine of engines)browsers[engine]=await playwright[engine].launch();
    for(const fixture of fixtures){
      for(const origin of engines){
        const saved=await create(browsers[origin],fixture);
        for(const target of engines.filter(engine=>engine!==origin))
          await check(browsers[target],origin,fixture,saved);
      }
    }
  }finally{await Promise.all(Object.values(browsers).map(browser=>browser.close()))}
}
main().catch(error=>{console.error(error);process.exitCode=1});
