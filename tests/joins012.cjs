// Sweep every workshop width and inspect the actual integer geometry of m.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch();
 let count=0; const paths=[];
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(pathToFileURL(path.resolve('build/012',process.argv[2],'Fontur.html')).href);
  await page.waitForSelector('#glyphs button');
  const faults=[];
  for(const group of ['upright','slanted','validation','mixed']){
   const dir='build/012/fixtures/'+group;
   for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('-seed.svg'))){
    const inputs='data:image/svg+xml;base64,'+fs.readFileSync(dir+'/'+file,'base64');
    const result=await page.evaluate(url=>{
     const {sheet}=readSheet(url), bad=[], outlines=[];
     for(let width=65;width<=125;width++){
      const {packet}=sheetCall(sheet,'KONTUR',[128,28,width,82,51,511]);
      const expanded=expandLatin(packet).packet;
      let j=0;
      while(j<expanded.length && expanded[j]!==109)j+=4+3*expanded[j+2];
      if(j>=expanded.length)throw Error('Missing m');
      outlines.push([...expanded.slice(j+4,j+4+3*expanded[j+2])]);
      // At the valley the two control points must diverge as they rise.
      let found=false;
      for(let i=1;i<expanded[j+2]-1;i++){
       const p=j+4+3*i,x=expanded[p],y=expanded[p+1];
       if(expanded[p+2]!==1||expanded[p-1]!==0||expanded[p+5]!==0)continue;
       const a=expanded[p-2]-y,b=expanded[p+4]-y;
       if(a<=0||b<=0)continue;
       found=true;
       if((expanded[p+3]-x)*a<=(expanded[p-3]-x)*b)bad.push(width);
      }
      if(!found)throw Error('Missing m junction');
     }
     return {bad,outlines};
    },inputs);
    count+=61;
    if(result.bad.length)faults.push([group,file,result.bad]);
    paths.push([group,file,result.outlines]);
   }
  }
  console.log(count,'arch joins checked',JSON.stringify(faults));
  assert.equal(count,1220);
  const check=require("node:child_process").spawnSync("python3",["tests/check-joins012.py"],{input:JSON.stringify(paths),stdio:["pipe","inherit","inherit"]});
  assert.equal(check.status,0);
  assert.equal(faults.length,0);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
