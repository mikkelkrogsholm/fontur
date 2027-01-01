const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright-core');
const {offline,download,open,selectGlyph}=require('./project.cjs');
const dest=process.argv[2];
async function run(name){
 const browser=await pw[name].launch();
 try{
  const {page,faults}=await offline(browser,name==='webkit'?390:1200);
  page.setDefaultTimeout(7000);
  const press=id=>page.locator(id).press('Enter');
  const choose=async path=>{
   const [chooser]=await Promise.all([page.waitForEvent('filechooser'),press('#openSheet')]);
   await chooser.setFiles(path);
   await page.waitForFunction(file=>custom?.name===file,path.split('/').pop());
  };
  await page.evaluate(()=>{
    readImage=segment=buildGlyphs=()=>{throw Error('Raster route was used')};
  });
  for(const sample of ['kontur','slab','relay']){
   await choose('examples/'+sample+'.svg');
   assert.ok(await page.isHidden('#threshold'));
   await page.fill('#labels','KONTUR');
   assert.equal(await page.evaluate(()=>baseFace?.glyphs.size),348,sample+' '+await page.textContent('#message'));
  }
  await choose('examples/display-alphabet.svg');
  assert.equal(await page.evaluate(()=>face?.glyphs.size),348);
  await choose(process.env.FONTUR_FULL_SHEET ?? 'build/sheets/00/upright/Heavy.svg');
  assert.equal(await page.inputValue('#labels'),'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ0123456789.,:-!?@');
  assert.equal(await page.evaluate(()=>[...face.glyphs.values()].filter(g=>!g.made).length),46);
  const before=await page.evaluate(()=>Array.from(face.packet));
  await page.fill('#text','HÅND');
  await press('#reviewToggle');
  await page.fill('#glyphSearch','H');
  await selectGlyph(page,'H');
  await press('#reviewLock');
  const saved=await download(page,'#saveProject');
  const project=JSON.parse(saved.bytes);
  assert.equal(project.version,6);
  assert.equal(project.sample,null);
  assert.equal(project.review.edits.H.locked[3],0);
  await open(page,saved);
  assert.deepEqual(await page.evaluate(()=>Array.from(face.packet)),before);
  project.review.edits.H.locked[4]++;
  await open(page,{name:saved.name,bytes:Buffer.from(JSON.stringify(project))},'does not match');
  assert.deepEqual(await page.evaluate(()=>Array.from(face.packet)),before);
  await press('#export');
  const font=(await download(page,'#fontForm button[type=submit]')).bytes;
  fs.mkdirSync(dest+'/browser-fonts',{recursive:true});
  fs.writeFileSync(dest+'/browser-fonts/'+name+'.ttf',font);
  const accepted=await page.evaluate(()=>{
   const row='<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0H20V30H0Z"/></svg>';
   const parse=s=>readSheet('data:image/svg+xml;base64,'+btoa(s)).sheet;
   const bad=['<script/>','<image href="https://invalid.example"/>','<path stroke="red"/>',
    '<g opacity="0"/>','<g style="display:none"/>','<use/>','<path fill="none"/>','<text>Text</text>'];
   const data=parse(row.replace('</svg>','<rect x="30" width="5" height="30"/></svg>'));
   const packet=sheetCall(data,'_I',[128,28,90,82,51,0]).packet;
   if(packet[0]!==73||packet[2]!==4)throw Error('Skip or rectangle');
   const opts=[128,28,90,82,51,0];
   const nested=row.replace('H0Z','H0Z M5 5H15V25H5Z');
   const hole=parse(nested.replace('<path','<path fill-rule="evenodd"'));
   if(sheetCall(hole,'O',opts).packet[2]!==8)throw Error('Missing inner contour');
   let rejected=false;
   try{sheetCall(parse(nested),'O',opts)}catch{rejected=true}
   if(!rejected)throw Error('Ambiguous nonzero fill was accepted');
   bad.push('<circle fill-rule="evenodd" cx="4" cy="5" r="2"/>');
   return bad.filter(s=>{try{parse(row.replace('<path',s+'<path'));return true}catch{return false}});
  });
  assert.deepEqual(accepted,[]);
  assert.deepEqual(faults,[]);
  console.log(name,'vector-only loading, labels, Latin, locks, project, font export and invalid input OK');
 }finally{await browser.close()}
}
(async()=>{for(const name of ['chromium','firefox','webkit'])await run(name)})().catch(err=>{console.error(err);process.exitCode=1});
