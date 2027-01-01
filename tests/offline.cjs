// Confirm that the actual ZIP works without a network or project files.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function run(){
  const archive='docs/Fontur.zip';
  const file='build/clean/Fontur.html';
  assert.equal(execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trim(),'Fontur.html');
  const bytes=execFileSync('unzip',['-p',archive,'Fontur.html'],{maxBuffer:fs.statSync('Fontur.html').size+1});
  assert.deepEqual(bytes,fs.readFileSync('Fontur.html'));
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,bytes);
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({offline:true});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(pathToFileURL(path.resolve(file)).href);
    await page.waitForSelector('#glyphs button');
    await page.uncheck('#fullLatin');
    await page.fill('#text','BLÅBÆR 29,95');
    for(const [i,name] of ['Display','Slab','Relay','Ink'].entries()){
      if(i)await page.selectOption('#style',name==='Ink'?'ink':String(i));
      await page.waitForFunction(t=>document.querySelector('#family').value==='Fontur '+t,name);
      assert.equal(await page.inputValue('#text'),'BLÅBÆR 29,95');
      assert.equal(await page.textContent('#glyphCount'),'46');
      const [svg]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);
      const art=fs.readFileSync(await svg.path(),'utf8');
      assert.equal((art.match(/<path/g)||[]).length,11);
      await page.click('#export');
      const [download]=await Promise.all([page.waitForEvent('download'),page.click('#fontForm button[type=submit]')]);
      assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync('docs/Fontur-'+name+'.ttf'));
      console.log(name,'offline SVG export passed and the font matches the shipped sample');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1});
