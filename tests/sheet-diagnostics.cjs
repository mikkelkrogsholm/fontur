const assert=require('node:assert/strict');
const pw=require('playwright-core');
const {offline,download,open}=require('./project.cjs');
const url=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
const row=(labels,body)=>'<svg xmlns="http://www.w3.org/2000/svg" aria-label="'+labels+'">'+body+'</svg>';
const metadata='<title id="name" xml:lang="da">Bogstaver</title><desc id="details" lang="en">Letters</desc>';
const box='<rect width="40" height="80"/>';
const contact='<path id="p" d="M0 0H20V50H0Z M20 25L60 0V50Z"/>';
const repeated='<defs>'+contact+'</defs>'+box+'<use href="#p"/>'.repeat(3);
const good=row('AØ',metadata+box+box);
const bad=row('A_Å',metadata+box+box+contact);
const error='Close contours, separate touching edges and check the winding of holes.';

async function run(name){
  const browser=await pw[name].launch();
  try{
    const {page,faults}=await offline(browser,1200);
    page.setDefaultTimeout(7000);
    const choose=async svg=>{
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#openSheet').press('Enter')]);
      await chooser.setFiles({name:'letters.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
    };
    await choose(good);
    await page.waitForFunction(()=>custom?.name==='letters.svg'&&face?.packet);
    assert.equal(await page.inputValue('#labels'),'AØ');
    const snapshot=()=>page.evaluate(()=>({project:captureProject(),packet:Array.from(face.packet)}));
    const saved=await download(page,'#saveProject');
    await open(page,saved);
    const before=await snapshot();
    await choose(bad);
    await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Drawing 3 (Å)'));
    assert.ok((await page.textContent('#toast')).includes(error));
    assert.deepEqual(await snapshot(),before);

    const project=JSON.parse(saved.bytes);
    project.image.url=url(row('AA',box+contact));
    await open(page,{name:'broken.fontur',bytes:Buffer.from(JSON.stringify(project))},'Drawing 2 (Ø)');
    assert.deepEqual(await snapshot(),before);
    const inspect=svg=>page.evaluate(source=>{
      try{
        const {sheet}=readSheet(source);
        sheetCall(sheet,sheet.labels,[128,28,90,82,51,0]);
        return '';
      }catch(e){return e.message}
    },url(svg));
    const message=await inspect(row('A_AÆ',metadata+repeated));
    assert.ok(message.includes('Drawing 4 (Æ)')&&message.includes(error),message);
    const labels='ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ0123456789.,:-!?@';
    assert.ok((await inspect(row(labels,box.repeat(45)+contact))).includes('Drawing 46 (@)'));
    for(const element of ['<title onclick="alert(1)">x</title>','<desc style="display:none"/>',
      '<title id="p">Duplicate</title>'+contact,'<desc><script/></desc>']){
      const rejection=await inspect(row('A',element+box));
      assert.ok(rejection.includes('Use plain SVG'),rejection);
    }
    assert.deepEqual(faults,[]);
    console.log(name,'sheet diagnostics, metadata and unchanged active project passed');
  }finally{await browser.close()}
}
(async()=>{for(const name of ['chromium','firefox','webkit'])await run(name)})().catch(err=>{console.error(err);process.exitCode=1});
