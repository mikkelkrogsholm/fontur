const fs = require('node:fs');
const read=f=>JSON.parse(fs.readFileSync(f));
const [file,prev]=process.argv.slice(2);
const base=read('docs/0.2/00.json'), best=read(prev||'docs/0.2/00.json'), rows=read(file);
const mean=(a,key)=>a.reduce((s,r)=>s+r[key],0)/a.length;
const diff=v=>(v>=0?'+':'')+v.toFixed(2);
if(rows.length!==5)throw Error('Expect five samples');
for(const [i,row] of rows.entries()){
  const b=best[i],zero=base[i];
  if(row.name!==b.name||row.originals!==zero.originals||row.count!==row.distinct)throw Error('Check source fidelity or duplicate paths for '+row.name);
  const changes=Object.keys(row.score).map(c=>[c,row.score[c]-b.score[c]]).filter(([,n])=>Math.abs(n)>=1);
  console.log(row.name.padEnd(8),row.count,'hidden',row.hidden,diff(row.hidden-zero.hidden),diff(row.hidden-b.hidden),
     'old',row.first,'match',row.match,'cost',row.points,row.bytes,row.svgBytes,row.ms,
     changes.map(([c,n])=>c+diff(n)).join(' '));
}
console.log('Mean hidden',mean(rows,'hidden').toFixed(2),'old',mean(rows,'first').toFixed(2),'vs baseline',diff(mean(rows,'hidden')-mean(base,'hidden')),'vs best',diff(mean(rows,'hidden')-mean(best,'hidden')));
