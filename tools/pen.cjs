// Stream point records over stdin. No project, image or font data is logged.
const fs=require('node:fs'),path=require('node:path');
const wasm=fs.readFileSync(path.join(__dirname,'../build/fontur.wasm')).toString('base64');
const {runtime}=new Function('binary',fs.readFileSync(path.join(__dirname,'../web/engine.js'),'utf8')+
  '\nreturn {runtime};')(wasm);
const records=JSON.parse(fs.readFileSync(0,'utf8'));
const result={};
for(const weight of [300,500,700,900]){
  result[weight]=records.map(record=>{
    const {e,buffer}=runtime();
    const out=buffer(new Int32Array(record.length));
    const n=e.ft_pen(...buffer(Int32Array.from(record)),weight,...out);
    return n===record.length?[...new Int32Array(e.memory.buffer,out[0],n)]:null;
  });
}
process.stdout.write(JSON.stringify(result));
