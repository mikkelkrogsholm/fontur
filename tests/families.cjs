const fs=require('node:fs'),path=require('node:path');
const wasm=fs.readFileSync('build/fontur.wasm').toString('base64');
const {weights,familyFont,trueType}=new Function('binary',fs.readFileSync('web/engine.js','utf8')+
  '\nreturn {weights,familyFont,trueType};')(wasm);
const dest=process.argv[2];
for(const group of ['upright','slanted']){
  const dir=path.join(dest,group);
  for(const name of fs.readdirSync(dir).filter(f=>f.endsWith('.packet'))){
    const packet=new Int32Array(Uint8Array.from(fs.readFileSync(path.join(dir,name))).buffer);
    const target=path.join(dest,'families',group+'-'+name.split('.')[0]);
    fs.mkdirSync(target,{recursive:true});
    for(const [w,style] of weights){
      const bytes=familyFont(packet,'Proof Family',w);
      if(w===400)require('node:assert/strict').deepEqual(bytes,trueType(packet,'Proof Family'));
      fs.writeFileSync(path.join(target,style+'.ttf'),bytes);
    }
    console.log(target);
  }
}
const assert=require('node:assert/strict');
// A valid but over-budget outline must never produce five identical styles.
const dense=[65,800,260,1];
for(let i=0;i<260;i++){
  const t=-2*Math.PI*i/260;
  dense.push(Math.round(400+350*Math.cos(t)),Math.round(400+350*Math.sin(t)),i===259?3:1);
}
assert(trueType(Int32Array.from(dense),'Dense').length);
for(const w of [300,500,700,900]){
  assert.throws(()=>familyFont(Int32Array.from(dense),'Dense',w),/Could not generate/);
  assert.throws(()=>familyFont(Int32Array.of(65,400,3,1),'Broken',w),/Could not generate/);
}
// Alternate outlines travel through the same weight transform as base glyphs.
const record=x=>[65,650,4,1,50,0,1,50,650,1,x,650,1,x,0,3];
const context=path.join(dest,'context-weights');
fs.mkdirSync(context,{recursive:true});
for(const [w,style] of weights){
  const bytes=familyFont(Int32Array.from(record(420)),'Context Proof',w,Int32Array.from(record(490)));
  fs.writeFileSync(path.join(context,style+'.ttf'),bytes);
}
