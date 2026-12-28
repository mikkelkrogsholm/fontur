// Fixed local designs. Only their rasterized KONTUR are passed to the engine.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const root=process.env.FONTUR_FONTS||'/usr/share/fonts/truetype';
const dest=process.argv[2]||'build/proposals';
const designs=JSON.parse(fs.readFileSync('tests/designs/five.json'));

async function exercise({name,data}) {
  const given='KONTUR';
  function check(condition,message) {
    if(!condition) throw Error(name+' '+message);
  }
  function same(a,b) { return a.length===b.length && a.every((v,i)=>v===b[i]); }
  function canvas(w,h) {
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
  }
  const source=new FontFace('Source',Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
  await source.load();
  document.fonts.add(source);
  const crops=Array.from(given,c=>{
    const raster=canvas(620,560);
    raster.font='360px Source';
    raster.fillText(c,30,340);
    const rgba=raster.getImageData(0,0,620,560).data;
    let left=620,top=560,right=0,bottom=0;
    for(let y=0;y<560;y++)for(let x=0;x<620;x++)if(rgba[(y*620+x)*4+3]>=128){
      left=Math.min(x,left);right=Math.max(x+1,right);
      top=Math.min(y,top);bottom=Math.max(y+1,bottom);
    }
    check(right>left && bottom>top,'valid source crop '+c);
    return {image:raster.canvas,left,top,w:right-left,h:bottom-top};
  });
  document.fonts.delete(source);
  const row=canvas(crops.reduce((sum,c)=>sum+c.w+24,0),440);
  let x=0;
  for(const g of crops){
    row.drawImage(g.image,g.left,g.top,g.w,g.h,x+12,30,g.w,g.h);
    x+=g.w+24;
  }
  const rgba=row.getImageData(0,0,x,440).data;
  const ink=Uint8Array.from({length:x*440},(_,i)=>rgba[i*4+3]);
  const {packet,glyphs}=buildGlyphs(ink,x,segment(ink,x,128),given,[128,28,90,82,51,511]);
  const records=new Map();
  for(let i=0;i<packet.length;){
    const end=i+4+3*packet[i+2];
    records.set(String.fromCodePoint(packet[i]),packet.slice(i,end));
    i=end;
  }
  const expectRejected=(r,options)=>{
    let rejected=false;
    try{proposeGlyph(r,options)}catch{rejected=true}
    check(rejected,'reject '+JSON.stringify(options));
  };
  for(const c of given) for(const kind of ['Narrow','Wide','Pen']) expectRejected(records.get(c),{kind});
  expectRejected(records.get('C'),{kind:'Pen'});
  expectRejected(records.get('A'),{kind:'Pen',pressure:100.5});
  expectRejected(records.get('A'),{kind:'Pen',symmetric:1});
  expectRejected(records.get('A').slice(0,-1),{kind:'Wide'});

  function shape(record) {
    const points=[];
    for(let i=4;i<record.length;i+=3) points.push([record[i],record[i+1],record[i+2]]);
    return points;
  }
  function bounds(points) {
    const xs=points.map(p=>p[0]);
    return [Math.min(...xs),Math.max(...xs)];
  }
  function contours(points) {
    const rings=[];
    let ring=[],first,anchor,control;
    const midpoint=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
    function line(p) {
      if(!ring.length || !same(ring.at(-1),p)) ring.push(p);
      anchor=p;
    }
    function curve(end) {
      const start=anchor;
      for(let j=1;j<=16;j++){
        const t=j/16,u=1-t;
        line(start.map((v,k)=>u*u*v+2*u*t*control[k]+t*t*end[k]));
      }
      control=null;
    }
    for(const [x,y,flags] of points){
      const p=[x,y];
      if(!ring.length){first=p;line(p)}
      else if(flags&1){if(control) curve(p);else line(p)}
      else {
        if(control) curve(midpoint(control,p));
        control=p;
      }
      if(flags&2){
        if(control) curve(first);
        if(same(ring[0],ring.at(-1))) ring.pop();
        rings.push(ring);
        ring=[];
      }
    }
    check(!ring.length,'closed contours');
    return rings;
  }
  const edges=ring=>ring.map((p,i)=>[p,ring[(i+1)%ring.length]]);
  const area=ring=>edges(ring).reduce((sum,[[x,y],[a,b]])=>sum+x*b-a*y,0)/2;
  const contains=(ring,[x,y])=>edges(ring).reduce((inside,[[ax,ay],[bx,by]])=>
    (ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay) ? !inside : inside,false);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function intersects([a,b],[c,d]) {
    const product=(p,q,r,s)=>cross(p,q,r)*cross(p,q,s);
    return [0,1].every(k=>Math.max(Math.min(a[k],b[k]),Math.min(c[k],d[k]))<=
                         Math.min(Math.max(a[k],b[k]),Math.max(c[k],d[k]))) &&
           product(a,b,c,d)<=0 && product(c,d,a,b)<=0;
  }
  function checkContours(rings,tag) {
    const paths=rings.map(edges);
    for(const [i,ring] of rings.entries()) {
      const depth=rings.filter((other,j)=>i!==j && contains(other,ring[0])).length;
      check(area(ring)*(depth%2?1:-1)>0,'winding '+tag);
      for(const [j,line] of paths[i].entries()) {
        for(let k=j+2;k<paths[i].length;k++){
          if(j===0 && k===paths[i].length-1) continue;
          check(!intersects(line,paths[i][k]),'self-intersection '+tag);
        }
        for(const other of paths.slice(0,i)){
          check(other.every(edge=>!intersects(line,edge)),'touching contours '+tag);
        }
      }
    }
  }

  function propose(c,options) {
    const record=records.get(c);
    const before=record.slice();
    const result=proposeGlyph(record,options);
    const tag=c+' '+JSON.stringify(options);
    check(same(record,before),'unchanged source '+tag);
    check(same(result,proposeGlyph(record,options)),'repeatable '+tag);
    check(result.length===4+3*result[2] && result[0]===record[0] && result[3]===1,'record '+tag);
    check(!same(record,result),'different '+tag);
    const points=shape(result),original=shape(record);
    const [left,right]=bounds(points),[oldLeft,oldRight]=bounds(original);
    check(left>=0 && right<=result[1] && result[1]<=5000 &&
          points.every(([,y,f])=>y>=-180 && y<=1200 && f>=0 && f<=3),'bounds '+tag);
    const rings=contours(points);
    checkContours(rings,tag);
    if(options.kind==='Pen'){
      check(result[1]===record[1],'Pen advance '+tag);
      const axis=2*(oldLeft+Math.floor((Math.min(oldRight,record[1])-oldLeft)/2));
      const mirror=points.every(([x,y,f])=>points.some(([a,b,g])=>a===axis-x && b===y && (f&1)===(g&1)));
      check(mirror===options.symmetric,'symmetry '+tag);
      check(rings.length===(c==='A'?options.crossing?3:2:c==='V' && options.crossing?2:1),'contour count '+tag);
    }else{
      check(original.length===points.length &&
            original.every(([,y,f],i)=>y===points[i][1] && f===points[i][2]),'quadratics '+tag);
      check(options.kind==='Wide'?right-left>oldRight-oldLeft:right-left<oldRight-oldLeft,'width '+tag);
      check(result[1]===record[1] || options.kind==='Wide','advance '+tag);
    }
    return {result,ink:-rings.reduce((sum,ring)=>sum+area(ring),0)};
  }

  const pen=(pressure,symmetric,crossing)=>({kind:'Pen',pressure,symmetric,crossing});
  const variants=[
    ['Original',null],['Narrow',{kind:'Narrow'}],['Wide',{kind:'Wide'}],
    ['Pen · light',pen(15,true,false)],['Pen · crossing',pen(50,true,true)],
    ['Pen · heavy',pen(85,false,true)]
  ];
  let stress=0;
  for(const c of 'AHV') for(const symmetric of [false,true]) for(const crossing of [false,true]){
    let previous=0;
    for(const pressure of [0,25,50,75,100]){
      const {ink}=propose(c,pen(pressure,symmetric,crossing));
      check(ink>previous,'increasing pen pressure '+c);
      previous=ink;
      stress++;
    }
  }

  const specimen=canvas(1728,180);
  specimen.fillStyle='#faf9f5';
  specimen.fillRect(0,0,1728,180);
  specimen.fillStyle='#17232b';
  specimen.font='bold 14px sans-serif';
  specimen.fillText(name,12,23);
  const exports=[];
  for(const [column,[label,options]] of variants.entries()){
    const revised=options?options.kind==='Pen'?'AHV':[...records.keys()].filter(c=>!given.includes(c)).join(''):'';
    const proposals=new Map([...revised].map(c=>[c,propose(c,options).result]));
    const all=[...records].map(([c,record])=>proposals.get(c)||record);
    const chosen=Int32Array.from(all.flatMap(a=>Array.from(a)));
    const font=trueType(chosen,'Proposal Test');
    check(same(font,trueType(chosen,'Proposal Test')),'repeatable TrueType '+label);
    const face=new FontFace('Proposal',font);
    await face.load();
    document.fonts.add(face);
    const map=unpack(chosen);
    check(map.size===46,'glyph count '+label);
    for(const c of given){
      check(map.get(c).d===glyphs.get(c).d && map.get(c).advance===glyphs.get(c).advance,'preserved '+c);
    }
    const items=[];
    let width=0;
    for(const g of map.values()){items.push({g,x:width});width+=g.advance}
    const svg=wordmark({items,width,str:[...map.keys()].join('')});
    check(new DOMParser().parseFromString(svg,'image/svg+xml').querySelectorAll('path').length===46,'SVG '+label);
    const chars='AHV';
    const left=10+column*288;
    specimen.fillStyle='#17232b';
    specimen.fillText(label,left,49);
    specimen.fillStyle=options?'#a83825':'#17232b';
    const word=[...chars].map(c=>map.get(c));
    const scale=Math.min(.095,270/word.reduce((sum,glyph)=>sum+glyph.advance,0));
    let offset=left;
    for(const glyph of word){
      specimen.save();
      specimen.translate(offset,145-720*scale);
      specimen.scale(scale,scale);
      specimen.fill(new Path2D(glyph.d));
      specimen.restore();
      offset+=glyph.advance*scale;
    }
    let minimum=100;
    for(const c of revised||chars){
      const glyph=map.get(c);
      const cap=448,scale=cap/720,w=Math.max(210,Math.ceil(glyph.advance*scale)+32),h=710;
      const path=canvas(w,h),text=canvas(w,h);
      path.translate(16,118);path.scale(scale,scale);
      path.fill(new Path2D(glyph.d));
      text.font=(1000*scale)+'px Proposal';
      text.fillText(c,16,118+cap);
      const a=path.getImageData(0,0,w,h).data,b=text.getImageData(0,0,w,h).data;
      let intersection=0,union=0;
      for(let i=3;i<a.length;i+=4){intersection+=Math.min(a[i],b[i]);union+=Math.max(a[i],b[i])}
      const agreement=100*intersection/union;
      check(agreement>=98,'SVG and TrueType at 448px '+label+' '+c+' '+agreement.toFixed(2));
      minimum=Math.min(minimum,agreement);
    }
    document.fonts.delete(face);
    exports.push({label,proposals:revised.length,proposalPoints:[...proposals.values()].reduce((s,r)=>s+r[2],0),
      packetBytes:chosen.byteLength,points:[...map.values()].reduce((s,g)=>s+g.count,0),
      svgBytes:new TextEncoder().encode(svg).length,ttfBytes:font.length,minimum:+minimum.toFixed(2),
      changedAdvances:[...proposals].filter(([c,r])=>records.get(c)[1]!==r[1]).map(([c])=>c).join('')});
  }
  return {name,exports,stress,png:specimen.canvas.toDataURL()};
}

(async()=>{
  fs.mkdirSync(dest,{recursive:true});
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.goto(pathToFileURL(path.resolve('Fontur.html')).href);
    await page.waitForSelector('#glyphs button');
    const results=[],specimens=[];
    for(const [name,file,digest] of designs){
      const font=fs.readFileSync(path.join(root,file));
      assert.equal(createHash('sha256').update(font).digest('hex'),digest,name);
      const {png,...stats}=await page.evaluate(exercise,{name,data:font.toString('base64')});
      results.push(stats);
      specimens.push(png);
      console.log(name,stats.stress+' pen checks',stats.exports.map(o=>o.label+' '+o.proposals+'/'+o.proposalPoints+'/'+o.ttfBytes+' ('+o.minimum+'%)').join(' | '));
    }
    const sheet=await page.evaluate(async rows=>{
      const c=document.createElement('canvas');
      const images=await Promise.all(rows.map(async src=>{
        const i=new Image();i.src=src;await i.decode();return i;
      }));
      c.width=images[0].width;c.height=images[0].height*images.length;
      const ctx=c.getContext('2d');
      for(const [i,image] of images.entries())ctx.drawImage(image,0,image.height*i);
      return c.toDataURL().split(',')[1];
    },specimens);
    fs.writeFileSync(path.join(dest,'proposals.png'),Buffer.from(sheet,'base64'));
    fs.writeFileSync(path.join(dest,'proposals.json'),JSON.stringify(results,null,2)+'\n');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
