// Exercise geometry at slider extremes against any saved standalone build.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const root=process.argv[2];
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(pathToFileURL(path.resolve(root,'Fontur.html')).href);
  await page.waitForSelector('#glyphs button');
  const groups=process.argv.includes('--twenty')?['upright','slanted','validation','mixed']:['upright','slanted'];
  for(const group of groups){
   const dir=(process.argv.includes('--twenty')?'build/012/fixtures/':'build/sheets/fixtures/')+group;
   fs.mkdirSync(root+'/settings/'+group,{recursive:true});
   for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('-seed.svg'))){
    const inputs='data:image/svg+xml;base64,'+fs.readFileSync(dir+'/'+file,'base64');
    const fonts=await page.evaluate(url=>{
     const {sheet}=readSheet(url);
     const settings=[[65,35,31],[65,100,66],[125,35,66],[125,100,31]];
     return settings.map(([width,arm,level])=>{
      const {packet}=sheetCall(sheet,'KONTUR',[128,28,width,arm,100-level,511]);
      return [width+'-'+arm+'-'+level,[...trueType(expandLatin(packet).packet,'Vector Proof')]];
     });
    },inputs);
    for(const [suffix,bytes] of fonts){
     fs.writeFileSync(root+'/settings/'+group+'/'+file.slice(0,-9)+'-'+suffix+'.ttf',Buffer.from(bytes));
    }
   }
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
