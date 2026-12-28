// Fixed, local-only sources. Only KONTUR reaches the Blood module.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright-core');
const root=process.env.FONTUR_FONTS||'/usr/share/fonts/truetype';
const designs=JSON.parse(fs.readFileSync(process.argv[3]||'tests/designs/five.json'));
const dest=process.argv[2]||'build/measure';
const hash=data=>createHash('sha256').update(data).digest('hex');
fs.mkdirSync(dest,{recursive:true});

async function evaluate({name,data}){
  const upper='ABCDEFGHIJKLMNOPQRSTUVWXYZ',given='KONTUR';
  const hidden=[...upper].filter(c=>!given.includes(c));
  const reference=new FontFace('Target',Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
  await reference.load();
  document.fonts.add(reference);
  const canvas=(w,h)=>{
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
  };
  function samples(text){
    const target=new Map();
    for(const c of text){
      const ctx=canvas(560,440);
      ctx.font='360px Target';
      ctx.fillText(c,30,340);
      const rgba=ctx.getImageData(0,0,560,440).data;
      let top=440,bottom=0,left=560,right=0;
      for(let y=0;y<440;y++)for(let x=0;x<560;x++)if(rgba[(y*560+x)*4+3]>=128){
        top=Math.min(y,top);bottom=Math.max(y+1,bottom);
        left=Math.min(x,left);right=Math.max(x+1,right);
      }
      if(top>=bottom||right>=560||!left)throw Error('Clipped '+c);
      target.set(c,{image:ctx.canvas,x:left,y:top,w:right-left,h:bottom-top});
    }
    return target;
  }
  const sources=samples(given);
  let width=0;
  for(const g of sources.values())width+=g.w+24;
  const row=canvas(width,440);
  let x=0;
  for(const g of sources.values()){
    row.drawImage(g.image,g.x,g.y,g.w,g.h,x+12,30,g.w,g.h);
    x+=g.w+24;
  }
  const rgba=row.getImageData(0,0,width,440).data;
  const ink=Uint8Array.from({length:width*440},(_,i)=>rgba[i*4+3]);
  const elapsed=[];
  let built,ttf;
  for(let i=0;i<4;i++){
    const start=performance.now();
    const boxes=segment(ink,width,128);
    if(boxes.length!==24)throw Error('Invalid input row '+name);
    built=buildGlyphs(ink,width,boxes,given,[128,28,90,82,51,63]);
    ttf=trueType(built.packet,'Fontur Test');
    if(i>0)elapsed.push(performance.now()-start);
  }
  const ms=elapsed.sort((a,b)=>a-b)[1];
  const emitted=new FontFace('Built',ttf);
  await emitted.load();
  document.fonts.add(emitted);
  const {glyphs}=built;
  // References for hidden letters are only drawn after export.
  const targets=new Map([...sources,...samples(hidden.join(''))]);
  const W=270,H=154,cap=112,scale=cap/720,base=20+cap;
  const alpha=ctx=>ctx.getImageData(0,0,W,H).data;
  function compare(a,b){
    let u=0,i=0;
    for(let k=3;k<a.length;k+=4){
      u+=Math.max(a[k],b[k]);i+=Math.min(a[k],b[k]);
    }
    return u?100*i/u:0;
  }
  const specimen=canvas(26*62+14,160);
  specimen.fillStyle='#faf9f5';specimen.fillRect(0,0,specimen.canvas.width,160);
  specimen.font='bold 14px sans-serif';specimen.fillStyle='#25302c';
  specimen.fillText(name+'    /    Reference above, Fontur below',14,17);
  const score={},matches=[],paths=new Set(),inkKeys=[],out=[];
  let points=0,advance=0;
  for(const [i,c] of [...upper].entries()){
    const g=targets.get(c),shape=glyphs.get(c);
    const ref=canvas(W,H),drawn=canvas(W,H),render=canvas(W,H);
    const dw=g.w*cap/g.h,ox=7+i*62;
    ref.imageSmoothingQuality='high';
    ref.drawImage(g.image,g.x,g.y,g.w,g.h,(W-dw)/2,20,dw,cap);
    if(shape){
      const left=(W-shape.advance*scale)/2;
      if(shape.made===given.includes(c))throw Error('Origin '+c);
      drawn.fillStyle=shape.made?'#b5391c':'#17232b';
      drawn.translate(left,20);drawn.scale(scale,scale);
      drawn.fill(new Path2D(shape.d));
      render.font=(1000*scale)+'px Built';
      render.fillText(c,left,base);
      matches.push(compare(alpha(drawn),alpha(render)));
      paths.add(shape.d);
      if(!shape.made)inkKeys.push(shape.d);
      points+=shape.count;
      out.push({g:shape,x:advance});advance+=shape.advance;
    }
    score[c]=+compare(alpha(ref),alpha(drawn)).toFixed(2);
    const range=Math.max(164,dw+8,(shape?.advance||0)*scale+8);
    const size=60/range;
    for(const [j,gfx] of [ref,drawn].entries()){
      specimen.drawImage(gfx.canvas,ox+30-W*size/2,50+66*j-H*size/2,W*size,H*size);
    }
    if(!shape){specimen.fillStyle='#a1a39f'; specimen.fillText('–',ox+26,121)}
  }
  const avg=chs=>+([...chs].reduce((s,c)=>s+score[c],0)/chs.length).toFixed(2);
  const svg=wordmark({items:out,str:[...upper].filter(c=>glyphs.has(c)).join(''),width:advance});
  document.fonts.delete(reference);document.fonts.delete(emitted);
  return {name,count:glyphs.size,distinct:paths.size,hidden:avg(hidden),traced:avg(given),first:avg('FELIH'),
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
    const specimens=[];
    for(const [name,file,digest] of designs){
      const font=fs.readFileSync(path.join(root,file));
      assert.equal(hash(font),digest,'Unexpected source for '+name);
      const {ttf,png,svg,inkKeys,...stats}=await page.evaluate(evaluate,{name,data:font.toString('base64')});
      stats.originals=hash(inkKeys.join('|')).slice(0,16);
      results.push(stats);
      specimens.push(png);
      fs.writeFileSync(path.join(dest,name+'.ttf'),Buffer.from(ttf));
      fs.writeFileSync(path.join(dest,name+'.svg'),svg);
      console.log(name,stats.count,stats.hidden,stats.traced,stats.first,stats.match,stats.points,stats.bytes,stats.svgBytes,stats.ms);
    }
    const sheet=await page.evaluate(async list=>{
      const c=document.createElement('canvas');
      c.width=1626;c.height=list.length*160;
      for(const [i,img] of list.entries()){
        const pic=new Image();pic.src=img;await pic.decode();c.getContext('2d').drawImage(pic,0,160*i);
      }
      return c.toDataURL().split(',')[1];
    },specimens);
    fs.writeFileSync(path.join(dest,'compare.png'),Buffer.from(sheet,'base64'));
    fs.writeFileSync(path.join(dest,'measure.json'),JSON.stringify(results,null,2)+'\n');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
