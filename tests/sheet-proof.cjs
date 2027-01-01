// The reference SVG is rendered only after vector generation, for scoring.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {offline}=require('./project.cjs');
const {chromium}=require('playwright-core');
const root=process.argv[2];
async function inspect(url){
  const sheet=readSheet(url).sheet;
  const {data,labels}=sheet;
  const {packet,glyphs}=sheetCall(sheet,labels,[128,28,90,82,51,511]);
  if(glyphs.size!==46)throw Error('Missing base characters');
  const latin=expandLatin(packet);
  if(latin.glyphs.size!==348)throw Error('Incomplete Latin');
  const records=splitDrawings(latin.packet);
  for(const [ch,record] of splitDrawings(packet)){
    if(!sameRecord(records.get(ch),record))throw Error('Changed '+ch);
  }
  const bytes=trueType(latin.packet,'Vector Proof');
  const root=new DOMParser().parseFromString(new TextDecoder().decode(data),'image/svg+xml').documentElement;
  const rendered=document.importNode(root,true);
  rendered.style.position='absolute';
  rendered.style.visibility='hidden';
  document.body.append(rendered);
  try{
    const paths=[...rendered.querySelectorAll('path')];
    const canvas=document.createElement('canvas');
    const size=384;
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    function render(path,flip){
      const b=path.getBBox(),s=(size-4)/Math.max(b.width,b.height);
      ctx.resetTransform();ctx.clearRect(0,0,size,size);
      ctx.translate(size/2,size/2);
      ctx.scale(s,flip?-s:s);
      ctx.translate(-b.x-b.width/2,-b.y-b.height/2);
      ctx.fill(new Path2D(path.getAttribute('d')));
      return ctx.getImageData(0,0,size,size).data;
    }
    const test=document.createElementNS(rendered.namespaceURI,'path');
    rendered.append(test);
    const scores=paths.map((path,i)=>{
      const g=glyphs.get(labels[i]);
      if(!g||g.made)throw Error('Missing original '+labels[i]);
      test.setAttribute('d',g.d);
      const a=render(path,path.getCTM().d<0),b=render(test,false);
      let union=0,common=0;
      for(let j=3;j<a.length;j+=4){
        union+=Math.max(a[j],b[j]);common+=Math.min(a[j],b[j]);
      }
      return +(common*100/union).toFixed(3);
    });
    const overlap=+(scores.reduce((a,b)=>a+b)/scores.length).toFixed(3);
    return {overlap,worst:labels[scores.indexOf(Math.min(...scores))],minimum:Math.min(...scores),scores,
      size:bytes.length,points:[...latin.glyphs.values()].reduce((s,g)=>s+g.count,0),words:[...latin.packet],font:[...bytes]};
  }finally{rendered.remove()}
}
(async()=>{
  const browser=await chromium.launch();
  try{
    const {page,faults}=await offline(browser,1200);
    const report={};
    for(const group of ['upright','slanted']){
      for(const file of fs.readdirSync('build/sheets/00/'+group).filter(f=>f.endsWith('.svg'))){
        const name=file.slice(0,-4);
        for(const kind of ['seed','alphabet','full']){
          const id=group+'-'+name+'-'+kind;
          const path=kind==='full'?'build/sheets/00/'+group+'/'+file:'build/sheets/fixtures/'+group+'/'+name+'-'+kind+'.svg';
          try{
            const {font,words,...row}=await page.evaluate(inspect,'data:image/svg+xml;base64,'+fs.readFileSync(path,'base64'));
            fs.mkdirSync(root+'/vector/latin',{recursive:true});
            fs.writeFileSync(root+'/vector/latin/'+id+'.ttf',Buffer.from(font));
            const target=root+'/vector/'+kind+'/'+group;
            fs.mkdirSync(target,{recursive:true});
            fs.writeFileSync(target+'/'+name+'.packet',Buffer.from(Int32Array.from(words).buffer));
            console.log(id,row.overlap,row.worst,row.minimum,row.size,row.points);
            report[id]=row;
          }catch(e){console.error(id,e.message.split('\n')[0]);process.exitCode=1}
        }
      }
    }
    fs.writeFileSync(root+'/vector/proof.json',JSON.stringify(report,null,2));
    assert.deepEqual(faults,[]);
    assert.equal(Object.keys(report).length,30);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
