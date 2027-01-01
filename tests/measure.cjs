// Fixed local sources. The default and vector seed trials expose only KONTUR.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright-core');
const root=process.env.FONTUR_FONTS||'/usr/share/fonts/truetype';
const extended=process.argv.includes('--extended');
const manifest=process.argv.slice(3).find(arg=>arg!=='--extended');
const designs=JSON.parse(fs.readFileSync(manifest||'tests/designs/five.json'));
const dest=process.argv[2]||'build/measure';
const hash=data=>createHash('sha256').update(data).digest('hex');
fs.mkdirSync(dest,{recursive:true});

async function evaluate({name,data,extended,sheetURL}){
  const vector=sheetURL?readSheet(sheetURL).sheet:null;
  const upper='ABCDEFGHIJKLMNOPQRSTUVWXYZ',given=vector?.labels||'KONTUR';
  const groups={danish:'ÆØÅ',digits:'0123456789',marks:'.,:-!?@'};
  const extras=extended?Object.values(groups).join(''):'';
  const all=upper+extras;
  const hidden=[...upper].filter(c=>!given.includes(c));
  const reference=new FontFace('Target',Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
  await reference.load();
  document.fonts.add(reference);
  const canvas=(w,h)=>{
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
  };
  function samples(text,additional=false){
    const normalWidth=620,height=560,origin=30,font='360px Target';
    const measure=canvas(1,1);
    measure.font=font;
    const target=new Map();
    for(const c of text){
      // Keep the existing raster placement unless the glyph approaches the left edge.
      const margin=measure.measureText(c).actualBoundingBoxLeft>=origin-1?120:0;
      const width=normalWidth+2*margin;
      const ctx=canvas(width,height);
      ctx.font=font;
      ctx.fillText(c,origin+margin,additional?410:340);
      const rgba=ctx.getImageData(0,0,width,height).data;
      let top=height,bottom=0,left=width,right=0;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rgba[(y*width+x)*4+3]>=128){
        top=Math.min(y,top);bottom=Math.max(y+1,bottom);
        left=Math.min(x,left);right=Math.max(x+1,right);
      }
      if(top>=bottom||!top||right>=width||!left||bottom>=height)throw Error('Clipped '+c);
      target.set(c,{image:ctx.canvas,x:left,y:top,w:right-left,h:bottom-top});
    }
    return target;
  }
  const sources=samples('KONTUR');
  let width=0,ink;
  if(!vector){
    for(const g of sources.values())width+=g.w+24;
    const row=canvas(width,440);
    let x=0;
    for(const g of sources.values()){
      row.drawImage(g.image,g.x,g.y,g.w,g.h,x+12,30,g.w,g.h);
      x+=g.w+24;
    }
    const rgba=row.getImageData(0,0,width,440).data;
    ink=Uint8Array.from({length:width*440},(_,i)=>rgba[i*4+3]);
  }
  const elapsed=[];
  let built,ttf;
  for(let i=0;i<4;i++){
    const start=performance.now();
    if(vector){
      built=sheetCall(vector,given,[128,28,90,82,51,extended?511:63]);
    }else{
      const boxes=segment(ink,width,128);
      if(boxes.length!==24)throw Error('Invalid input row '+name);
      built=buildGlyphs(ink,width,boxes,given,[128,28,90,82,51,extended?511:63]);
    }
    ttf=trueType(built.packet,'Fontur Test');
    if(i>0)elapsed.push(performance.now()-start);
  }
  const ms=elapsed.sort((a,b)=>a-b)[1];
  const emitted=new FontFace('Built',ttf);
  await emitted.load();
  document.fonts.add(emitted);
  const {glyphs}=built;
  // References for hidden letters are only drawn after export.
  const targets=new Map([...sources,...samples([...upper].filter(c=>!sources.has(c)).join('')),...samples(extras,true)]);
  const cap=112,scale=cap/720;
  const alpha=ctx=>ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
  function compare(a,b){
    let u=0,i=0;
    for(let k=3;k<a.length;k+=4){
      u+=Math.max(a[k],b[k]);i+=Math.min(a[k],b[k]);
    }
    return u?100*i/u:0;
  }
  const specimen=canvas(26*62+14,160);
  const proof=canvas(20*78+14,182);
  proof.fillStyle='#faf9f5';proof.fillRect(0,0,proof.canvas.width,182);
  proof.font='bold 14px sans-serif';proof.fillStyle='#25302c';
  proof.fillText(name+'    /    Reference above, Fontur below',14,17);
  specimen.fillStyle='#faf9f5';specimen.fillRect(0,0,specimen.canvas.width,160);
  specimen.font='bold 14px sans-serif';specimen.fillStyle='#25302c';
  specimen.fillText(name+'    /    Reference above, Fontur below',14,17);
  const score={},matches=[],paths=new Set(),inkKeys=[],out=[];
  let points=0,advance=0;
  const matchByChar={},proofByChar={},core=[];
  for(const [i,c] of [...all].entries()){
    const extra=i>=26;
    const W=extra?320:270,H=extra?200:154,base=(extra?48:20)+cap;
    const g=targets.get(c),shape=glyphs.get(c);
    const ref=canvas(W,H),drawn=canvas(W,H),render=canvas(W,H);
    // The new signs share the T scale and baseline. Keep Å's ring and
    // punctuation at their real vertical position. Preserve the 0.2 A–Z metric.
    const ratio=cap/(extra?sources.get('T').h:g.h);
    const dw=g.w*ratio,ox=extra?7+(i-26)*78:7+i*62;
    ref.imageSmoothingQuality='high';
    ref.drawImage(g.image,g.x,g.y,g.w,g.h,(W-dw)/2,extra?base+(g.y-410)*ratio:20,dw,g.h*ratio);
    if(shape){
      const left=(W-shape.advance*scale)/2;
      if(shape.made===given.includes(c))throw Error('Origin '+c);
      drawn.fillStyle=shape.made?'#b5391c':'#17232b';
      drawn.translate(left,base-cap);drawn.scale(scale,scale);
      drawn.fill(new Path2D(shape.d));
      render.font=(1000*scale)+'px Built';
      render.fillText(c,left,base);
      const value=compare(alpha(drawn),alpha(render));
      matches.push(value);matchByChar[c]=+value.toFixed(2);
      // A one-pixel snap is a large fraction of a punctuation stroke.
      // Independently check the same two outlines at four times the scale.
      if(extended){
        const zoom=4,zoomPath=canvas(W*zoom,H*zoom),zoomText=canvas(W*zoom,H*zoom);
        zoomPath.translate(left*zoom,(base-cap)*zoom);zoomPath.scale(scale*zoom,scale*zoom);
        zoomPath.fill(new Path2D(shape.d));
        zoomText.font=(1000*scale*zoom)+'px Built';
        zoomText.fillText(c,left*zoom,base*zoom);
        proofByChar[c]=+compare(alpha(zoomPath),alpha(zoomText)).toFixed(2);
      }
      if(!extra)core.push([c,shape.advance,shape.d]);
      paths.add(shape.d);
      if(!shape.made)inkKeys.push(shape.d);
      points+=shape.count;
      out.push({g:shape,x:advance});advance+=shape.advance;
    }
    score[c]=+compare(alpha(ref),alpha(drawn)).toFixed(2);
    const range=Math.max(164,dw+8,(shape?.advance||0)*scale+8);
    const size=extra?Math.min(.355,75/range):60/range;
    for(const [j,gfx] of [ref,drawn].entries()){
      if(extra)proof.drawImage(gfx.canvas,ox+38-W*size/2,53+76*j-H*size/2,W*size,H*size);
      else specimen.drawImage(gfx.canvas,ox+30-W*size/2,50+66*j-H*size/2,W*size,H*size);
    }
    if(!shape){const p=extra?proof:specimen;p.fillStyle='#a1a39f';p.fillText('–',ox+(extra?34:26),extra?138:121)}
  }
  const avg=chs=>+([...chs].reduce((s,c)=>s+score[c],0)/chs.length).toFixed(2);
  const svg=wordmark({items:out,str:[...all].filter(c=>glyphs.has(c)).join(''),width:advance});
  document.fonts.delete(reference);document.fonts.delete(emitted);
  const more=extended?{...Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,avg(v)])),extra:avg(extras),matchByChar,proofByChar,
    proofMatch:+(Object.values(proofByChar).reduce((a,b)=>a+b)/matches.length).toFixed(2),core,proof:proof.canvas.toDataURL()}:{};
  return {name,...more,count:glyphs.size,distinct:paths.size,hidden:hidden.length?avg(hidden):null,traced:avg(given),first:avg('FELIH'),
    match:+(matches.reduce((a,b)=>a+b)/matches.length).toFixed(2),points,bytes:ttf.length,
    svgBytes:new TextEncoder().encode(svg).length,ms:+ms.toFixed(2),score,inkKeys,
    ttf:[...ttf],png:specimen.canvas.toDataURL(),svg};
}
(async()=>{
  const results=[];
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.goto(pathToFileURL(path.resolve('Fontur.html')).href);
    await page.waitForSelector('#glyphs button');
    const specimens=[],proofs=[];
    for(const [name,file,digest] of designs){
      const font=fs.readFileSync(path.join(root,file));
      assert.equal(hash(font),digest,'Unexpected source for '+name);
      const sheetURL=process.env.SHEET_DIR?'data:image/svg+xml;base64,'+
        fs.readFileSync(path.join(process.env.SHEET_DIR,name+(process.env.SHEET_SUFFIX||'')+'.svg'),'base64'):null;
      let result;
      try{result=await page.evaluate(evaluate,{name,extended,sheetURL,data:font.toString('base64')})}
      catch(error){
        if(!sheetURL)throw error;
        console.error(name,error.message.split('\n')[0]);
        process.exitCode=1;
        continue;
      }
      const {ttf,png,svg,inkKeys,core,proof,...stats}=result;
      stats.originals=hash(inkKeys.join('|')).slice(0,16);
      if(extended){stats.alphabet=hash(JSON.stringify(core)).slice(0,16);proofs.push(proof)}
      results.push(stats);
      specimens.push(png);
      fs.writeFileSync(path.join(dest,name+'.ttf'),Buffer.from(ttf));
      fs.writeFileSync(path.join(dest,name+'.svg'),svg);
      console.log(name,stats.count,stats.hidden,stats.traced,stats.first,stats.match,stats.points,stats.bytes,stats.svgBytes,stats.ms);
    }
    async function sheet(list,file){
    const image=await page.evaluate(async list=>{
      const c=document.createElement('canvas');
      const sample=new Image();sample.src=list[0];await sample.decode();
      c.width=sample.width;c.height=sample.height*list.length;
      for(const [i,img] of list.entries()){
        const pic=new Image();pic.src=img;await pic.decode();c.getContext('2d').drawImage(pic,0,sample.height*i);
      }
      return c.toDataURL().split(',')[1];
    },list);
    fs.writeFileSync(path.join(dest,file),Buffer.from(image,'base64'));
    }
    if(!results.length)return;
    await sheet(specimens,'compare.png');
    if(extended)await sheet(proofs,'extras.png');
    fs.writeFileSync(path.join(dest,'measure.json'),JSON.stringify(results,null,2)+'\n');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
