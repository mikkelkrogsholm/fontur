// Serve ./stage-site.sh output, then node tests/variable-page.cjs http://localhost:8000/fontur/
const assert=require('node:assert/strict');
const fs=require('node:fs');
const engines=require('playwright-core');

async function run(engine,base){
  const browser=await engines[engine].launch();
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base);
    await page.getByText('Try the weight slider').click();
    await page.waitForURL(new URL('variable.html',base).href);
    const sample=page.locator('#specimen');
    await page.evaluate(()=>document.fonts.ready);
    assert(await page.evaluate(()=>[...document.fonts].some(f=>f.family.includes('Fontur Variable')&&f.status==='loaded')));
    for(const width of [1280,768,375,320]){
      await page.setViewportSize({width,height:800});
      await page.fill('#phrase','Blåbær Ø Æ å 123');
      await page.getByRole('button',{name:'Light'}).click();
      const light=await sample.boundingBox();
      await page.getByRole('button',{name:'Black'}).click();
      const black=await sample.boundingBox();
      assert(black.width>light.width,engine+' rendered weight variation');
      await page.locator('#weight').press('ArrowLeft');
      assert.equal(await page.textContent('#value'),'899');
      assert.equal(await sample.evaluate(el=>getComputedStyle(el).fontWeight),'899');
      await page.fill('#phrase','W'.repeat(32));
      assert(await sample.evaluate(el=>{
        const area=el.parentElement.getBoundingClientRect(),box=el.getBoundingClientRect();
        return box.left>=area.left && box.right<=area.right && box.top>=area.top &&
          box.bottom<=area.bottom && document.documentElement.scrollWidth===innerWidth;
      }),engine+' fit at '+width);
    }
    await page.fill('#phrase','🙂');
    assert.match(await page.textContent('#warning'),/🙂/);
    await page.getByRole('button',{name:'Reset'}).click();
    await page.waitForFunction(()=>document.querySelector('#specimen').textContent==='Blåbær');
    assert.equal(await page.inputValue('#weight'),'500');
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('a[download]').click()]);
    assert.equal(download.suggestedFilename(),'Fontur-Variable.ttf');
    assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync('docs/examples/Fontur-Variable.ttf'));
    await page.locator('nav a.button').click();
    await page.waitForSelector('#art svg');
    assert.equal(await page.inputValue('#style'),'2');
    await page.check('#fullLatin');
    await page.click('#export');
    await page.selectOption('#weight','variable');
    await page.getByRole('button',{name:'Save variable TTF'}).waitFor();
    assert.deepEqual(errors,[]);
    console.log(engine,'variable specimen, fit, download and workshop path passed');
  }finally{await browser.close()}
}

(async()=>{
  for(const name of ['chromium','firefox','webkit'])await run(name,process.argv[2]);
})().catch(err=>{console.error(err);process.exitCode=1});
