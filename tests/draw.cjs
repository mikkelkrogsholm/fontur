'use strict'
const {offline,download,open,selectGlyph,record}=require('./project.cjs');
const pw=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const dest=process.argv[2]||'build/drawing';
fs.mkdirSync(dest,{recursive:true});

async function select(page,ch){
  if(await page.isVisible('#glyphSearch'))await page.fill('#glyphSearch',ch);
  await selectGlyph(page,ch);
}

async function stroke(page,points){
  const box=await page.locator('#drawPad').boundingBox();
  const point=([x,y])=>[box.x+x*box.width,box.y+y*box.height];
  await page.mouse.move(...point(points[0]));
  await page.mouse.down();
  for(const p of points.slice(1))await page.mouse.move(...point(p),{steps:12});
  await page.mouse.up();
}
async function cross(page){
  await stroke(page,[[.2,.18],[.8,.82]]);
  await stroke(page,[[.8,.18],[.2,.82]]);
}
async function preview(page){
  await page.locator('#drawPreview').press('Enter');
  assert(await page.isHidden('#drawDialog'),await page.textContent('#drawError'));
  assert(await page.isVisible('#reviewProposedFigure'));
  return page.evaluate(()=>Array.from(reviewDraft.record));
}

async function review(browser,name){
  const {page,faults}=await offline(browser,name==='webkit'?320:1200);
  page.setDefaultTimeout(7500);
  const press=id=>page.locator('#'+id).press('Enter');
  await page.fill('#text','XX');
  await press('reviewToggle');
  await select(page,'X');
  const original=await record(page,'X');
  await press('reviewDraw');
  assert(await page.isDisabled('#drawPreview'));
  await cross(page);
  assert.equal(await page.textContent('#drawCount'),'2 strokes');
  await press('drawUndo');
  assert.equal(await page.textContent('#drawCount'),'1 stroke');
  await press('drawClear');
  assert(await page.isDisabled('#drawPreview'));
  await page.locator('#drawSize').press('ArrowRight');
  assert.equal(await page.inputValue('#drawSize'),'76');
  await cross(page);
  await page.keyboard.press('Escape');
  assert(await page.isHidden('#reviewProposedFigure'));
  assert.deepEqual(await record(page,'X'),original);

  await press('reviewDraw');
  await cross(page);
  const draft=await preview(page);
  assert.equal(draft.filter((v,i)=>i>=6&&i%3===0&&v>=2).length,1);
  assert.deepEqual(await record(page,'X'),original);
  assert.equal(await page.evaluate(()=>reviewDraft.drawing.strokes.flat().length),4);
  await press('reviewDraw');
  await press('drawClear');
  await page.uncheck('#drawGuide');
  assert(await page.isHidden('#drawReference'));
  await press('drawCancel');
  assert.deepEqual(await page.evaluate(()=>Array.from(reviewDraft.record)),draft);
  await press('reviewAccept');
  draft[3]=1;
  await press('reviewLock');
  await press('reviewDraw');
  await stroke(page,[[.3,.15],[.7,.85]]);
  await preview(page);
  assert(await page.isHidden('#reviewAccept'));
  await press('reviewKeepAlternate');
  const saved=await download(page,'#saveProject');
  const edit=JSON.parse(saved.bytes).review.edits.X;
  assert.deepEqual(edit.accepted,draft);
  assert.deepEqual(edit.locked,draft);
  assert.equal(edit.options.kind,'Outline');
  await open(page,saved);
  assert.deepEqual(await page.evaluate(()=>Array.from(face.records.get('X'))),draft);
  assert.equal(await page.evaluate(()=>contextRecords('X').length),1);
  await press('export');
  const file=dest+'/'+name+'.ttf';
  fs.writeFileSync(file,(await download(page,'#fontForm button[type=submit]')).bytes);
  execFileSync('python3',['-c',`
import json,sys
from fontTools.ttLib import TTFont
f=TTFont(sys.argv[1],checkChecksums=2)
name=f.getBestCmap()[ord('X')]
g=f['glyf'][name]
r=json.loads(sys.argv[2])
assert list(g.coordinates)==list(zip(r[4::3],r[5::3]))
assert g.numberOfContours==1 and f['hmtx'][name][0]==r[1] and 'GSUB' in f
`,file,JSON.stringify(draft)]);
  await page.keyboard.press('Escape');
  await page.uncheck('#contextEnabled');
  await press('export');
  const primary=dest+'/'+name+'-primary.ttf';
  fs.writeFileSync(primary,(await download(page,'#fontForm button[type=submit]')).bytes);
  execFileSync('python3',['tests/check-latin.py',primary],{stdio:'inherit'});
  await page.keyboard.press('Escape');
  if(await page.isHidden('#reviewPanel'))await press('reviewToggle');
  await select(page,'K');
  await press('reviewDraw');
  const pad=page.locator('#drawPad');
  await pad.press('Space');
  for(let i=0;i<8;i++)await pad.press('ArrowDown');
  await pad.press('Space');
  await pad.press('Enter');
  await preview(page);
  assert(await page.isHidden('#reviewAccept'));
  await press('reviewDiscard');
  await select(page,'1');
  assert(await page.isHidden('#reviewDraw'));
  assert.deepEqual(faults,[]);
  await page.close();
  console.log(name,'drawing, cancellation, protected letters, project and TrueType passed');
}

async function touchStroke(page,session,points,cancel=false){
  const box=await page.locator('#drawPad').boundingBox();
  for(const [i,[x,y]] of points.entries()){
    await session.send('Input.dispatchTouchEvent',{
      type:i?'touchMove':'touchStart',touchPoints:[{x:box.x+x*box.width,y:box.y+y*box.height}]
    });
  }
  await session.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
}

async function demos(browser){
  for(const preset of ['display','slab','relay','ink']){
    const {page,faults}=await offline(browser,320,'#'+preset);
    await page.setViewportSize({width:320,height:568});
    await page.click('#reviewToggle');
    await select(page,'A');
    await page.click('#reviewDraw');
    assert(await page.evaluate(()=>{
      const d=document.getElementById('drawDialog');
      return document.documentElement.scrollWidth<=innerWidth && d.scrollWidth<=d.clientWidth &&
        d.getBoundingClientRect().height<=innerHeight;
    }));
    const session=await page.context().newCDPSession(page);
    if(preset==='display'){
      const box=await page.locator('#drawPad').boundingBox();
      for(const [type,position] of [['mousePressed',.2],['mouseMoved',.5],['mouseReleased',.8]]){
        await session.send('Input.dispatchMouseEvent',{type,pointerType:'pen',button:'left',
          buttons:type==='mouseReleased'?0:1,x:box.x+.5*box.width,y:box.y+position*box.height});
      }
      assert.equal(await page.textContent('#drawCount'),'1 stroke');
      await page.keyboard.press('Control+z');
      assert(await page.isDisabled('#drawPreview'));
    }
    await session.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    await touchStroke(page,session,[[.2,.2],[.6,.6]],true);
    assert(await page.isDisabled('#drawPreview'));
    await touchStroke(page,session,[[.2,.85],[.5,.15],[.8,.85]]);
    await touchStroke(page,session,[[.26,.62],[.74,.62]]);
    assert.equal(await page.textContent('#drawCount'),'2 strokes');
    const a=await preview(page);
    assert.equal(a.filter((v,i)=>i>=6&&i%3===0&&v>=2).length,2,preset);
    assert.deepEqual(faults,[]);
    await page.close();
    console.log(preset,'crossed A at 320px passed');
  }
}

(async()=>{
  for(const name of process.argv.length>3?process.argv.slice(3):['chromium','firefox','webkit']){
    const browser=await pw[name].launch();
    try{
      await review(browser,name);
      if(name==='chromium')await demos(browser);
    }finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
