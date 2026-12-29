const fs=require('node:fs'),assert=require('node:assert/strict');
const compiled=new WebAssembly.Module(fs.readFileSync('build/fontur.wasm'));
function probe(fn){
 const e=new WebAssembly.Instance(compiled).exports;
 e.__wasm_call_ctors?.();
 const n=81,p=e.blood_alloc(n*n,16),q=e.blood_alloc(20,16);
 const mask=new Uint8Array(e.memory.buffer,p,n*n);
 for(let i=0;i<mask.length;i++)mask[i]=Number(fn(i%n,Math.floor(i/n)));
 if(!e.ft_structure(p,n*n,n,q,5))return null;
 return Array.from(new Uint32Array(e.memory.buffer,q,5));
}
const stem=(x,y)=>Math.abs(x-40)<=2&&y>=10&&y<=70;
const bar=(x,y)=>x>=10&&x<=70&&y>=10&&y<=14;
const cases={
 thin:probe(stem),wide:probe((x,y)=>Math.abs(x-40)<=4&&y>=10&&y<=70),
 tee:probe((x,y)=>stem(x,y)||bar(x,y)),
 cross:probe((x,y)=>stem(x,y)||bar(x,y-28)),
 tilted:probe((x,y)=>stem(x,y)||bar(x,y)&&x>=40),
 dot:probe((x,y)=>stem(x,y)||x>=39&&x<=40&&y>=4&&y<=5),
 ring:probe((x,y)=>Math.max(Math.abs(x-40),Math.abs(y-40))<=30&&Math.max(Math.abs(x-40),Math.abs(y-40))>=26)
};
console.log(cases);
assert.deepEqual(cases.thin,[100,5,2,0,0]);
assert.deepEqual(cases.wide,[100,9,2,0,0]);
assert.deepEqual(cases.tee,[100,5,3,1,0]);
assert.deepEqual(cases.cross,[100,5,4,1,0]);
assert.ok(cases.tilted[0]<80);
assert.equal(cases.dot[4],1);
assert.deepEqual(cases.ring.slice(2),[0,0,0]);
for(const fn of [()=>0,()=>1,()=>255])assert.equal(probe(fn),null);
