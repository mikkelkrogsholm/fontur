// From a built workshop, node tests/brush-export.cjs build/012/62
// Recheck the rejected g probes from brush-panel.cjs in complete Latin exports.
// Pass each family directly to the independent checker without saving fonts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {offline}=require('./project.cjs');
const {chromium}=require('playwright-core');

function exportCase({packet,width,mode}){
  const paths=['M578 209C443 45 188 164 223 365C254 537 552 493 578 209','M580 136L569 520C567 697 324 717 238 586'];
  function trace(d){
    const p=document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('d',d);
    const length=p.getTotalLength(),n=Math.ceil(length/5);
    return reducePenStroke(Array.from({length:n+1},(_,i)=>{
      const t=i/n,{x,y}=p.getPointAtLength(t*length);
      return [Math.round(x),Math.round(y),.16+.77*Math.sin(Math.PI*t)**1.4];
    }),4,mode==='pressure');
  }
  const strokes=paths.map(trace),base=Int32Array.from(packet);
  let start=0;
  while(start<base.length&&base[start]!==103)start+=4+3*base[start+2];
  if(start>=base.length)throw Error('Missing g');
  const end=start+4+3*base[start+2],g=base.slice(start,end);
  let replacement;
  if(mode==='constant'){
    const d=strokes.map(s=>'M'+s.map(([x,y])=>x+','+y).join('L')).join('');
    const svg='<svg xmlns="http://www.w3.org/2000/svg"><path fill="none" stroke="black" stroke-width="'+
      width+'" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/></svg>';
    replacement=fitOutline(svg,g);
  }else replacement=fitBrush(brushInk(strokes,width,mode).points,g);
  const {e,buffer}=runtime(),out=buffer(new Int32Array(replacement.length*4));
  const probe=e.ft_pen(...buffer(replacement),...out)===out[1];
  const full=packRecords([base.slice(0,start),replacement,base.slice(end)]);
  function encode(bytes){
    let text='';
    for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return btoa(text);
  }
  const fonts={};
  for(const w of [300,400,500,700,900]){
    fonts[w]=encode(familyFont(full,'Brush Audit',w));
  }
  fonts.variable=encode(variableFont(full,'Brush Audit'));
  return {probe,fonts,record:Array.from(replacement)};
}

(async()=>{
  const [root]=process.argv.slice(2);
  const cases=require('./designs/tight-ink.json');
  assert.equal(cases.length,14);
  const browser=await chromium.launch();
  try{
    const {page,faults}=await offline(browser,1200);
    let failed=0;
    for(const {letter,design,width,mode} of cases){
      assert.equal(letter,'g');
      const buf=fs.readFileSync(path.join(root,design+'.packet'));
      const packet=Array.from(new Int32Array(buf.buffer,buf.byteOffset,buf.byteLength/4));
      console.log(design,mode,width);
      try{
        const data=await page.evaluate(exportCase,{packet,width,mode});
        assert(data.probe,'The pen weight probe failed');
        const proc=spawnSync('python3',[path.join(__dirname,'check-brush-export.py')],{
          input:JSON.stringify(data),stdio:['pipe','inherit','inherit']});
        if(proc.status!==0)failed++;
      }catch(error){console.error(error);failed++}
    }
    assert.deepEqual(faults,[]);
    assert.equal(failed,0);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
