// Stream point records over stdin. No project, image or font data is logged.
const fs=require('node:fs'),path=require('node:path');
const wasm=fs.readFileSync(path.join(__dirname,'../build/fontur.wasm')).toString('base64');
const {runtime}=new Function('binary',fs.readFileSync(path.join(__dirname,'../web/engine.js'),'utf8')+
  '\nreturn {runtime};')(wasm);
const records=JSON.parse(fs.readFileSync(0,'utf8'));
const result={300:[],500:[],700:[],900:[]};
for(const record of records){
  const {e,buffer}=runtime();
  const out=buffer(new Int32Array(4*record.length));
  const n=e.ft_pen(...buffer(Int32Array.from(record)),...out);
  for(const [i,weight] of [300,500,700,900].entries()){
    const data=new Int32Array(e.memory.buffer,out[0]+4*i*record.length,record.length);
    result[weight].push(n===out[1]?[...data]:null);
  }
}
process.stdout.write(JSON.stringify(result));
