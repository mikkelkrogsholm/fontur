const assert = require('node:assert/strict');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const engines = require('playwright-core');

const htSample='<svg xmlns="http://www.w3.org/2000/svg" width="270" height="160"><path d="M10 10h21v55h62V10h21v140H93V86H31v64H10ZM140 10h120v29h-49v111h-22V39h-49Z"/></svg>';
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ',extra='ÆØÅ0123456789.,:-!?@';
const presetsOnly = process.argv.includes('--presets');
const saveAssets = process.argv.includes('--assets');
const targets = process.argv.filter(a=>['chromium','firefox','webkit'].includes(a));
const url = pathToFileURL(path.resolve('Fontur.html')).href;
fs.mkdirSync('build',{recursive:true});

async function download(page,selector){
  const [file]=await Promise.all([page.waitForEvent('download'),page.click(selector)]);
  return fs.readFileSync(await file.path());
}
async function fontFile(page){
  await page.click('#export');
  await page.waitForFunction(()=>document.querySelector('#exportProof').style.fontFamily==='CurrentProof');
  return download(page,'#fontForm button[type=submit]');
}
function validate(bytes){
  assert.equal(bytes.readUInt32BE(0),0x10000);
  assert.equal(bytes.length%4,0);
  let sum=0;
  for(let i=0;i<bytes.length;i+=4)sum=(sum+bytes.readUInt32BE(i))>>>0;
  assert.equal(sum,0xb1b0afba);
  const tags=[];
  for(let n=0;n<bytes.readUInt16BE(4);n++){
    const i=12+16*n,offset=bytes.readUInt32BE(i+8),size=bytes.readUInt32BE(i+12);
    const tag=bytes.toString('ascii',i,i+4);
    tags.push(tag);
    assert.ok(offset+size<=bytes.length);
    assert.equal(offset%4,0);
    let s=0;
    for(let k=0;k<size;k+=4){
      if(tag==='head'&&k===8)continue;
      s=(s+bytes.readUInt32BE(offset+k))>>>0;
    }
    assert.equal(s,bytes.readUInt32BE(i+4),tag);
  }
  assert.deepEqual(tags,['OS/2','cmap','glyf','head','hhea','hmtx','loca','maxp','name','post']);
}
// The browser's own font rasterizer must agree with the downloaded SVG.
// Compare alpha masks, not RGB, since the logo uses two colors.
async function overlap(page,font,svg,word,scale=.3){
  return page.evaluate(async({data,svg,word,s})=>{
    const f=new FontFace('ProofCheck',Uint8Array.from(atob(data), c=>c.charCodeAt(0)));
    await f.load();
    document.fonts.add(f);
    try{
      const dims=svg.match(/viewBox="0 -190 (\d+) (\d+)"/);
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(+dims[1]*s)+10;
      canvas.height=Math.ceil(+dims[2]*s)+4;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const img=new Image();
      img.src='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(svg)));
      await img.decode();
      ctx.drawImage(img,2,0,+dims[1]*s,+dims[2]*s);
      const a=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.font=1000*s+'px ProofCheck';
      // Whole-pixel advances accumulate up to 3px of drift over a full alphabet.
      if(word.length>=12)ctx.textRendering='geometricPrecision';
      ctx.fillText(word,2,910*s);
      const b=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let common=0,all=0;
      for(let i=3;i<a.length;i+=4){common+=Math.min(a[i],b[i]);all+=Math.max(a[i],b[i])}
      return common/all;
    }finally{document.fonts.delete(f)}
  },{data:font.toString('base64'),svg:svg.toString(),word,s:scale});
}
async function upload(page,name,mimeType,buffer,count,labels){
  await page.locator('#file').setInputFiles({name,mimeType,buffer});
  await page.waitForFunction(([filename,n])=>document.querySelector('#style').selectedOptions[0].textContent===filename&&document.querySelector('#found').textContent===n+' shapes',[name,count]);
  assert.ok(await page.isDisabled('#export'));
  await page.fill('#labels',labels);
  await page.waitForSelector('#glyphs button');
}
async function testPresets(page,target){
  await page.goto(url+'#ink?text=Vinterm%C3%B8rke');
  await page.waitForSelector('#art svg');
  assert.equal(await page.inputValue('#style'),'ink');
  assert.equal(await page.inputValue('#text'),'Vintermørke');
  assert.equal(await page.getAttribute('#art svg','aria-label'),'VINTERMØRKE');
  assert.equal(await page.textContent('#glyphCount'),'46');
  assert.match(await page.textContent('#inkAbout'),/5 source drawings and 41 individually designed glyphs/);
  for(const selector of ['#sourceControls','#buildControls','#spacingControls','[data-view="source"]','#reset','#legend']){
    assert.ok(await page.isHidden(selector),selector);
  }
  const mark=await page.getAttribute('#brandGlyph path','d');
  assert.ok(mark);

  await page.fill('#text',letters.toLowerCase()+extra.toLowerCase());
  await page.click('[data-view="outline"]');
  assert.equal(await page.locator('#art circle').count(),3055);
  assert.ok(await page.isVisible('#legend'));
  assert.equal(await page.locator('#art path[stroke="#1d211f"]').count(),5);
  assert.equal(await page.locator('#art path[stroke="#ec4524"]').count(),41);
  const svg=await download(page,'#save');
  assert.equal((svg.toString().match(/<path/g)||[]).length,46);
  assert.doesNotMatch(svg.toString(),/#ec4524|<image|<text|<circle/);
  await page.click('[data-view="type"]');
  await page.click('#export');
  assert.equal(await page.inputValue('#family'),'Fontur Ink');
  assert.equal(await page.getAttribute('#family','readonly'),'');
  await page.waitForFunction(()=>document.querySelector('#exportProof').style.fontFamily==='CurrentProof');
  const font=await download(page,'#fontForm button[type=submit]');
  validate(font);
  assert.deepEqual(font,fs.readFileSync('docs/Fontur-Ink.ttf'));
  // Ink has very thin strokes. One pixel per font unit avoids cumulative rounding of its advances.
  const score=await overlap(page,font,svg,letters.toLowerCase()+extra.toLowerCase(),1);
  assert.ok(score>.95,score);
  console.log(target,'Ink',font.length+' bytes, SVG/TTF overlap '+(100*score).toFixed(2)+'%');

  for(const name of ['Display','Slab','Relay']){
    await page.goto(url+'#'+name.toLowerCase()+'?text=Bl%C3%A5b%C3%A6r%20%4029,95');
    await page.waitForFunction(n=>document.querySelector('#family').value==='Fontur '+n,name);
    assert.equal(await page.inputValue('#text'),'Blåbær @29,95');
    assert.ok(await page.isEnabled('#save'));
    assert.ok(await page.isVisible('#sourceControls'));
    assert.equal(await page.getAttribute('#brandGlyph path','d'),mark);
    if(name==='Display'){
      assert.equal(mark,await page.getAttribute('button[aria-label="Append F"] path','d'));
    }
  }
  await page.goto(url+'#ink?text=%3Cimg%3E');
  await page.waitForFunction(()=>document.querySelector('#text').value==='FONTUR');
  await page.fill('#text','INK');
  await page.goto(url+'#ink?text='+('X'.repeat(49)));
  await page.waitForFunction(()=>document.querySelector('#text').value==='FONTUR');

  await upload(page,'personal.svg','image/svg+xml',Buffer.from(htSample),2,'HT');
  await page.fill('#text','FHTH');
  await page.focus('#space');
  await page.keyboard.press('Home');
  await page.waitForFunction(()=>document.querySelector('output[for=space]').textContent==='0 / 1000 em');
  await page.click('[data-view="outline"]');
  const customArt=await page.locator('#art svg').innerHTML();
  await page.selectOption('#style','ink');
  await page.selectOption('#style','0');
  await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Display');
  await page.selectOption('#style','custom');
  await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Custom');
  assert.equal(await page.inputValue('#labels'),'HT');
  assert.equal(await page.inputValue('#text'),'FHTH');
  assert.equal(await page.inputValue('#space'),'0');
  assert.equal(await page.getAttribute('[data-view="outline"]','aria-pressed'),'true');
  assert.equal(await page.locator('#art svg').innerHTML(),customArt);
  assert.ok(await page.isVisible('#importOpts'));

  const desktop=page.viewportSize();
  await page.setViewportSize({width:375,height:812});
  await page.goto(url+'#ink?text=R%C3%98DGR%C3%98D%20MED%20FL%C3%98DE');
  await page.waitForFunction(()=>document.querySelector('#art svg')?.getAttribute('aria-label')==='RØDGRØD MED FLØDE');
  await page.click('[data-view="outline"]');
  await page.waitForFunction(()=>{
    const radius=document.querySelector('#art circle')?.getBoundingClientRect().width/2;
    return radius>=.35&&radius<=.8;
  });
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize(desktop);
  console.log(target,'Ink links, mobile outlines and restored custom image passed');
}
async function test(target){
  const browser=await engines[target].launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1360,height:840}});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
    if(presetsOnly){
      await testPresets(page,target);
      assert.deepEqual(errors,[]);
      return;
    }
    await page.goto(url);
    await page.waitForSelector('#art svg');
    await page.uncheck('#fullLatin');
    await page.fill('#text','FONTUR');
    const shapes=new Set(), marks=[], alphabets=[],phrases=[];
    for(const [index,name] of ['Display','Slab','Relay'].entries()){
      // Keep consecutive six-file batches below Chromium's download rate limit.
      if(target==='chromium'&&index)await page.waitForTimeout(1100);
      if(index)await page.selectOption('#style',String(index));
      await page.waitForFunction(n=>document.querySelector('#family').value==='Fontur '+n,name);
      assert.equal(await page.inputValue('#labels'),'KONTUR');
      assert.equal(await page.inputValue('#text'),'FONTUR');
      assert.equal(await page.textContent('#glyphCount'),'46');
      assert.equal(await page.locator('#glyphs span').allTextContents().then(c=>c.join('')),letters+extra);
      assert.equal(await page.textContent('#found'),'6 shapes');
      assert.match(await page.textContent('#contributions'),/6 supplied.*40 constructed/);
      assert.equal(await page.locator('.constructed').count(),40);
      // E and F must keep open apertures even with long projecting tips.
      // Count all contours in the actual 3 x 3 x 3 slider combinations.
      if(target==='chromium'){
        const failures=await page.evaluate(()=>{
          const boxes=segment(source.dark,source.w,128);
          const issues=[];
          for(const width of [65,90,125])for(const height of [31,49,66])for(const arm of [35,82,100]){
            const options=[128,28,width,arm,100-height,511];
            const {glyphs}=buildGlyphs(source.dark,source.w,boxes,'KONTUR',options);
            if(glyphs.size!==46)issues.push(['missing',width,height,arm]);
            if(new Set([...'0123456789'].map(c=>glyphs.get(c)?.advance)).size!==1)issues.push(['cell',width,height,arm]);
            for(const g of glyphs.values()){
              if(!g.made)continue;
              const rings=g.d.match(/M/g).length;
              const expected=g.char==='Å'?4:'BØ8'.includes(g.char)?3:'ADPQÆ0469:!?@'.includes(g.char)?2:1;
              if(rings!==expected)issues.push([g.char,width,height,arm,rings]);
              if(g.points.some(p=>p.x<0||p.x>g.advance||p.y<-190||p.y>900))
                issues.push([g.char,width,height,arm,'bounds']);
            }
          }
          return issues;
        });
        assert.deepEqual(failures,[],name+' contour count '+failures.join(' / '));
      }
      const svg=await download(page,'#save');
      marks.push(svg.toString());
      assert.equal((svg.toString().match(/<path/g)||[]).length,6);
      assert.doesNotMatch(svg.toString(),/<image|<text/);
      const f=await page.getAttribute('button[aria-label="Append F"] path','d');
      shapes.add(f);
      assert.ok(svg.includes(f));
      if(!index){
        assert.equal(await page.getAttribute('#brandGlyph path','d'),f);
        if(saveAssets&&target==='chromium'){
          await page.mouse.move(2,2);
          await page.screenshot({path:'docs/fontur.png',fullPage:true});
          fs.writeFileSync('docs/fontur.svg',svg);
        }
      }
      const font=await fontFile(page);
      validate(font);
      const score=await overlap(page,font,svg,'fontur');
      console.log(target,name,font.length+' bytes, SVG/TTF overlap '+(100*score).toFixed(2)+'%');
      assert.ok(score>.96);
      if(saveAssets&&target==='chromium')fs.writeFileSync('docs/Fontur-'+name+'.ttf',font);
      await page.fill('#text','ABCDEFGHIJKLMNOPQRSTUVWXYZ');
      const abc=await download(page,'#save');
      assert.equal((abc.toString().match(/<path/g)||[]).length,26);
      const fullScore=await overlap(page,font,abc,'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
      console.log(target,name,'alphabet match',fullScore.toFixed(4));
      assert.ok(fullScore>.95);
      await page.fill('#text',extra.toLowerCase());
      const additions=await download(page,'#save');
      assert.equal((additions.toString().match(/<path/g)||[]).length,20);
      assert.match(additions.toString(),/viewBox="0 -190 \d+ 1091"/);
      const scoreExtra=await overlap(page,font,additions,extra.toLowerCase());
      console.log(target,name,'new characters',scoreExtra.toFixed(4));
      assert.ok(scoreExtra>.95);
      await page.fill('#text',letters+extra);
      const full=await download(page,'#save');
      assert.equal((full.toString().match(/<path/g)||[]).length,46);
      alphabets.push(full.toString());
      const phrase=['BLÅBÆR 29,95','SØNDAG 10:30','HEJ@FONTUR.DK'][index];
      await page.selectOption('#examples',phrase);
      const proof=await download(page,'#save');
      assert.ok(await overlap(page,font,proof,phrase)>.95);
      phrases.push(proof.toString());
      await page.fill('#text','FONTUR');
      if(target==='chromium')fs.writeFileSync('build/'+name+'.ttf',font);
    }
    assert.equal(shapes.size,3);
    if(saveAssets&&target==='chromium')require('./specimen.cjs')(marks);
    if(saveAssets&&target==='chromium')require('./alphabet.cjs')(alphabets,phrases);
    await page.click('#signsTab');
    assert.equal(await page.locator('#glyphs button:visible').count(),17);
    await page.click('button[aria-label="Append @"]');
    assert.equal(await page.inputValue('#text'),'FONTUR@');
    await page.click('#lettersTab');
    assert.equal(await page.locator('#glyphs button:visible').count(),29);
    for(const text of ['HVAD SÅ?','HEJ@FONTUR.DK','SØNDAG 10:30','BLÅBÆR 29,95']){
      await page.selectOption('#examples',text);
      assert.equal(await page.inputValue('#text'),text);
      assert.ok(await page.isEnabled('#save'));
      assert.equal(await page.getAttribute('#art svg','aria-label'),text);
    }
    await page.uncheck('#marks');
    assert.ok(await page.isDisabled('#save'));
    assert.equal(await page.textContent('#glyphCount'),'39');
    await page.uncheck('#digits');
    assert.equal(await page.textContent('#glyphCount'),'29');
    await page.fill('#text','bla\u030abær');
    assert.equal(await page.getAttribute('#art svg','aria-label'),'BLÅBÆR');
    await page.uncheck('#danish');
    assert.ok(await page.isDisabled('#save'));
    assert.equal(await page.textContent('#glyphCount'),'26');
    assert.ok(await page.isHidden('#groups'));
    await page.click('#reset');
    assert.equal(await page.textContent('#glyphCount'),'46');
    await page.fill('#text','JAZZ CLUB');
    await page.selectOption('#style','1');
    await page.waitForFunction(()=>document.querySelector('#family').value==='Fontur Slab');
    assert.equal(await page.inputValue('#text'),'JAZZ CLUB');
    assert.ok(await page.isEnabled('#save'));
    await page.fill('#text','FONTUR');
    await page.click('button[data-view=outline]');
    assert.ok(await page.locator('#art circle').count()>30);
    await page.click('button[data-view=type]');
    const before=await page.getAttribute('button[aria-label="Append F"] path','d');
    await page.focus('#arm');
    await page.keyboard.press('Home');
    await page.waitForFunction(old=>document.querySelector('button[aria-label="Append F"] path').getAttribute('d')!==old,before);
    await page.click('#reset');
    assert.equal(await page.getAttribute('button[aria-label="Append F"] path','d'),before);
    await page.uncheck('#extend');
    assert.equal(await page.textContent('#glyphCount'),'7');
    await page.click('#recipes button:first-child');
    assert.ok(await page.isDisabled('#save'));
    assert.match(await page.textContent('#message'),/Missing characters/);
    for(const button of await page.locator('#recipes button').all())await button.click();
    assert.equal(await page.textContent('#glyphCount'),'11');
    await page.fill('#text','HELLO');
    validate(await fontFile(page));
    // A held-out SVG. The H can supply the stem when no K is present.
    await upload(page,'extra.svg','image/svg+xml',Buffer.from(htSample),2,'HT');
    assert.equal(await page.textContent('#glyphCount'),'3');
    await page.fill('#text','FHT');
    const svg=await download(page,'#save');
    const ttf=await fontFile(page);
    validate(ttf);
    const score=await overlap(page,ttf,svg,'FHT');
    assert.ok(score>.96);
    console.log(target,'HT',ttf.length+' bytes, SVG/TTF overlap '+(100*score).toFixed(2)+'%');
    // A second independent input, raster only, with counters and a detached ring.
    const png=await page.evaluate(()=>{
      const c=document.createElement('canvas');c.width=650;c.height=210;
      const ctx=c.getContext('2d');
      ctx.font='bold 144px sans-serif';
      ctx.textBaseline='alphabetic';
      [...'ÆØÅ'].forEach((ch,i)=>ctx.fillText(ch,15+200*i,180));
      return c.toDataURL().split(',')[1];
    });
    await upload(page,'dansk.png','image/png',Buffer.from(png,'base64'),3,'ÆØÅ');
    assert.equal(await page.textContent('#glyphCount'),'3');
    assert.ok(await page.isDisabled('#recipes button:first-child'));
    const danish=await fontFile(page);
    validate(danish);
    const danishScore=await overlap(page,danish,await download(page,'#save'),'æøå');
    console.log(target,'ÆØÅ',danish.length+' bytes, SVG/TTF overlap '+(100*danishScore).toFixed(2)+'%');
    assert.ok(danishScore>.96);
    if(target==='chromium')fs.writeFileSync('build/Danish.ttf',danish);
    await page.fill('#labels','Æ--');
    assert.equal(await page.textContent('#glyphCount'),'1');
    await page.fill('#labels','AAÅ');
    assert.equal(await page.textContent('#glyphCount'),'2');
    await page.fill('#labels','A*B');
    assert.ok(await page.isDisabled('#export'));
    await page.selectOption('#style','0');
    await page.waitForSelector('.constructed');
    for(const width of [320,390,768,900,1440]){
      await page.setViewportSize({width,height:800});
      await page.waitForTimeout(80);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout '+width);
    }
    await page.goto('about:blank');
    await testPresets(page,target);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{for(const t of targets.length?targets:['chromium','firefox','webkit'])await test(t)})()
  .catch(e=>{console.error(e);process.exitCode=1});
