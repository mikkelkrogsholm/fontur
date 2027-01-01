const assert=require('node:assert/strict');
const pw=require('playwright-core');
const {execFileSync}=require('node:child_process');
const {offline,download,open,selectGlyph}=require('./project.cjs');

async function check(browser,name){
  const {page,faults}=await offline(browser,name==='chromium'?1200:320);
  page.setDefaultTimeout(7500);
  const press=id=>page.locator('#'+id).press('Enter');
  const mode=value=>page.selectOption('#drawMode',value);
  const ink=()=>page.getAttribute('#drawInk','d');
  const preview=async()=>{
    await press('drawPreview');
    assert(await page.isHidden('#drawDialog'),await page.textContent('#drawError'));
    return page.evaluate(()=>Array.from(reviewDraft.record));
  };
  await page.fill('#text','XX');
  await press('reviewToggle');
  await selectGlyph(page,'X');
  await press('reviewDraw');
  assert.equal(await page.inputValue('#drawMode'),'constant');
  const pad=page.locator('#drawPad');
  await pad.press('Space');
  for(let i=0;i<10;i++)await pad.press('ArrowDown');
  await pad.press('Space');
  await pad.press('Enter');
  const regular=await preview();
  await press('reviewDraw');
  await mode('taper');
  const tapered=await ink();
  assert.match(tapered,/Z$/);
  assert.equal(await page.getAttribute('#drawInk','stroke'),'none');
  await page.locator('#drawSize').press('ArrowRight');
  assert.notEqual(await ink(),tapered);
  await page.locator('#drawSize').press('ArrowLeft');
  assert.equal(await ink(),tapered);
  const draft=await preview();
  assert.notDeepEqual(draft,regular);
  await press('reviewDraw');
  assert.equal(await page.inputValue('#drawMode'),'taper');
  assert.equal(await ink(),tapered);
  await press('drawClear');
  assert.equal(await ink(),'');
  await page.setViewportSize({width:320,height:568});
  await mode('pressure');
  assert(await page.evaluate(()=>{
    const d=document.getElementById('drawDialog');
    return d.scrollWidth<=d.clientWidth&&d.scrollHeight<=d.clientHeight&&d.getBoundingClientRect().height<=innerHeight;
  }));
  let chosen=draft;
  if(name==='chromium'){
    const cdp=await page.context().newCDPSession(page);
    await mode('taper');
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    const touch=await pad.boundingBox();
    for(const [type,t] of [['touchStart',.2],['touchMove',.8],['touchEnd',0]]){
      const touchPoints=t?[{x:touch.x+touch.width*.4,y:touch.y+touch.height*t}]:[];
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    }
    assert.match(await ink(),/Z$/);
    await press('drawUndo');
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:false});
    await mode('pressure');
    const box=await pad.boundingBox();
    async function stroke(reverse){
      for(const [type,t,force] of [['mousePressed',0,.12],['mouseMoved',.5,.95],['mouseMoved',1,.26],['mouseReleased',1,0]]){
        await cdp.send('Input.dispatchMouseEvent',{type,pointerType:'pen',button:'left',
          buttons:type==='mouseReleased'?0:1,force,x:box.x+box.width*(reverse ? .8-.6*t : .2+.6*t),
          y:box.y+box.height*(.2+.6*t)});
      }
    }
    await stroke(false);
    const first=await ink();
    assert.match(first,/Z$/);
    await stroke(true);
    assert.notEqual(await ink(),first);
    await page.keyboard.press('Control+z');
    assert.equal(await ink(),first);
    await stroke(true);
    const crossing=await ink();
    chosen=await preview();
    const samples=await page.evaluate(()=>reviewDraft.drawing.strokes);
    for(const stroke of samples){
      assert.equal(stroke.length,3);
      assert(stroke[0][2]<.15&&stroke[1][2]>.9&&stroke[2][2]>.24&&stroke[2][2]<.28);
    }
    await press('reviewDraw');
    assert.equal(await ink(),crossing);
    await mode('constant');
    const plain=await preview();
    assert.notDeepEqual(plain,chosen);
    await press('reviewDraw');
    await mode('pressure');
    assert.deepEqual(await preview(),chosen);
  }else await press('drawCancel');
  await press('reviewAccept');
  chosen[3]=1;
  const saved=await download(page,'#saveProject');
  assert.deepEqual(JSON.parse(saved.bytes).review.edits.X.accepted,chosen);
  await open(page,saved);
  assert.deepEqual(await page.evaluate(()=>Array.from(face.records.get('X'))),chosen);
  await press('export');
  const font=await download(page,'#fontForm button[type=submit]');
  execFileSync('python3',['-c',`
import io,json,sys
from fontTools.ttLib import TTFont
f=TTFont(io.BytesIO(sys.stdin.buffer.read()),checkChecksums=2)
name=f.getBestCmap()[ord('X')]
r=json.loads(sys.argv[1])
assert list(f['glyf'][name].coordinates)==list(zip(r[4::3],r[5::3]))
assert f['hmtx'][name][0]==r[1]
`,JSON.stringify(chosen)],{input:font.bytes});
  assert.deepEqual(faults,[]);
  console.log(name,'brush preview, keyboard, project, TrueType and 320px layout passed');
}
(async()=>{
  for(const name of ['chromium','firefox','webkit']){
    const browser=await pw[name].launch();
    try{await check(browser,name)}finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
