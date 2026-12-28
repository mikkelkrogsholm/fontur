const fs=require('fs');
const ids=fs.readdirSync('docs/0.2').filter(n=>/^\d\d\.json$/.test(n)).map(n=>n.slice(0,2)).sort();
const trials=fs.readFileSync('docs/0.2/trials.md','utf8');
const read=id=>JSON.parse(fs.readFileSync('docs/0.2/'+id+'.json'));
const avg=(rows,k)=>(rows.reduce((a,b)=>a+b[k],0)/rows.length).toFixed(2);
const table=['# Measurements by trial','','Scores are percentages. Hidden includes all 20 unseen capitals with zero for each missing letter. Earlier tracks the five suggestions available in 0.1. Export compares the rendered font and the SVG for letters present. All sizes cover the full exported set for that trial. [Method, observations and trade-offs](trials.md).','','| Trial | Decision | Count | Heavy | Narrow | Slab | Serif | Mono | Hidden mean | Earlier | Points¹ | TTF bytes¹ | SVG bytes¹ |','| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'];
for(const id of ids){
 const r=read(id);
 const decision=trials.split('### '+id+' · ')[1]?.match(/\*\*(\w+)/)?.[1];
 if(!decision)throw Error('Missing decision for '+id);
 table.push('| '+['['+id+']('+id+'.json)',decision,r[0].count,...r.map(x=>x.hidden.toFixed(2)),avg(r,'hidden'),avg(r,'first'),...['points','bytes','svgBytes'].map(k=>Math.round(avg(r,k)))].join(' | ')+' |');
}
table.push('','¹ Rounded mean across all five designs. The individual rows, timing, per-letter scores and the fingerprint of the original contours are in the linked JSON files.','');
for(const [i,sample] of read('00').entries()){
 table.push('## '+sample.name,'','| Trial | Hidden | Traced | Export | Points | TTF bytes | SVG bytes | ms |','| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
 for (const id of ids) {
  const x=read(id)[i];
  table.push('| '+[id,x.hidden,x.traced,x.match,x.points,x.bytes,x.svgBytes,x.ms].join(' | ')+' |');
 }
 table.push('');
}
fs.writeFileSync('docs/0.2/measurements.md',table.join('\n'));
