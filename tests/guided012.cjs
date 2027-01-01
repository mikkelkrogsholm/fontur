// Separate experiment. Only the six SVG paths and the additional n
// enter the browser. The independent scorer never runs in the workshop.
const {offline}=require('./project.cjs');
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root='build/012', trial=path.join(root,process.argv[2]),dest=path.join(trial,'guided');
async function generate({url,outline}){
  const {sheet}=readSheet(url);
  const six=expandLatin(sheetCall(sheet,'KONTUR',[128,28,90,82,51,511]).packet);
  const records=splitDrawings(six.packet);
  const draft=fitOutline(outline,records.get('n'));
  const {e,buffer}=runtime();
  const available=Uint32Array.from([...records.values()].filter(r=>r[3]),r=>r[0]);
  if(e.ft_next(...buffer(available))!==110)throw Error('Missing arch recommendation');
  const out=buffer(new Int32Array(Math.min(1200000,six.packet.length+draft.length*available.length)));
  const size=e.ft_related(...buffer(six.packet),...buffer(draft),...buffer(available),...out);
  const related=splitDrawings(new Int32Array(e.memory.buffer,out[0],size).slice());
  records.set('n',draft);
  for(const [ch,r] of related){
    if(!records.get(ch)?.[3]||ch==='n')throw Error('Overwrote a source');
    records.set(ch,r);
  }
  const bytes=trueType(packRecords([...records.values()]),'Guided');
  return {bytes:Array.from(new Uint8Array(bytes)),changed:[...related.keys()].join('')};
}
(async()=>{
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch();
  try{
    const {page,faults}=await offline(browser,1200);
    const cases=JSON.parse(execFileSync('python3',['tests/guided012.py',trial,'sources']));
    assert.equal(cases.length,20);
    const edits={};
    for(const {group,name,outline} of cases){
      const url='data:image/svg+xml;base64,'+fs.readFileSync(path.join(root,'fixtures',group,name+'-seed.svg'),'base64');
      const {bytes,changed}=await page.evaluate(generate,{url,outline});
      fs.writeFileSync(path.join(dest,group+'-'+name+'.ttf'),Buffer.from(bytes));
      edits[group+'/'+name]=changed;
    }
    assert.deepEqual(faults,[]);
    fs.writeFileSync(path.join(dest,'edits.json'),JSON.stringify(edits));
  }finally{await browser.close()}
  execFileSync('python3',['tests/guided012.py',trial,'score'],{stdio:'inherit'});
  execFileSync('python3',['tests/check-latin.py',dest],{stdio:'inherit'});
})().catch(err=>{console.error(err);process.exitCode=1});
