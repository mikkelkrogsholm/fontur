const fs=require('node:fs'),path=require('node:path');
const wasm=fs.readFileSync('build/fontur.wasm').toString('base64');
const {weights,familyFont}=new Function('binary',fs.readFileSync('web/engine.js','utf8')+
  '\nreturn {weights,familyFont};')(wasm);
const dest=process.argv[2];
for(const group of ['upright','slanted']){
  const dir=path.join(dest,group);
  for(const name of fs.readdirSync(dir).filter(f=>f.endsWith('.packet'))){
    const packet=new Int32Array(Uint8Array.from(fs.readFileSync(path.join(dir,name))).buffer);
    const target=path.join(dest,'families',group+'-'+name.split('.')[0]);
    fs.mkdirSync(target,{recursive:true});
    for(const [w,style] of weights){
      const bytes=familyFont(packet,'Proof Family',w);
      fs.writeFileSync(path.join(target,style+'.ttf'),bytes);
    }
    console.log(target);
  }
}
