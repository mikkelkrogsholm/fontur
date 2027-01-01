// From the directory containing the bundled Fontur.html, run
// node tests/dense-pen.cjs /path/to/struktur/site/curve.wasm [chromium firefox webkit]
// With Struktur 0.12, append --variable to audit exported variable fonts
// using Python 3, FontTools, FreeType (freetype-py) and Shapely.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const pw=require('playwright-core');
const {offline}=require('./project.cjs');

function drawings(file){
  assert.ok(file,'Pass the local path of Struktur 0.11 or later site/curve.wasm');
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(file))).exports;
  e.__wasm_call_ctors?.();
  const capacity=65536,ptr=e.blood_alloc(capacity,16);
  assert.ok(ptr);
  const paths=(outline,first,length,viewBox)=>Array.from({length},(_,i)=>{
    const width=i+first,n=outline(width,ptr,capacity);
    assert.ok(n>0&&n<=capacity,'Missing Struktur path at width '+width);
    return {width,viewBox,d:Buffer.from(e.memory.buffer,ptr,n).toString('utf8')};
  });
  const a=paths(e.pen_path,6,39,'0 0 300 264');
  const flourish=e.pressure_path?paths(e.pressure_path,8,49,'0 0 600 308'):[];
  return {a,flourish};
}

// Independent checks for the two linear contours in each demo, in SVG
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
    left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0])),
    top:Math.min(...points.map(p=>p[1])),
    bottom:Math.max(...points.map(p=>p[1]))
  });
  const ref=box(unpack(base).get('A').points.map(p=>[p.x,p.y]));
  const canvas=document.createElement('canvas');
  // The flourish is wider than 1,600 units after fitting to cap height.
  canvas.width=drawings[0].viewBox==='0 0 600 308'?2048:1024;
  canvas.height=1024;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  function coverage(d,s=1,x=0,y=0){
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(s,0,0,s,x,y+32);
    ctx.fill(new Path2D(d),'nonzero');
    return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  }
  return drawings.map(({width,d,viewBox})=>{
    try{
      const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewBox+'"><path fill="#35216f" d="'+d+'"/></svg>';
      const source=shape(d);
      const glyph=unpack(fitOutline(svg,base)).get('A');
      const fitted=shape(glyph.d);
      const src=box(source[0].points);
      const scale=(ref.bottom-ref.top)/(src.bottom-src.top);
      const tx=ref.left-src.left*scale,ty=ref.top-src.top*scale;
      const target=box(fitted[0].points);
      check(target.left>1&&target.right<canvas.width-1&&target.top+32>1&&target.bottom+32<canvas.height-1,'Clipped coverage');
      const boundsError=Math.max(Math.abs(target.left-ref.left),Math.abs(target.right-(src.right*scale+tx)),
        Math.abs(target.top-ref.top),Math.abs(target.bottom-ref.bottom));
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
      return {width,boundsError,drift,areaError,coverageError:diff/ink};
    }catch(err){return {width,error:err.message}}
  });
}

function checkRows(name,rows){
  // Allow a fifth of a unit for simplification plus half a grid cell
  // on each axis. Compare both area and antialiased pixel differences.
  const failures=rows.filter(r=>r.error||!(r.boundsError<=0.7&&r.drift<=0.2+Math.SQRT1_2&&r.areaError<0.01&&r.coverageError<0.03));
  assert.deepEqual(failures,[],name+' '+JSON.stringify(failures));
  const max=k=>Math.max(...rows.map(r=>r[k])).toFixed(5);
  console.log(name,rows.length,'widths, 2 contours each. Worst grid drift',max('drift'),
    'bounds error',max('boundsError'),'relative area error',max('areaError'),'relative coverage error',max('coverageError'));
}

async function run(name,{a,flourish},audit){
  const browser=await pw[name].launch();
  try{
    const {page,faults}=await offline(browser,1200);
    const rows=await page.evaluate(measure,a);
    assert.deepEqual(faults,[]);
    assert.equal(rows.length,39);
    checkRows(name+' A',rows);
    if(flourish.length){
      const samples=await page.evaluate(measure,flourish);
      assert.equal(samples.length,49);
      checkRows(name+' flourish',samples);
      if(audit)await checkVariable(page,flourish);
      assert.deepEqual(faults,[]);
    }
  }finally{await browser.close()}
}
(async()=>{
  const [file,...names]=process.argv.slice(2);
  const arts=drawings(file);
  const browsers=names.filter(s=>s!=='--variable');
  const audit=names.includes('--variable');
  if(audit)assert.ok(arts.flourish.length,'Variable audit requires pressure_path');
  for(const name of browsers.length?browsers:['chromium','firefox','webkit']){
    await run(name,arts,audit&&name===(browsers[0]||'chromium'));
  }
})().catch(err=>{console.error(err);process.exitCode=1});

// Inspect actual TrueType bytes independently of the workshop preview. The
// WebAssembly writer is deterministic, so audit one browser per invocation.
async function checkVariable(page,drawings){
  const fonts=await page.evaluate(arts=>arts.map(({width,d,viewBox})=>{
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewBox+'"><path fill="#35216f" d="'+d+'"/></svg>';
    const record=fitOutline(svg,face.records.get('A'));
    return {width,record:Array.from(record),data:btoa(String.fromCharCode(...variableFont(record,'Flourish')))};
  }),drawings);
  require('node:child_process').execFileSync('python3',[require('node:path').join(__dirname,'check-dense-pen.py')],
    {input:JSON.stringify(fonts),stdio:['pipe','inherit','inherit']});
}
