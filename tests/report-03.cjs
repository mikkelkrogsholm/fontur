const fs=require('node:fs');
const ids=fs.readdirSync('docs/0.3').filter(n=>/^\d\d\.json$/.test(n)).map(n=>n.slice(0,2)).sort();
const trials=fs.readFileSync('docs/0.3/trials.md','utf8');
const read=id=>JSON.parse(fs.readFileSync('docs/0.3/'+id+'.json'));
const avg=(rows,k)=>(rows.reduce((a,b)=>a+b[k],0)/rows.length).toFixed(2);
const table=['# Fontur 0.3 measurements','','All values for the three new groups are mean ink overlap percentages. Missing characters contribute zero. Costs cover every available glyph in each file. A–Z was checked by comparing all paths and advances with the 0.2 baseline. Export shows SVG and TrueType overlap at a cap height of 112 pixels. The extra 448 pixel check started at trial 05. See the [method and decisions](trials.md).','','| Trial | Decision | Count | ÆØÅ | Digits | Signs | All 20 | Export | 448 px | Points¹ | TTF bytes¹ | SVG bytes¹ |','| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'];
for(const id of ids){
 const r=read(id);
 const decision=trials.split('### '+id+' · ')[1]?.match(/\*\*(\w+)/)?.[1];
 if(!decision)throw Error('Missing decision for '+id);
 table.push('| '+['['+id+']('+id+'.json)',decision,r[0].count,...['danish','digits','marks','extra','match'].map(k=>avg(r,k)),r[0].proofMatch?avg(r,'proofMatch'):'—',...['points','bytes','svgBytes'].map(k=>Math.round(avg(r,k)))].join(' | ')+' |');
}
table.push('','¹ Rounded mean across all five designs. The linked records include the individual scores, source fingerprints and timing.','');
for(const [i,sample] of read('00').entries()){
 table.push('## '+sample.name,'','| Trial | ÆØÅ | Digits | Signs | Traced | Hidden A–Z | Export | 448 px | Points | TTF bytes | SVG bytes | ms |','| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
 for (const id of ids) {
  const x=read(id)[i];
  table.push('| '+[id,x.danish,x.digits,x.marks,x.traced,x.hidden,x.match,x.proofMatch??'—',x.points,x.bytes,x.svgBytes,x.ms].join(' | ')+' |');
 }
 table.push('');
}
fs.writeFileSync('docs/0.3/measurements.md',table.join('\n'));
