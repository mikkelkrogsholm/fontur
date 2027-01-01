// From the directory containing the bundled Fontur.html, run
// node tests/dense-pen.cjs /path/to/struktur-0.11/site/curve.wasm [chromium firefox webkit]
const assert=require('node:assert/strict');
const fs=require('node:fs');
const pw=require('playwright-core');
const {offline}=require('./project.cjs');

function drawings(file){
  assert.ok(file,'Pass the local path of Struktur 0.11 site/curve.wasm');
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(file))).exports;
  e.__wasm_call_ctors?.();
  const capacity=65536,ptr=e.blood_alloc(capacity,16);
  assert.ok(ptr);
  return Array.from({length:39},(_,i)=>{
    const width=i+6,n=e.pen_path(width,ptr,capacity);
    assert.ok(n>0&&n<=capacity,'Missing Struktur path at width '+width);
    return {width,d:Buffer.from(e.memory.buffer,ptr,n).toString('utf8')};
  });
}

// Independent checks for the two linear contours in the demo A, in SVG
// coordinates. Adjacent edges share a vertex. Other edges must stay apart.
function measure(drawings){
  function check(ok,msg){if(!ok)throw Error(msg)}
  function cross(a,b,p){return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])}
  function intersects([a,b],[c,d]){
    for(let i=0;i<2;i++){
      if(Math.max(a[i],b[i])<Math.min(c[i],d[i])||Math.max(c[i],d[i])<Math.min(a[i],b[i]))return false;
    }
    return cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
  }
  function contour(text){
    const points=text.split('L').map(s=>s.trim().split(/\s+/).map(Number));
    check(points.length>=3&&points.every(p=>p.length===2&&p.every(Number.isFinite)),'Invalid polygon');
    const edges=points.map((p,i)=>[points.at(i-1),p]);
    let area=0;
    for(const [i,[a,b]] of edges.entries()){
      check(a[0]!==b[0]||a[1]!==b[1],'Collapsed edge');
      area+=(a[0]*b[1]-a[1]*b[0])/2;
      for(let j=i+2;j<edges.length;j++){
        if(i||j!==edges.length-1)check(!intersects(edges[i],edges[j]),'Self-intersection');
      }
    }
    return {points,edges,area};
  }
  function shape(d){
    check(/^M[^MZ]+ZM[^MZ]+Z$/.test(d),'Expected two closed contours');
    const [outer,hole]=d.slice(1,-1).split('ZM').map(contour).sort((a,b)=>Math.abs(b.area)-Math.abs(a.area));
    check(outer.area*hole.area<0,'Winding');
    const [x,y]=hole.points[0];
    let inside=false;
    for(const edge of outer.edges){
      check(!hole.edges.some(other=>intersects(edge,other)),'Intersecting contours');
      const [[a,b],[c,d]]=edge;
      if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))inside=!inside;
    }
    check(inside,'Missing counter');
    return [outer,hole];
  }
  function distance(points,edges){
    let worst=0;
    for(const [x,y] of points){
      let nearest=Infinity;
      for(const [[a,b],[c,d]] of edges){
        const dx=c-a,dy=d-b;
        const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
        nearest=Math.min(nearest,(x-a-t*dx)**2+(y-b-t*dy)**2);
      }
      worst=Math.max(worst,nearest);
    }
    return Math.sqrt(worst);
  }
  const base=face.records.get('A');
  const box=points=>({
    left:Math.min(...points.map(p=>p[0])),top:Math.min(...points.map(p=>p[1])),
    bottom:Math.max(...points.map(p=>p[1]))
  });
  const ref=box(unpack(base).get('A').points.map(p=>[p.x,p.y]));
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  function coverage(d,s=1,x=0,y=0){
    ctx.resetTransform();
    ctx.clearRect(0,0,1024,1024);
    ctx.setTransform(s,0,0,s,x,y+32);
    ctx.fill(new Path2D(d),'nonzero');
    return ctx.getImageData(0,0,1024,1024).data;
  }
  return drawings.map(({width,d})=>{
    try{
      const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 264"><path fill="#35216f" d="'+d+'"/></svg>';
      const source=shape(d);
      const glyph=unpack(fitOutline(svg,base)).get('A');
      const fitted=shape(glyph.d);
      const src=box(source[0].points);
      const scale=(ref.bottom-ref.top)/(src.bottom-src.top);
      const tx=ref.left-src.left*scale,ty=ref.top-src.top*scale;
      const inkArea=pair=>pair[0].area+pair[1].area;
      let drift=0,areaError=Math.abs(inkArea(fitted)/(inkArea(source)*scale*scale)-1);
      for(const [i,{area,points}] of source.entries()){
        const result=fitted[i];
        check(area*result.area>0,'Reversed winding');
        const grid=points.map(([x,y])=>[x*scale+tx,y*scale+ty]);
        const edges=grid.map((p,i)=>[grid.at(i-1),p]);
        drift=Math.max(drift,distance(grid,result.edges),distance(result.points,edges));
        areaError=Math.max(areaError,Math.abs(result.area/(area*scale*scale)-1));
      }
      const a=coverage(d,scale,tx,ty),b=coverage(glyph.d);
      let diff=0,ink=0;
      for(let i=3;i<a.length;i+=4){diff+=Math.abs(a[i]-b[i]);ink+=a[i]}
      return {width,drift,areaError,coverageError:diff/ink};
    }catch(err){return {width,error:err.message}}
  });
}

async function run(name,arts){
  const browser=await pw[name].launch();
  try{
    const {page,faults}=await offline(browser,1200);
    const rows=await page.evaluate(measure,arts);
    assert.deepEqual(faults,[]);
    assert.equal(rows.length,39);
    // Allow a fifth of a unit for simplification plus half a grid cell
    // on each axis. Compare both area and antialiased pixel differences.
    const failures=rows.filter(r=>r.error||!(r.drift<=0.2+Math.SQRT1_2&&r.areaError<0.01&&r.coverageError<0.03));
    assert.deepEqual(failures,[],name+' '+JSON.stringify(failures));
    const max=k=>Math.max(...rows.map(r=>r[k])).toFixed(5);
    console.log(name,'39 widths, 2 contours each. Worst grid drift',max('drift'),
      'relative area error',max('areaError'),'relative coverage error',max('coverageError'));
  }finally{await browser.close()}
}
(async()=>{
  const [file,...names]=process.argv.slice(2);
  const arts=drawings(file);
  for(const name of names.length?names:['chromium','firefox','webkit'])await run(name,arts);
})().catch(err=>{console.error(err);process.exitCode=1});
