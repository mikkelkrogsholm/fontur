// The workshop keeps original and generated drawings separate. Edits always
// start from a pristine record so moving a slider never accumulates rounding.
function splitDrawings(packet){
  const map=new Map();
  for(let i=0;i<packet.length;i+=4+3*packet[i+2]){
    map.set(String.fromCodePoint(packet[i]),packet.subarray(i,i+4+3*packet[i+2]));
  }
  return map;
}
function joinDrawings(records){
  const length=records.reduce((n,r)=>n+r.length,0);
  if(length>1200000)throw Error('These outlines exceed the workshop limit.');
  const packet=new Int32Array(length);
  let i=0;
  for(const record of records){packet.set(record,i);i+=record.length}
  return packet;
}
function openTypeface(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const unsupported='Choose a static TrueType font with glyf outlines (up to 16 MiB).';
  if(bytes.length<12||bytes.length>16777216||view.getUint32(0)!==65536)throw Error(unsupported);
  const count=view.getUint16(4), tags=new Set();
  if(12+16*count>bytes.length)throw Error(unsupported);
  for(let i=12;i<12+16*count;i+=16){
    const tag=String.fromCharCode(...bytes.subarray(i,i+4));
    if(tags.has(tag)||view.getUint32(i+8)+view.getUint32(i+12)>bytes.length)throw Error(unsupported);
    tags.add(tag);
  }
  if(tags.has('fvar')||!tags.has('glyf'))throw Error(unsupported);
  const {e,buffer}=runtime(),out=buffer(new Int32Array(1200001));
  const n=e.ft_import(...buffer(bytes),...buffer(Uint32Array.from(latinOrder,ch=>ch.codePointAt(0))),...out);
  if(n<=1)throw Error('This font has invalid or unsupported Latin outlines.');
  const raw=new Int32Array(e.memory.buffer,out[0],n).slice();
  const source=splitDrawings(raw.subarray(1));
  const missing=[...originalGlyphs].filter(ch=>!source.has(ch));
  let expanded=source,extensionError=false;
  if(!missing.length&&source.size<latinOrder.length){
    const core=joinDrawings([...originalGlyphs].map(ch=>source.get(ch)));
    const input=buffer(core);
    try{
      if(!e.ft_donors(...input))throw Error('Unsupported donor grid.');
      expanded=splitDrawings(expandLatin(new Int32Array(e.memory.buffer,input[0],input[1]).slice()).packet);
    }catch{
      // A failed extension must leave original drawings available.
      extensionError=true;
    }
    for(const [ch,r] of source)expanded.set(ch,r);
  }
  return {source,expanded,missing,extensionError,em:raw[0]};
}
function adjustDrawing(record,{width=100,shift=0,spacing=0}={}){
  const {e,buffer}=runtime(),input=buffer(record);
  if(!e.ft_adjust(...input,width,shift,spacing))throw Error('That edit exceeds the drawing bounds. Try a smaller change.');
  return new Int32Array(e.memory.buffer,input[0],input[1]).slice();
}
