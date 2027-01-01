// node tests/variable.cjs build/012/NN [output-directory]
// python3 tests/check-variable.py build/012/NN [output-directory]
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const wasm=fs.readFileSync('build/fontur.wasm').toString('base64');
const {weights,familyFont,variableFont}=new Function('binary',fs.readFileSync('web/engine.js','utf8')+
  '\nreturn {weights,familyFont,variableFont};')(wasm);
const source=process.argv[2],out=process.argv[3]||path.join(source,'variable');

function writeProof(name,packet,alternates){
  const family='Proof Family',target=path.join(out,name);
  fs.mkdirSync(target,{recursive:true});
  for(const [w,style] of weights){
    fs.writeFileSync(path.join(target,style+'.ttf'),familyFont(packet,family,w,alternates));
  }
  const bytes=variableFont(packet,family,alternates);
  assert(bytes instanceof Uint8Array && bytes.length>0,name);
  fs.writeFileSync(path.join(target,'Variable.ttf'),bytes);
}

for(const group of ['upright','slanted','validation','mixed']){
  const dir=path.join(source,group);
  const files=fs.readdirSync(dir).filter(f=>f.endsWith('.packet'));
  assert.equal(files.length,5,dir);
  for(const file of files){
    const packet=new Int32Array(Uint8Array.from(fs.readFileSync(path.join(dir,file))).buffer);
    writeProof(group+'-'+path.basename(file,'.packet'),packet);
  }
}
const record=x=>Int32Array.of(65,650,4,1,50,0,1,50,650,1,x,650,1,x,0,3);
writeProof('context',record(420),record(490));
// Expanded mapping plus contextual substitutions and kerning in one font.
const stem=x=>[x,0,1,x,650,1,x+80,650,1,x+80,0,3];
const latin=Int32Array.from([...record(480),97,650,4,1,50,0,1,50,650,1,350,650,1,350,0,3,
  72,630,8,1,...stem(50),...stem(500),
  86,600,3,1,290,0,1,70,650,1,510,650,3]);
writeProof('pairs',latin,record(490));
assert.throws(()=>variableFont(Int32Array.of(65,400,3,1),'Broken'));
assert.throws(()=>variableFont(record(420),'Broken',Int32Array.of(65,400,3,1)));
assert.throws(()=>variableFont(record(420),'---'));
// One valid but unweightable drawing cannot form a whole variable family.
const dense=[65,800,260,1];
for(let i=0;i<260;i++){
  const t=-2*Math.PI*i/260;
  dense.push(Math.round(400+350*Math.cos(t)),Math.round(400+350*Math.sin(t)),i===259?3:1);
}
assert(familyFont(Int32Array.from(dense),'Dense',400).length);
assert.throws(()=>variableFont(Int32Array.from(dense),'Dense'));
console.log('Wrote 20 variable families and two contextual proofs to',out);
