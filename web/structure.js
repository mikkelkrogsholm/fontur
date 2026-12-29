// Only the diagnostic view samples pixels. Export always uses the original points.
function inspectStructure(g){
  const n=160, canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  const box=g.points.reduce(([l,t,r,b],{x,y})=>
    [Math.min(l,x),Math.min(t,y),Math.max(r,x),Math.max(b,y)],[Infinity,Infinity,-Infinity,-Infinity]);
  const [l,t,r,b]=box, scale=(n-12)/Math.max(1,r-l,b-t);
  ctx.translate(n/2,n/2);
  ctx.scale(scale,scale);
  ctx.translate(-(l+r)/2,-(t+b)/2);
  ctx.fillStyle='#d3e2e0';
  ctx.fill(new Path2D(g.d));
  const data=ctx.getImageData(0,0,n,n).data;
  const {e,buffer}=runtime(), out=buffer(new Uint32Array(5));
  const ink=buffer(Uint8Array.from({length:n*n},(_,i)=>Number(data[i*4+3]>=128)));
  if(!e.ft_structure(...ink,n,...out))return null;
  const stats=Array.from(new Uint32Array(e.memory.buffer,out[0],5));
  const mask=new Uint8Array(e.memory.buffer,ink[0],n*n);
  ctx.resetTransform();
  ctx.fillStyle='#658783';ctx.fillRect(n/2,0,0.6,n);
  for(let i=0;i<mask.length;i++)if(mask[i]){
    const size=mask[i]===1?1.5:4;
    ctx.fillStyle=['','#132d40','#107864','#bd3916','#643bb0'][mask[i]];
    ctx.fillRect(i%n-(size-1)/2,Math.floor(i/n)-(size-1)/2,size,size);
  }
  const [mirror,width,tips,joins,dots]=stats;
  return {canvas,stats,label:mirror+'% mirror overlap · median stroke ≈ '+Math.round(width/scale)+
    ' units · '+tips+' tips · '+joins+' junctions · '+dots+' isolated points'};
}
function showStructure(){
  const panel=$('structure');
  if(!panel.open||!face)return;
  const g=reviewDraft?.glyph??face.glyphs.get(reviewSelection());
  const info=g?.points.length&&inspectStructure(g);
  $('structureView').replaceChildren(...(info?[info.canvas]:[]));
  $('structureLabel').textContent=info?(reviewDraft?'Draft':'Current')+' · '+g.char+' · '+info.label:'No measurable ink.';
}
document.getElementById('structure').ontoggle=showStructure;
