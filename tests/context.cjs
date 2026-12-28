// Exercise the offline Blood exports with synthetic and bundled project glyphs.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');

const output=process.argv[2]||'build/context';
fs.mkdirSync(output,{recursive:true});
const wasm=fs.readFileSync('build/fontur.wasm').toString('base64');
const source=fs.readFileSync('web/engine.js','utf8');
const {trueType,selectContextForms,expandLatin,proposeGlyph}=new Function('binary',
  source+'\nreturn {trueType,selectContextForms,expandLatin,proposeGlyph};')(wasm);
const ink=Int32Array.from(JSON.parse(fs.readFileSync('examples/ink.json')).flat());
const capitals='ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ';
const letters=capitals+capitals.toLowerCase();
const pack=records=>Int32Array.from(records.flat());
function record(c,n=0){
  const cp=c.codePointAt(0);
  return [cp,560+n,4,1,cp+20+n,0,1,cp+20,600+n,1,400+n,600,1,400,0,3];
}
const cases=['','B','BBBBBBBBBBBB','ABBB','ABBBA','AB EB IB OB UB','AC EC IC OC UC AD ED ID OD UD AF EF IF OF UF',
  'AEIB AOB OEA','AIUB','OØ AÆ ÆÆÆ ØØØØØ ÅÅ','A B A-B A.B A😀B','Narrow Wide Open Better',
  'aa aA Aa abBa AEb Aæ øø åå','A b E b I b O b','AO EBB BOO ABBA ABA','ZBB ZZ BBBBB'];
const explicit=new Map([
  ['B',[0]],['BBBBBBBBBBBB',[0,1,2,3,4,5,0,1,2,3,4,5]],['ABBB',[0,0,1,2]],
  // Word initials rotate independently of the following vowel-selected drawing.
  ['AB EB IB OB UB',[0,1,0,1,2,0,2,3,0,3,4,0,4,5]],['AEIB AOB OEA',[0,1,2,3,0,1,1,4,0,2,4,2]],
  ['AIUB',[0,1,3,5]],['A B A-B A.B A😀B',[0,0,1,0,2,0,0,0,1,0,0,0,1,0,0]],
]);
const family='Fontur Context';
const run=[];
function testFont(name,base,alts,texts,expected=explicit,familyName=family){
  const packet=pack(alts);
  const original=trueType(base,familyName);
  assert.deepEqual(trueType(base,familyName,new Int32Array()),original,name+' disabled export');
  const enabled=trueType(base,familyName,packet);
  assert.deepEqual(trueType(base,familyName,packet),enabled,name+' repeated export');
  const previews=texts.map(text=>{
    const forms=[...selectContextForms(base,packet,text)];
    assert.equal(forms.length,[...text].length,name+' scalar count '+text);
    assert.deepEqual([...selectContextForms(base,new Int32Array(),text)],Array(forms.length).fill(0));
    if(expected.has(text)) assert.deepEqual(forms,expected.get(text),name+' '+text);
    return [text,forms];
  });
  fs.writeFileSync(path.join(output,name+'-base.ttf'),original);
  fs.writeFileSync(path.join(output,name+'.ttf'),enabled);
  run.push({name,alternates:alts,previews});
}

const compact=pack([...capitals+'-.'].map(c=>record(c)));
const forms=Array.from({length:5},(_,i)=>[...'BAEOIU'].map(c=>record(c,i+1))).flat();
forms.push(record('C',1),record('D',1),record('D',2),record('F',1),record('F',2),record('F',3));
for(const c of 'ÆØÅ') forms.push(record(c,1),record(c,2));
const wide=forms.find(r=>r[0]===66 && r[1]===561);
wide[1]=950;
wide[8]=1110;
const narrow=forms.find(r=>r[0]===66 && r[1]===562);
narrow[1]=390;
const mixed=new Map([...explicit,['aA Aa abBa AEb',[0,1,0,1,2,0,2,0,1,0,0,3,1,2]]]);
testFont('compact',compact,forms,[...cases,'aA Aa abBa AEb'],mixed);

const bare=new Map([['B B B',[0,0,1,0,0]],['BBB BBB BBB',[0,1,0,0,1,0,1,0,0,1,0]]]);
testFont('no-vowels',pack([record('B')]),[record('B',1)],[...bare.keys(),'AB BBB B'],bare);

const sparse=new Map([
  ['MOM MOM MOM',[0,0,2,0,1,0,2,0,2,0,2]],
  ['MOM  MOM MOM',[0,0,2,0,0,0,0,2,0,1,0,2]],
  ['MOM- MOM MOM',[0,0,2,0,0,0,0,2,0,1,0,2]],
  ['MOM -MOM MOM',[0,0,2,0,0,0,0,2,0,1,0,2]],
  ['oMo OMO oMo',[0,2,0,0,0,0,0,0,0,1,0]],
  ['MOM AAAM AAAAM MOM',[0,0,2,0,0,0,0,1,0,0,0,0,0,1,0,2,0,2]],
  ['MMM MMM MMM',[0,1,2,0,1,2,0,0,2,0,1]],
  ['MZZZZZZZZZ MOM',[...Array(11).fill(0),1,0,2]],
  ['MZZZZZZZZZZ MOM',[...Array(12).fill(0),0,0,2]],
]);
testFont('sparse',compact,[record('M',1),record('M',2)],[...sparse.keys()],sparse);

const full=expandLatin(ink).packet;
const allForms=Array.from({length:5},(_,i)=>[...letters].reverse().map(c=>record(c,i+1))).flat();
const sparseFull=[...[1,2,3,4,5].map(i=>record('H',i)),...[...'håÆØ'].map(c=>record(c,1))];
const workshopPhrase='HIM HIM HIM  HHHHHHH hh åå ÆÆ ØØ AH EH IH OH UH';
const workshopForms=[
  [0,0,0],[1,0,0],[2,0,0],[],[0,1,2,3,4,5,0],[1,0],[0,1],[1,0],[0,1],
  [0,1],[0,2],[0,3],[0,4],[0,5],
].flatMap((word,i)=>i?[0,...word]:word);
const sparseFullCases=new Map([[workshopPhrase,workshopForms]]);
testFont('sparse-full-latin',full,sparseFull,[workshopPhrase],sparseFullCases);
// An API packet may interleave letters and signs, fragmenting the shared coverage.
const lettersInPacket=[],signsInPacket=[];
for(let i=0;i<full.length;){
  const end=i+4+3*full[i+2];
  const records=/\p{L}/u.test(String.fromCodePoint(full[i]))?lettersInPacket:signsInPacket;
  records.push([...full.slice(i,end)]);
  i=end;
}
const interleaved=[];
for(let i=0;i<Math.max(lettersInPacket.length,signsInPacket.length);i++){
  if(lettersInPacket[i]) interleaved.push(lettersInPacket[i]);
  if(signsInPacket[i]) interleaved.push(signsInPacket[i]);
}
testFont('interleaved-full-latin',pack(interleaved),sparseFull,[workshopPhrase],sparseFullCases);
const runs=[...letters].map(c=>c.repeat(11));
const neighbours=[...letters].map(c=>[...'AEIOUaeiou'].map(v=>v+c).join(' '));
const fullCases=new Map([...explicit,
  ['MOM\u00a0MOM\u00a0MOM',[0,0,4,0,1,0,4,0,2,0,4]],
  ['áM áM áM',[0,0,0,0,1,0,0,2]],
]);
testFont('full-latin',full,allForms,[...cases,...runs,...neighbours,'MOM\u00a0MOM\u00a0MOM','áM áM áM'],fullCases);

const valid=record('A',1);
const invalid=[
  valid.slice(0,-1),valid.slice(0,6),[...valid,0],record('A'),record('a',1),record('-',1),record('é',1),
  Array(1200001).fill(0),[...valid,...valid],[...valid,...valid.map((v,i)=>i===1?566:v)],
  Array.from({length:6},(_,i)=>record('A',i+1)).flat(),
];
for(const [field,value] of [[0,0x10000],[1,0],[2,-1],[3,2],[4,-1],[5,1201],[6,0],[15,1]]){
  const broken=valid.slice();
  broken[field]=value;
  invalid.push(broken);
}
for(const words of invalid){
  const alts=Int32Array.from(words);
  assert.throws(()=>trueType(compact,family,alts),/contextual/);
  assert.throws(()=>selectContextForms(compact,alts,'AB'),/contextual/);
}
for(const words of [pack([record('B')]),pack([record('A'),record('A')]),compact.slice(0,-1)]){
  assert.throws(()=>trueType(words,family,Int32Array.from(valid)),/contextual/);
  assert.throws(()=>selectContextForms(words,Int32Array.from(valid),''),/contextual/);
}
assert.throws(()=>trueType(compact,family,[]),/contextual/);
assert.throws(()=>selectContextForms(compact,Int32Array.from(valid),'A'.repeat(100001)),/contextual/);

// The optional measurement directory contains the local exports from latin.cjs.
// Derive synthetic Narrow and Wide forms from those generated outlines.
if(process.argv[3]){
  const reports=JSON.parse(fs.readFileSync(path.join(process.argv[3],'latin.json')));
  for(const {name} of reports.designs){
    const sourceFile=path.join(process.argv[3],'latin',name+'.ttf');
    const records=JSON.parse(execFileSync('python3',['tests/check-context.py','--records',sourceFile]));
    const base=pack(records);
    const fromCandidate=trueType(base,'Fontur Test');
    assert.deepEqual(Buffer.from(fromCandidate),fs.readFileSync(sourceFile),name+' measured export');
    const alternates=records.filter(r=>letters.includes(String.fromCodePoint(r[0]))).flatMap(r=>
      ['Narrow','Wide'].map(kind=>[...proposeGlyph(Int32Array.from(r),{kind})]));
    assert.equal(alternates.length,116);
    testFont(name,base,alternates,[...cases,...runs,...neighbours],new Map(), 'Fontur Test');
  }
}

fs.writeFileSync(path.join(output,'context.json'),JSON.stringify(run));
execFileSync('python3',['tests/check-context.py',output],{stdio:'inherit'});
