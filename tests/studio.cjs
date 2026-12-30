const assert=require('node:assert/strict');
const {offline,download}=require('./project.cjs');
const pw=require('playwright-core');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const dir=process.argv[2];
(async()=>{
  for(const name of ['chromium','firefox','webkit']){
    const browser=await pw[name].launch();
    try{
      const {page,context,faults}=await offline(browser,name==='webkit'?375:1260);
      page.setDefaultTimeout(7500);
      const upload=async file=>{
        const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#openType')]);
        await chooser.setFiles(file);
      };
      await upload({name:'invalid.ttf',mimeType:'font/ttf',buffer:Buffer.alloc(24)});
      await page.waitForSelector('#toast');
      await upload(dir+'/upright/Heavy.ttf');
      await page.waitForSelector('#studio[open]');
      const shape=()=>page.getAttribute('#typeShape','d');
      const original=await shape();
      assert.equal(await page.locator('#typeChar option').count(),348);
      await page.uncheck('#extendType');
      assert.equal(await page.locator('#typeChar option').count(),46);
      await page.check('#extendType');
      await page.fill('#typeWidth','95');
      assert.notEqual(await shape(),original);
      await page.click('#resetType');
      assert.equal(await shape(),original);
      await page.fill('#typeWidth','90');
      const edited=await shape();
      await page.selectOption('#typeChar','ø');
      await page.selectOption('#typeChar','A');
      assert.equal(await shape(),edited);
      await page.fill('#typeName','Test Draft');
      await page.selectOption('#typeWeight','700');
      await page.waitForFunction(()=>document.querySelector('#typeProof').style.fontFamily.startsWith('Studio'));
      await page.selectOption('#typeWeight','400');
      assert(await page.isDisabled('#typeSave')&&await page.isDisabled('#typeZip'));
      await page.check('#latinCopy');
      const file=await download(page,'#typeSave');
      const zip=await download(page,'#typeZip');
      const out=dir+'/'+name+'.zip';
      fs.writeFileSync(out,zip.bytes);
      assert.equal(execFileSync('unzip',['-Z1',out],{encoding:'utf8'}).trim().split('\n').length,5);
      assert(execFileSync('unzip',['-p',out,file.name]).equals(file.bytes));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#studio').scrollWidth<=document.querySelector('#studio').clientWidth));
      await page.click('#leaveStudio');
      await page.click('#openType');
      assert.equal(await shape(),edited);
      page.once('dialog',d=>d.accept());
      const [picker]=await Promise.all([page.waitForEvent('filechooser'),page.click('#replaceType')]);
      await picker.setFiles({name:file.name,mimeType:'font/ttf',buffer:file.bytes});
      await page.waitForFunction(()=>document.querySelector('#inventory').textContent.startsWith('Test-Draft'));
      assert(await page.isDisabled('#typeSave'));
      await page.waitForSelector('#studio[open]');
      assert.equal(await shape(),edited);
      assert.deepEqual(faults,[]);
      console.log(name,file.name,zip.bytes.length);
      await context.close();
    }finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
