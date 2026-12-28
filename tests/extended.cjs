// Compare each candidate with the locked 0.2 build and the last accepted trial.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const read=f=>JSON.parse(fs.readFileSync(f));
const [file,prev='docs/0.3/00.json',base='docs/0.3/00.json']=process.argv.slice(2);
const rows=read(file),prior=read(prev),start=read(base);
const signed=x=>(x>=0?'+':'')+x.toFixed(2);
const all='ÆØÅ0123456789.,:-!?@';
assert.equal(rows.length,5);
for(const [i,r] of rows.entries()){
  const b=prior[i],z=start[i];
  assert.equal(r.name,z.name);assert.equal(r.name,b.name);
  assert.equal(r.count,r.distinct,r.name+' duplicate');
  assert.equal(r.originals,z.originals,r.name+' source changed');
  assert.equal(r.alphabet,z.alphabet,r.name+' alphabet changed');
  assert.equal(r.hidden,z.hidden);
  assert.equal(r.traced,z.traced);
  if(process.argv.includes('--reproduce')){
    const {ms:time,...measured}=r, {ms:previousTime,...saved}=b;
    assert.deepEqual(measured,saved,r.name+' reproduction');
  }
  if(r.proofByChar){
    assert.equal(Object.keys(r.proofByChar).length,r.count);
    assert.ok(r.proofMatch>=99,r.name+' export at 448px');
    for(const [ch,value] of Object.entries(r.proofByChar))
      assert.ok(value>=98,r.name+' '+ch+' at 448px '+value);
  }
  if(r.match<95&&r.match<z.match-0.1){
    assert.ok(r.proofByChar,r.name+' requires an independent export check');
    console.warn(r.name,'review 112px export',r.match,'vs 448px',r.proofMatch);
  }
  const changes=[...all].filter(c=>r.score[c]!==b.score[c]).map(c=>c+signed(r.score[c]-b.score[c]));
  console.log(r.name,r.count,'extra',r.extra,signed(r.extra-z.extra),signed(r.extra-b.extra),
      'D/N/P',r.danish,r.digits,r.marks,'match',r.match,'points,ttf,svg,ms',r.points,r.bytes,r.svgBytes,r.ms,changes.join(' '));
  if(process.argv.includes('--complete')){
    assert.ok(r.proofByChar,r.name+' missing independent check');
    assert.equal(r.count,46);
    assert.ok(r.extra>z.extra);
    for(const c of all)assert.ok(r.matchByChar[c]>0,r.name+' '+c);
  }
}
console.log('Means',...['extra','danish','digits','marks','match','points','bytes','svgBytes'].map(k=>k+' '+(rows.reduce((s,r)=>s+r[k],0)/5).toFixed(2)));
