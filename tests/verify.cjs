const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=f=>JSON.parse(fs.readFileSync(f));
const [file,prev]=process.argv.slice(2);
const base=read('docs/0.2/00.json'), best=read(prev), rows=read(file);
assert.equal(rows.length,5);
for(const [i,row] of rows.entries()){
  const b=best[i],zero=base[i];
  assert.equal(row.name,b.name);
  assert.equal(row.originals,zero.originals);
  assert.equal(row.count,26);
  assert.equal(row.distinct,26);
  assert.ok(row.hidden>zero.hidden);
  assert.ok(row.match>95);
  for(const key of Object.keys(b).filter(k=>k!=='ms'))assert.deepEqual(row[key],b[key],row.name+' '+key);
  console.log(row.name,'reproduced, 26 distinct paths and source fingerprints identical to 0.1');
}
