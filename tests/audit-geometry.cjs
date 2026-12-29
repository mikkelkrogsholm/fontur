// Pass only paths and literal codepoints from the already generated exports.
const {offline}=require('./project.cjs');
const {chromium}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const dir=process.argv[2];
(async()=>{
 const browser=await chromium.launch();
 try{
  const {page,faults}=await offline(browser,1024);
  const report={};
  for(const [name] of JSON.parse(fs.readFileSync('tests/designs/five.json'))){
   const paths=[...fs.readFileSync(dir+'/'+name+'.svg','utf8').matchAll(/ d="([^"]+)"/g)].map(m=>m[1]);
   assert.equal(paths.length,46);
   const rows=await page.evaluate(paths=>paths.map((d,i)=>{
    const ch='ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ0123456789.,:-!?@'[i];
    const raw=readOutlinePath(d);
    const points=[];
    for(let i=0;i<raw.length;i+=3)points.push({x:raw[i],y:raw[i+1]});
    const {stats}=inspectStructure({points,d});
    let direct=null;
    if(contextLetter(ch)){
     try{
      const data='<svg xmlns="http://www.w3.org/2000/svg"><path d="'+d+'"/></svg>';
      direct=fitOutline(data,face.records.get(ch))[2];
     }catch{direct=false}
    }
    return {ch,stats,direct};
   }),paths);
   assert.equal(rows.filter(r=>r.direct>0).length,29);
   assert.ok(rows.every(r=>r.stats[0]<=100&&r.stats[1]>0));
   console.log(name,rows.length,'analysed, rejected on reimport',rows.filter(r=>r.direct===false).map(r=>r.ch).join(''));
   report[name]=rows;
  }
  assert.deepEqual(faults,[]);
  fs.writeFileSync(dir+'/geometry.json',JSON.stringify(report,null,2));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
