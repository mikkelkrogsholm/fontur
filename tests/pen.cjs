const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
// A narrow counter, negative left bearing, tall ascender and deep descender.
const glyph=[65,250,8,1,-32,-515,1,-32,940,1,201,940,1,201,-515,3,
  34,-449,1,135,-449,1,135,874,1,34,874,3];
const bad=glyph.slice(0,-1);
const result=JSON.parse(execFileSync(process.execPath,['tools/pen.cjs'],{input:JSON.stringify([glyph,bad])}));
let prev=0;
for(const w of [300,400,500,700,900]){
  if(w!==400)assert.equal(result[w][1],null);
  const rec=w===400?glyph:result[w][0];
  assert.equal(rec.length,glyph.length);
  assert.equal(rec[4],-32);
  assert(rec[5]<-480 && rec[8]>920);
  const area=(rec[10]-rec[4])*(rec[8]-rec[5])-(rec[19]-rec[16])*(rec[23]-rec[17]);
  assert(area>prev && rec[19]>rec[16] && rec[23]>rec[17]);
  prev=area;
}
console.log('Signed pen outlines and invalid input checked');
