const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {offline,download}=require('./project.cjs');
const engines=require('playwright-core');
const root=process.argv[2]||'build/family-workshop';
fs.mkdirSync(root,{recursive:true});
(async()=>{
  for(const name of ['chromium','firefox','webkit']){
    const browser=await engines[name].launch();
    try{
      const {page,faults}=await offline(browser,name==='firefox'?1360:320);
      const show=()=>page.locator('#export').press('Enter');
      await show();
      assert.equal(await page.inputValue('#weight'),'400');
      await page.fill('#family','Fontur Five');
      for(const weight of ['300','400','500','900','700']){
        await page.selectOption('#weight',weight);
        await page.waitForSelector('#weightSample[data-loaded="'+weight+'"]');
        assert(await page.evaluate(()=>document.querySelector('#naming').scrollWidth<=document.querySelector('#naming').clientWidth));
      }
      const single=await download(page,'#fontForm button[type=submit]');
      assert.equal(single.name,'Fontur-Five-Bold.ttf');
      await show();
      const zip=await download(page,'#saveFamily');
      assert.equal(zip.name,'Fontur-Five-Family.zip');
      const path=root+'/'+name+'.zip';
      fs.writeFileSync(path,zip.bytes);
      const bold=execFileSync('python3',['-c',`import sys,zipfile,io
from fontTools.ttLib import TTFont
with zipfile.ZipFile(sys.argv[1]) as z:
 assert len(z.namelist())==5 and z.testzip() is None
 for s in ['Regular','Light','Medium','Bold','Black']:
  f=TTFont(io.BytesIO(z.read('Fontur-Five-'+s+'.ttf')))
  assert len(f.getBestCmap())==350 and f['name'].getBestSubFamilyName()==s
 sys.stdout.buffer.write(z.read('Fontur-Five-Bold.ttf'))`,path]);
      assert.deepEqual(single.bytes,bold);
      await page.uncheck('#fullLatin');
      await show();
      await page.selectOption('#weight','900');
      await page.waitForSelector('#weightSample[data-loaded="900"]');
      const compact=await download(page,'#saveFamily');
      assert(compact.bytes.length<zip.bytes.length);
      assert.deepEqual(faults,[]);
      console.log(name,zip.bytes.length,compact.bytes.length);
    }finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
