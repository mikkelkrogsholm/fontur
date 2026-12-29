// Independent synthetic skew of a public source, with and without A and H.
const {offline}=require('./project.cjs');
const pw=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs');
const dest=process.argv[2]||'build/skews';
fs.mkdirSync(dest,{recursive:true});
async function check(engine){
 const browser=await pw[engine].launch();
 try{
  const {page,faults}=await offline(browser,1200);
  for(const slope of [0,0.12,0.22,0.32])for(const extra of ['','A','H','AH']){
   const {slopes,count,same,bytes}=await page.evaluate(({slope,extra})=>{
    const chars='KONTUR'+extra;
    const c=document.createElement('canvas');
    c.width=chars.length*420;c.height=400;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.font='bold 320px sans-serif';
    for(let i=0;i<chars.length;i++){
     ctx.setTransform(1,0,-slope,1,420*i+25,330);
     ctx.fillText(chars[i],0,0);
    }
    const ink=ctx.getImageData(0,0,c.width,c.height).data;
    const mask=Uint8Array.from({length:ink.length/4},(_,i)=>ink[i*4+3]);
    const boxes=segment(mask,c.width,128);
    const build=flags=>buildGlyphs(mask,c.width,boxes,chars,[128,28,90,82,51,flags]);
    const original=build(0), result=expandLatin(build(511).packet);
    const same=original.packet.every((v,i)=>result.packet[i]===v);
    c.width=1500;c.height=900;
    const slopes=[...'EHhl'].map(ch=>{
     ctx.clearRect(0,0,c.width,c.height);
     ctx.fill(new Path2D(result.glyphs.get(ch).d));
     const edge=y=>ctx.getImageData(0,y,1500,1).data.findIndex((v,i)=>i%4===3&&v>=128)>>2;
     return (edge(170)-edge(545))/375;
    });
    return {slopes,count:result.glyphs.size,same,bytes:extra?null:Array.from(trueType(result.packet,'Test Slanted'))};
   },{slope,extra});
   console.log(engine,slope,extra,slopes.map(x=>+x.toFixed(3)),count,same);
   assert.equal(count,348);assert.ok(same);
   for(const actual of slopes)assert.ok(Math.abs(actual-slope)<0.035);
   if(bytes)fs.writeFileSync(dest+'/'+engine+slope+'.ttf',Buffer.from(bytes));
  }
  assert.deepEqual(faults,[]);
 }finally{await browser.close()}
}
(async()=>{for(const name of (process.argv[3]||'chromium,firefox,webkit').split(','))await check(name)})().catch(err=>{console.error(err);process.exitCode=1});
