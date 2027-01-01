const assert=require('node:assert/strict');
const pw=require('playwright-core');
const {offline,download,open}=require('./project.cjs');

function checkReuse(){
  const options=[128,28,90,82,51,0];
  const parse=body=>readSheet('data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg">'+body+'</svg>')).sheet;
  const packet=(body,labels)=>sheetCall(parse(body),labels,options).packet;
  const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
  const polygon='<polygon id="p" points="0 0,40 0,20 60" transform="translate(2 10)"/>';
  const defs='<defs>'+polygon+'</defs>';
  const use='<use href="#p" x="30" y="5" transform="scale(2)"/>';
  const ref='<path d="M64 30L144 30L104 150Z"/>';
  const rect='<rect width="25" height="150"/>';
  const direct=packet(rect+ref,'AM');
  if(!same(direct,packet(defs+rect+use,'AM')))throw Error('Transformed polygon mismatch');
  if(!same(direct,packet(defs+use+rect+use+rect,'_AMM')))throw Error('Skip or first occurrence changed');
  if(!same(packet(polygon,'A'),packet('<path d="M2 10L42 10L22 70Z"/>','A')))throw Error('Direct polygon mismatch');
  const nested='<defs><path id="hole" fill-rule="evenodd" d="M0 0H100V100H0Z M25 25H75V75H25Z"/></defs>';
  const hole='<use href="#hole"/>';
  if(packet(nested+hole,'O')[2]!==8)throw Error('Lost hole');
  if(!parse(nested+hole).evenodd)throw Error('Definition fill rule lost');
  if(!parse(defs+'<g fill-rule="evenodd">'+use+'</g>').evenodd)throw Error('Inherited fill rule lost');
  const invalid=[
    use+defs,defs+defs+use,defs+'<use href="#absent"/>',defs+'<use href="remote.svg#p"/>',
    defs+'<use href="https://invalid.example/a.svg#p"/>',defs+'<use href="data:image/svg+xml,abc"/>',
    '<defs><use id="p" href="#p"/></defs>'+use,'<defs><g id="p">'+rect+'</g></defs>'+use,
    defs+'<use href="#p" style="fill:red"/>',defs+'<use href="#p" stroke="red"/>',
    defs+'<use href="#p" onclick="alert(1)"/>',defs+'<use href="#p" fill="url(#ink)"/>',
    defs+'<use href="#p" xml:base="https://invalid.example"/>',nested+hole+rect,
    '<polygon points="0 0 1 1"/>','<polygon points="0 0 1 1 2 2"/>','<polygon points="0 0 1 1 2"/>',
    '<polyline points="0 0 1 0 1 1"/>','<line x2="1" y2="2"/>',
    '<defs><path id="p" d="M0 0H100V100"/></defs>'+use,
    '<defs><path id="p" d="M0 0H100V100Z" stroke="black"/></defs>'+use,
    defs+use.repeat(65)
  ];
  for(const [i,body] of invalid.entries()){
    let rejected=false;
    try{const data=parse(body);sheetCall(data,'A'.repeat(data.count),options)}
    catch{rejected=true}
    if(!rejected)throw Error('Invalid sheet '+i+' accepted');
  }
  if(parse(defs+use.repeat(64)).count!==64)throw Error('Definition consumed a visible slot');
  // The repeated polygon is a shared slanted stem at three local origins.
  const stem='M5 0H15L35 100H25Z',oval='M18 0H68L88 100H38Z M30 10L46 90H76L60 10Z';
  const tee='M22 100H88L86 90H60L42 0H32L50 90H20Z';
  const row=body=>'<g transform="translate(0 120) scale(1 -1)">'+body+'</g>';
  const directRow=row([stem,oval,stem,tee,stem].map((d,i)=>'<path transform="translate('+(i*120)+')" d="'+d+'"/>').join(''));
  const shared='<defs><polygon id="s" points="5 0 15 0 35 100 25 100"/><path id="o" d="'+oval+'"/><path id="t" d="'+tee+'"/></defs>'+
    row(['s','o','s','t','s'].map((id,i)=>'<use href="#'+id+'" x="'+(i*120)+'"/>').join(''));
  const a=packet(directRow,'KONTR'),b=packet(shared,'KONTR');
  if(!same(a,b)||!same(expandLatin(a).packet,expandLatin(b).packet))throw Error('Origin mismatch');
  if(same(expandLatin(b).packet,expandLatin(b.slice()).packet))throw Error('Inactive origin test');
}

async function test(name){
  const browser=await pw[name].launch();
  try{
    const {page,faults}=await offline(browser,1200);
    page.setDefaultTimeout(7000);
    await page.evaluate(checkReuse);
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#openSheet').press('Enter')]);
    await chooser.setFiles('examples/reused-outlines.svg');
    await page.waitForFunction(()=>custom?.name==='reused-outlines.svg');
    assert.equal(await page.inputValue('#labels'),'MOW');
    const before=await page.evaluate(()=>Array.from(face.packet));
    const saved=await download(page,'#saveProject');
    assert.equal(JSON.parse(saved.bytes).version,6);
    await open(page,saved);
    assert.deepEqual(await page.evaluate(()=>Array.from(face.packet)),before);
    assert.deepEqual(faults,[]);
    console.log(name,'polygons, instances, fill rules, rejection, origins and project round trip passed');
  }finally{await browser.close()}
}
(async()=>{for(const name of ['chromium','firefox','webkit'])await test(name)})().catch(err=>{console.error(err);process.exitCode=1});
