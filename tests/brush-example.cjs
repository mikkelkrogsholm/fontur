// Run from the built workshop. Render all three SVGs using the same two strokes.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {offline}=require('./project.cjs');
async function run(){
 const browser=await chromium.launch();
 try{
  const {page,faults}=await offline(browser,1200);
  const examples=await page.evaluate(()=>{
   const strokes=[
    [[576,199,.18],[495,143,.55],[420,136,.86],[328,163,1],[258,238,.88],[235,319,.64],[249,395,.38],[310,444,.17],[399,450,.08],[480,414,.16],[545,328,.2],[576,199,.18]],
    [[583,134,.06],[574,288,.7],[569,475,.98],[557,541,.9],[517,602,.69],[440,634,.43],[355,635,.26],[285,609,.12],[240,565,.05]]
   ];
   const base=face.records.get('g'),width=88;
   const d=strokes.map(s=>'M'+s.map(([x,y])=>x+' '+y).join('L')).join('');
   const pen='<svg xmlns="http://www.w3.org/2000/svg"><path fill="none" stroke="black" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/></svg>';
   return ['constant','taper','pressure'].map(mode=>{
    const record=mode==='constant'?fitOutline(pen,base):fitBrush(brushInk(strokes,width,mode).points,base);
    let path='',move=true;
    for(let i=4;i<record.length;i+=3){
     path+=(move?'M':'L')+record[i]+' '+(-record[i+1]);
     move=record[i+2]===3;
     if(move)path+='Z';
    }
    const xs=record.filter((_,i)=>i>=4&&(i-4)%3===0);
    const ys=record.filter((_,i)=>i>=5&&(i-5)%3===0);
    const box=[Math.min(...xs)-32,-Math.max(...ys)-32,Math.max(...xs)-Math.min(...xs)+64,Math.max(...ys)-Math.min(...ys)+64];
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box.join(' ')+'"><path fill="#1d211e" d="'+path+'"/></svg>\n';
    const again=fitOutline(svg,base);
    if(again[2]!==record[2])throw Error('Failed to reimport '+mode);
    return {mode,svg,nodes:record[2]};
   });
  });
  assert.deepEqual(faults,[]);
  for(const {mode,svg,nodes} of examples){
   const file='docs/examples/g-'+mode+'.svg';
   if(process.argv.includes('--write'))fs.writeFileSync(file,svg);
   assert.equal(svg,fs.readFileSync(file,'utf8'));
   console.log(mode,nodes,svg.length);
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
