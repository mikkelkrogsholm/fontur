// Feed the real upload and label fields when checking an independent series.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
async function upload(page,label,data){
  await page.setInputFiles('#file',{name:label,mimeType:'image/png',buffer:Buffer.from(data,'base64')});
  await page.waitForFunction(t=>document.querySelector('#style').selectedOptions[0].textContent===t,label);
}
async function run(){
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1300,height:840}});
  await page.goto(pathToFileURL(path.resolve('Fontur.html')).href);
  await page.waitForSelector('#glyphs button');
  await page.uncheck('#fullLatin');
  const faults=[];
  page.on('pageerror',err=>faults.push(String(err)));
  for(const [name,file] of require('./designs/'+(process.argv[2]||'holdout')+'.json')){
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
      const row=canvas.toDataURL().split(',')[1];
      const extra=document.createElement('canvas');
      extra.width=3600;extra.height=420;
      const right=extra.getContext('2d');
      right.drawImage(canvas,0,0);
      right.font=ctx.font;
      right.fillText('S',2440,330);
      right.fillText('Æ',2804,330);
      right.fillText('8',3240,330);
      document.fonts.delete(f);
      return {row,longer:extra.toDataURL().split(',')[1]};
    },{name,raw});
    await upload(page,name+'.png',data.row);
    assert.equal(await page.textContent('#found'),'6 shapes');
    await page.fill('#labels','KONTUR');
    assert.equal(await page.textContent('#glyphCount'),'46',name);
    await page.fill('#text','ÆØÅ0123456789.,:-!?@');
    assert.equal(await page.textContent('#message'),'');
    assert.ok(await page.isEnabled('#save'));
    await page.fill('#text','PACK MY BOX WITH FIVE DOZEN LIQUOR JUGS');
    assert.equal(await page.textContent('#message'),'');
    assert.ok(await page.isEnabled('#save'));
    assert.ok(await page.isEnabled('#export'));
    const originals=()=>page.evaluate(()=>[...face.glyphs.values()].filter(g=>!g.made).map(g=>g.d));
    const input=await originals();
    assert.equal(input.length,6);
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
      assert.deepEqual(await originals(),input);
    }
    await upload(page,name+'-override.png',data.longer);
    await page.fill('#labels','KONTURSÆ8');
    assert.equal(await page.textContent('#glyphCount'),'46');
    const custom=await originals();
    assert.equal(custom.length,9);
    assert.deepEqual(custom.slice(0,6),input);
    assert.equal(await page.locator('#glyphs .constructed').count(),37);
    await page.uncheck('#extend');
    assert.deepEqual(await originals(),custom);
    console.log(name,'KONTUR PNG to 46 glyphs, pangram, three control positions and supplied S, Æ and 8 passed');
  }
  assert.deepEqual(faults,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
