// Regenerate with node tests/variable-example.cjs --write after building Fontur.html.
// Without --write, check the published example against the offline workshop.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');

async function run(){
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({offline:true});
    await page.goto(pathToFileURL('Fontur.html').href);
    await page.waitForSelector('#art svg');
    await page.selectOption('#style','2'); // Original Relay preset.
    await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Relay Latin');
    assert.equal(await page.textContent('#glyphCount'),'348');
    const data=await page.evaluate(()=>Array.from(variableFont(face.packet,'Fontur Variable')));
    const file='docs/examples/Fontur-Variable.ttf';
    if(process.argv.includes('--write'))fs.writeFileSync(file,Buffer.from(data));
    else assert.deepEqual(fs.readFileSync(file),Buffer.from(data));
    console.log(file,data.length,'bytes');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
