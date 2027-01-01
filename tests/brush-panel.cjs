// Run from the directory containing Fontur.html. Optional panel and sizes:
// node tests/brush-panel.cjs build/012/58 24,72,144 > brush-panel.json
// Synthetic pen traces only. Source glyph data never leaves this process.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require('playwright-core');
const {offline}=require('./project.cjs');

// Expected contours at the nominal size. Include a closed loop, an open
// spiral, a dot, overlapping strokes and a descender crossing its bowl.
const samples=[
  ['A',2,'M168 651L406 112L666 647','M244 456L583 450'],
  ['B',3,'M218 113L221 648','M219 121C649 43 675 370 227 357C742 305 683 702 220 640'],
  ['e',2,'M188 401L631 385C639 76 159 88 187 429C201 666 473 669 602 543'],
  ['g',2,'M578 209C443 45 188 164 223 365C254 537 552 493 578 209','M580 136L569 520C567 697 324 717 238 586'],
  ['i',2,'M418 281L413 646','M419 139'],
  ['o',2,'M421 142C730 138 738 627 417 634C105 631 108 135 421 142'],
  ['s',1,'M610 202C446 66 153 165 258 298C312 377 655 373 593 533C545 661 308 666 198 558'],
  ['X',1,'M187 124L643 632','M639 121L191 644'],
  ['Y',1,'M175 114L418 374L655 109','M418 374L411 651'],
  ['loop',2,'M152 591C340 521 659 208 493 125C341 52 307 581 650 631']
];

function references(root){
  const refs={};
  if(!root||root==='-')return refs;
  for(const group of ['upright','slanted','mixed','validation']){
    for(const file of fs.readdirSync(path.join(root,group)).filter(f=>f.endsWith('.packet'))){
      const b=fs.readFileSync(path.join(root,group,file));
      const data=new Int32Array(b.buffer,b.byteOffset,b.length/4),records={};
      for(let i=0;i<data.length;i+=4+3*data[i+2]){
        const ch=String.fromCodePoint(data[i]);
        if('ABegiosXYl'.includes(ch))records[ch]=Array.from(data.slice(i,i+4+3*data[i+2]));
      }
      assert.equal(Object.keys(records).length,10);
      refs[group+'/'+path.basename(file,'.packet')]=records;
    }
  }
  assert.equal(Object.keys(refs).length,20);
  return refs;
}

function panel({samples,refs,sizes}){
  const rows=[];
  const weightChecks=new Map();
  // ft_pen is a conservative probe of whether all four secondary outlines
  // can be generated. A failed probe does not imply a failed font export.
  function weights(record){
    const key=record.join(',');
    if(weightChecks.has(key))return weightChecks.get(key);
    const {e,buffer}=runtime(),out=buffer(new Int32Array(record.length*4));
    const ok=e.ft_pen(...buffer(record),...out)===out[1];
    weightChecks.set(key,ok);
    return ok;
  }
  function sample(d){
    const p=document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('d',d);
    const length=p.getTotalLength(),n=Math.ceil(length/5);
    return Array.from({length:n+1},(_,i)=>{
      const t=n?i/n:.5,{x,y}=p.getPointAtLength(t*length);
      return [Math.round(x),Math.round(y),.16+.77*Math.sin(Math.PI*t)**1.4];
    });
  }
  // Predict collisions on the initial grid, before any recovery pass.
  function grid(points,base){
    const bounds=p=>{
      const xs=p.filter((_,i)=>i%3===0),ys=p.filter((_,i)=>i%3===1);
      return {x:Math.min(...xs),top:Math.max(...ys),bottom:Math.min(...ys)};
    };
    const b=bounds(base.slice(4)),s=bounds(points);
    const scale=(b.top-b.bottom)/(s.top-s.bottom);
    const round=y=>Math.trunc(y+(y<0?-.5:.5));
    const vertex=i=>[Math.trunc(b.x+(points[i]-s.x)*scale+.5),
      round(b.top-(points[i+1]-s.bottom)*scale)];
    let start=0,collisions=0,sourceContours=0,sourceHoles=0,area=0;
    for(let i=0;i<points.length;i+=3){
      const end=points[i+2]===3,j=end?start:i+3;
      area+=points[i]*points[j+1]-points[i+1]*points[j];
      const [x,y]=vertex(i),[u,v]=vertex(j);
      if(x===u&&y===v)collisions++;
      if(end){sourceContours++;if(area<0)sourceHoles++;area=0;start=i+3}
    }
    return {sourceContours,sourceHoles,collisions};
  }
  function audit(record){
    let area=0,start=4,short=Infinity,holes=0,contours=0;
    for(let i=4;i<record.length;i+=3){
      const end=record[i+2]===3,j=end?start:i+3;
      area+=record[i]*record[j+1]-record[i+1]*record[j];
      short=Math.min(short,Math.hypot(record[i]-record[j],record[i+1]-record[j+1]));
      if(end){contours++;if(area>0)holes++;area=0;start=i+3}
    }
    return {nodes:record[2],contours,holes,short,weightProbe:weights(record)};
  }
  for(const [letter,expected,...paths] of samples){
    const ch=letter==='loop'?'l':letter;
    const raw=paths.map(sample);
    const designs={default:face.records.get(ch)};
    for(const [name,records] of Object.entries(refs))designs[name]=records[ch];
    for(const width of sizes)for(const mode of ['constant','pressure','taper']){
      const strokes=raw.map(points=>reducePenStroke(points,4,mode==='pressure'));
      const samples=strokes.flat().length;
      let points,error,svg;
      try{
        if(samples>150)throw Error('Stroke sample limit');
        if(mode==='constant'){
          const d=strokes.map(s=>{
            const xy=s.map(([x,y])=>x+','+y);
            return 'M'+xy.join('L')+(s.length===1?'L'+xy[0]:'');
          }).join('');
          svg='<svg xmlns="http://www.w3.org/2000/svg"><path fill="none" stroke="black" stroke-width="'+
            width+'" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/></svg>';
          points=readPenOutline(new DOMParser().parseFromString(svg,'image/svg+xml').documentElement,runtime()).slice();
        }else points=brushInk(strokes,width,mode).points;
      }catch(e){error=e.message}
      for(const [design,base] of Object.entries(designs)){
        const row={design,letter,width,mode,samples,sourceNodes:points?.length/3||0};
        rows.push(row);
        if(error){row.drop='expand';row.error=error;continue}
        Object.assign(row,grid(points,base));
        let result;
        try{result=mode==='constant'?fitOutline(svg,base):fitBrush(points,base)}
        catch(e){row.drop='fit';row.error=e.message;continue}
        Object.assign(row,audit(result));
        row.nominal=row.contours===expected&&row.holes===(letter==='i'?0:expected-1);
        row.topology=row.contours===row.sourceContours&&row.holes===row.sourceHoles;
      }
    }
  }
  return rows;
}

(async()=>{
  const sizes=(process.argv[3]||'72').split(',').map(Number);
  assert(sizes.every(n=>n>=24&&n<=144&&n%4===0));
  const refs=references(process.argv[2]);
  const engine=process.argv[4]||'chromium';
  const browser=await pw[engine].launch();
  try{
    const {page,faults}=await offline(browser,1200);
    const rows=await page.evaluate(panel,{samples,refs,sizes});
    assert.deepEqual(faults,[]);
    const summary=[];
    for(const width of sizes)for(const mode of ['constant','pressure','taper']){
      const group=rows.filter(r=>r.mode===mode&&r.width===width),ok=group.filter(r=>!r.drop);
      const issues=predicate=>Object.fromEntries(samples.map(([letter])=>[letter,
        group.filter(r=>r.letter===letter&&predicate(r)).length]).filter(([,n])=>n));
      const nodes=ok.map(r=>r.nodes).sort((a,b)=>a-b);
      const result={width,mode,accepted:ok.length,total:group.length,defaultDrops:group.filter(r=>r.design==='default'&&r.drop).map(r=>r.letter),
        expand:issues(r=>r.drop==='expand'),fit:issues(r=>r.drop==='fit'),collidingDrops:issues(r=>r.drop==='fit'&&r.collisions>0),
        topology:issues(r=>r.topology===false),differentFromNominal:issues(r=>r.nominal===false),
        nodes:[nodes[0],nodes[Math.floor(nodes.length/2)],nodes.at(-1)],over256:issues(r=>r.nodes>256),
        unitEdges:issues(r=>r.short<=1),weightProbeFailed:issues(r=>r.weightProbe===false)};
      summary.push(result);
      console.error(JSON.stringify(result));
    }
    console.log(JSON.stringify({engine,summary,rows},null,2));
    if(process.argv.includes('--strict')){
      assert(rows.every(r=>!r.drop),'Some drawings did not fit');
      assert(rows.every(r=>r.topology),'Contour count or winding changed');
      assert(rows.every(r=>r.weightProbe),'A proposed weight could not be built');
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
