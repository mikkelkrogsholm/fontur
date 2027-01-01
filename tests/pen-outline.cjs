'use strict';

const {offline,download,open,selectGlyph}=require('./project.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const browsers=require('playwright-core');
const example=fs.readFileSync('examples/pen.svg','utf8');
const svg=body=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">'+body+'</svg>';
const ink='fill="none" stroke="#0f3a57" stroke-width="14" stroke-linecap="round"';
const stroke=d=>svg('<path '+ink+' d="'+d+'"/>');
const grouped=svg('<g '+ink+'><path d="M18 16L82 104"/><path d="m82 16l-64 88"/></g>');
const compound=stroke('M18 16L82 104 M82 16L18 104');
const loop=svg('<path fill="none" stroke="black" stroke-width="10" stroke-linejoin="round" d="M14 12H86V108H14Z"/>');
const smooth=stroke('M48 10C-2 10 -2 110 48 110S98 10 48 10Z');
const line=stroke('M50 10V110');
const rounded=stroke('M20 20L20 100H80').replace('<path','<path stroke-linejoin="round"');
const invalid=[
  stroke('M20 20L20 100H80'),loop.replace('stroke-linejoin="round"',''),
  line.replace('stroke-linecap="round"',''),line.replace(ink,ink+' stroke-opacity=".6"'),
  example.replace('width="14"','width="15"'),example.replace('stroke="#0f3a57"','stroke="#fff"'),
  example.replace('fill="none"','fill="black"'),example.replace('data-symmetry="x"','data-symmetry="z"'),
  example.replace('<g ','<g transform="scale(2)" '),example.replace('<svg ','<svg transform="skewX(5)" '),
  example.replace('</g>','<path d="M0 0H50V100Z"/></g>'),line.replace('stroke="#0f3a57"','stroke="url(#ink)"'),
  line.replace('<path','<path transform="translate(2)"'),line.replace('<path','<path style="display:none"'),
  line.replace('<path','<path onload="window.injected=true"'),line.replace('<path','<script/><path'),
  line.replace('<path','<path stroke-dasharray="1 2"'),line.replace('fill="none"',''),
  line.replace('0 0 100 120','0 0 100 0'),example.replace('width="100"','width="0"'),
  example.replace('<svg ','<svg preserveAspectRatio="none" '),
  line.replace('round','square'),rounded.replace('stroke-linejoin="round"','stroke-linejoin="bevel"'),
  ...['0','-1','1px','1e-999','1e999','NaN','0xf',''].map(n=>line.replace('width="14"','width="'+n+'"')),
  svg('<g '+ink+'>'+'<path d="M0 0H20"/>'.repeat(129)+'</g>'),
  svg('<g>'.repeat(66)+'<path '+ink+' d="M0 0H20"/>'+'</g>'.repeat(66)),
  stroke('M0 0L1e999 1'), stroke('M10 5L'), stroke(''),stroke('M0 0')
];

async function run(name){
  const browser=await browsers[name].launch();
  try{
    const {page,faults}=await offline(browser,name==='webkit'?390:1200);
    page.setDefaultTimeout(10000);
    await page.fill('#text','X');
    await page.locator('#reviewToggle').press('Enter');
    await page.fill('#glyphSearch','X');
    await selectGlyph(page,'X');
    const records=await page.evaluate(samples=>samples.map(s=>Array.from(fitOutline(s,face.records.get('X')))),[
      example,grouped,compound,example.replaceAll('#0f3a57','rgb(5.88%,22.74%,34.12%)'),
      line,rounded,loop,smooth,stroke('M50 20A40 40 0 1 1 50 100A40 40 0 1 1 50 20Z'),
      stroke('M20 10 Q0 30 20 50 T20 90'),stroke('M20 10V110M80 10V110'),
      stroke('M20 90C5 60 15 30 30 30.001c15 0 25 30 50 5')
    ]);
    for(const same of records.slice(1,4))assert.deepEqual(same,records[0]);
    const contours=r=>r.slice(4).filter((v,i)=>i%3===2&&v===3).length;
    assert.deepEqual(records.map(contours),[1,1,1,1,1,1,2,2,2,1,2,1]);
    assert.ok(records[4][2]>16,'Caps should have circular outlines');
    const accepted=await page.evaluate(samples=>samples.filter(s=>{
      try{fitOutline(s,face.records.get('X'));return true}catch{return false}
    }),invalid);
    assert.deepEqual(accepted,[]);
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#reviewOutline').press('Enter')]);
    await chooser.setFiles({name:'pen.svg',mimeType:'image/svg+xml',buffer:Buffer.from(example)});
    await page.waitForSelector('#reviewProposedFigure');
    const draft=await page.evaluate(()=>({record:Array.from(reviewDraft.record),d:reviewDraft.glyph.d,direct:reviewDraft.direct}));
    assert.equal(draft.direct,true);
    assert.deepEqual(draft.record,records[0]);
    assert.equal(draft.d.split('Z').length,2);
    await page.setInputFiles('#outlineFile',{name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from(invalid[0])});
    await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('stroke-linejoin'));
    assert.deepEqual(await page.evaluate(()=>Array.from(reviewDraft.record)),draft.record);
    assert.ok(!await page.evaluate(()=>window.injected));
    await page.locator('#reviewAccept').press('Enter');
    const project=await download(page,'#saveProject');
    const acceptedX=JSON.parse(project.bytes).review.edits.X.accepted;
    assert.deepEqual(acceptedX.slice(4),draft.record.slice(4));
    await open(page,project);
    assert.deepEqual(await page.evaluate(()=>Array.from(face.records.get('X'))),acceptedX);
    assert.ok((await download(page,'#save')).bytes.toString().includes(draft.d));
    await page.locator('#export').press('Enter');
    await page.waitForFunction(()=>document.querySelector('#exportProof').style.fontFamily==='CurrentProof');
    const font=await download(page,'#fontForm button[type=submit]');
    execFileSync('python3',['-c',`
import io,json,sys
from fontTools.ttLib import TTFont
font=TTFont(io.BytesIO(sys.stdin.buffer.read()))
glyph=font['glyf'][font.getBestCmap()[ord('X')]]
record=json.loads(sys.argv[1])[4:]
assert glyph.numberOfContours == 1
assert list(glyph.coordinates) == list(zip(record[::3],record[1::3]))
assert all(flag & 1 for flag in glyph.flags)
`,JSON.stringify(acceptedX)],{input:font.bytes});
    assert.deepEqual(faults,[]);
    console.log(name,'round pen, compound union, cap and join checks, project, SVG and TrueType passed');
    return acceptedX;
  }finally{await browser.close()}
}
(async()=>{
  let baseline;
  const targets=process.argv.slice(2);
  for(const name of targets.length?targets:['chromium','firefox','webkit']){
    const result=await run(name);
    if(baseline)assert.deepEqual(result,baseline);
    baseline=result;
  }
})().catch(err=>{console.error(err);process.exitCode=1});
