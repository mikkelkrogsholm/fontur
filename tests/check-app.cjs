// Feed the real upload and label fields when checking an independent series.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
async function run(){
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1300,height:840}});
  await page.goto(pathToFileURL(path.resolve('Fontur.html')).href);
  await page.waitForSelector('#glyphs button');
  const faults=[];
  page.on('pageerror',err=>faults.push(String(err)));
  for(const [name,file] of require('./designs/holdout.json')){
    const root=process.env.FONTUR_FONTS||'/usr/share/fonts/truetype';
    const raw=fs.readFileSync(path.join(root,file)).toString('base64');
    const data=await page.evaluate(async({name,raw})=>{
      const f=await new FontFace(name,Uint8Array.from(atob(raw),c=>c.charCodeAt(0))).load();
      document.fonts.add(f);
      const canvas=document.createElement('canvas');
      canvas.width=2400;canvas.height=420;
      const ctx=canvas.getContext('2d');
      ctx.font='325px '+name;
      [...'KONTUR'].forEach((ch,i)=>ctx.fillText(ch,i*400+40,330));
      document.fonts.delete(f);
      return canvas.toDataURL().split(',')[1];
    },{name,raw});
    const label=name+'.png';
    await page.setInputFiles('#file',{name:label,mimeType:'image/png',buffer:Buffer.from(data,'base64')});
    await page.waitForFunction(t=>document.querySelector('#style').selectedOptions[0].textContent===t,label);
    assert.equal(await page.textContent('#found'),'6 shapes');
    await page.fill('#labels','KONTUR');
    assert.equal(await page.textContent('#glyphCount'),'26',name);
    await page.fill('#text','PACK MY BOX WITH FIVE DOZEN LIQUOR JUGS');
    assert.equal(await page.textContent('#message'),'');
    assert.ok(await page.isEnabled('#save'));
    assert.ok(await page.isEnabled('#export'));
    for (const [width,bar,arm] of [[65,31,35],[125,66,100],[90,49,82]]){
      const issues=await page.evaluate(async([w,b,a])=>{
        document.querySelector('#width').value=w;
        document.querySelector('#level').value=b;
        document.querySelector('#arm').value=a;
        refresh();
        if(!face)return [document.querySelector('#message').textContent];
        const font=await new FontFace('LayoutProof',trueType(face.packet,'Fontur Test')).load();
        const errors=[];
        if(font.status!=='loaded')errors.push('font load');
        for(const [ch,g] of face.glyphs){
          const n=g.points.filter(p=>!isFinite(p.x)||p.x<0||p.x>g.advance+30||p.y<-180||p.y>910).length;
          if(n)errors.push(ch+' bounds');
        }
        return errors;
      },[width,bar,arm]);
      assert.deepEqual(issues,[],name+' '+width);
    }
    console.log(name,'KONTUR PNG to A–Z, pangram and three control positions passed');
  }
  assert.deepEqual(faults,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
