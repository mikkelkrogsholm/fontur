// The browser owns image decoding and file I/O. Blood owns the outlines,
// donor selection, letter construction, metrics and TrueType serialization.
const compiled = new WebAssembly.Module(Uint8Array.from(atob(binary), ch => ch.charCodeAt(0)));
function runtime(){
  const e = new WebAssembly.Instance(compiled).exports;
  e.__wasm_call_ctors?.();
  function buffer(data) {
    const ptr = e.blood_alloc(data.byteLength,16) >>> 0;
    if(!ptr) throw Error('This image is too large. Try a smaller crop.');
    new data.constructor(e.memory.buffer,ptr,data.length).set(data);
    return [ptr,data.length];
  }
  return {e,buffer};
}
function segment(ink,w,threshold){
  const {e,buffer} = runtime();
  const box = buffer(new Uint32Array(64*4));
  const count = e.ft_split(...buffer(ink),w,threshold,...box);
  if(!count) throw Error('No ink found. Try adjusting the threshold or inverting the image.');
  if(count>64) throw Error('More than 64 shapes. Try one clean row with clear gaps.');
  return new Uint32Array(e.memory.buffer,box[0],count*4).slice();
}
function buildGlyphs(ink,w,boxes,labels,options){
  const {e,buffer} = runtime();
  const words = buffer(new Int32Array(300000));
  const codes = Uint32Array.from(labels, ch=>ch==='-' ? 0 : ch.codePointAt(0));
  const len = e.ft_build(...buffer(ink),w,...buffer(boxes),...buffer(codes),
                         ...buffer(new Uint32Array(options)),...words);
  if(!len) throw Error('No usable letters. Check your labels and try a cleaner crop.');
  const packet = new Int32Array(e.memory.buffer,words[0],len).slice();
  return {packet, glyphs:unpack(packet)};
}
// Origin evidence belongs to one immutable snapshot of the sheet.
const sheetOrigins=new WeakMap();
function expandLatin(packet){
  if(!(packet instanceof Int32Array) || !packet.length || packet.length>1200000){
    throw Error('Invalid Latin glyph packet.');
  }
  const {e,buffer}=runtime();
  const result=buffer(new Int32Array(Math.min(1200000,packet.length+600000)));
  const hint=sheetOrigins.get(packet);
  const len=hint&&packet.length===hint.snapshot.length&&packet.every((x,i)=>x===hint.snapshot[i])
    ?e.ft_latin_sheet(...buffer(packet),...(hint.probe?buffer(hint.probe):[0,0]),...buffer(hint.codes),...result)
    :e.ft_latin(...buffer(packet),...result);
  if(!len) throw Error('The Latin glyph packet could not be expanded.');
  const expanded=new Int32Array(e.memory.buffer,result[0],len).slice();
  return {packet:expanded,glyphs:unpack(expanded)};
}
// Replace one generated record in a packet with the returned record.
function proposeGlyph(record,{kind,pressure=50,symmetric=true,crossing=false}={}){
  const mode=['Narrow','Wide','Pen'].indexOf(kind);
  if(!(record instanceof Int32Array) || record.length<13 || record.length>48004 || mode<0 ||
     !Number.isInteger(pressure) || pressure<0 || pressure>100 ||
     typeof symmetric!=='boolean' || typeof crossing!=='boolean'){
    throw Error('Invalid glyph proposal settings or record.');
  }
  const {e,buffer}=runtime();
  const result=buffer(new Int32Array(mode===2?128:record.length));
  const len=e.ft_propose(...buffer(record),mode,pressure,+symmetric,+crossing,...result);
  if(!len) throw Error('This proposal is unavailable for the selected glyph.');
  return new Int32Array(e.memory.buffer,result[0],len).slice();
}
function traceAlternate(ink,width,threshold,base){
  const {e,buffer}=runtime();
  const result=buffer(new Int32Array(48004));
  const len=e.ft_trace_alternate(...buffer(ink),width,threshold,...buffer(Int32Array.from(base)),...result);
  if(!len)throw Error('Could not trace a usable glyph. Use one dark drawing on a light or transparent background.');
  return new Int32Array(e.memory.buffer,result[0],len).slice();
}
function checkContextPackets(packet,alternates){
  if(!(packet instanceof Int32Array) || !packet.length || packet.length>1200000 ||
     !(alternates instanceof Int32Array) || alternates.length>1200000){
    throw Error('Invalid contextual glyph packet.');
  }
}
function selectContextForms(packet,alternates,text){
  checkContextPackets(packet,alternates);
  if(typeof text!=='string' || text.length>100000) throw Error('Invalid contextual preview text.');
  const points=Uint32Array.from(text,ch=>ch.codePointAt(0));
  if(!alternates.length) return new Uint8Array(points.length);
  const {e,buffer}=runtime();
  const result=buffer(new Uint8Array(Math.max(points.length,1)));
  const input=points.length?buffer(points):[result[0],0];
  const ok=e.ft_context(...buffer(packet),...buffer(alternates),...input,...result);
  if(!ok) throw Error('The contextual glyph packet could not be used.');
  return new Uint8Array(e.memory.buffer,result[0],points.length).slice();
}
function trueType(packet,family,alternates){
  if(alternates!==undefined){
    checkContextPackets(packet,alternates);
    if(alternates.length){
      const {e,buffer}=runtime();
      const font=buffer(new Uint8Array(65536+2*(packet.length+alternates.length)));
      const size=e.ft_font_context(...buffer(packet),...buffer(new TextEncoder().encode(family)),
                                  ...buffer(alternates),...font);
      if(!size) throw Error('The contextual font could not be saved. Check its glyphs and family name.');
      return new Uint8Array(e.memory.buffer,font[0],size).slice();
    }
  }
  const {e,buffer} = runtime();
  const font = buffer(new Uint8Array(8192+2*packet.length));
  const size = e.ft_font(...buffer(packet),...buffer(new TextEncoder().encode(family)),...font);
  if(!size) throw Error('The font could not be saved. Check its family name.');
  return new Uint8Array(e.memory.buffer,font[0],size).slice();
}
function unpack(packet){
  const map=new Map();
  let i=0;
  while(i<packet.length){
    const char=String.fromCodePoint(packet[i++]), advance=packet[i++];
    const count=packet[i++], made=!!packet[i++];
    const points=[];
    let d='', first=null, control=null;
    for(let n=0;n<count;n++){
      const x=packet[i++],y=720-packet[i++],flags=packet[i++];
      const xy=x+' '+y;
      points.push({x,y,on:flags&1});
      if(!first){d+='M'+xy;first=xy}
      else if(!(flags&1)){
        // Adjacent TrueType controls imply an on-curve midpoint. SVG needs it explicitly.
        if(control){
          const prev=points[n-1];
          d+='Q'+control+' '+(prev.x+x)/2+' '+(prev.y+y)/2;
        }
        control=xy;
      }
      else {
        d+=control?'Q'+control+' '+xy:'L'+xy;
        control=null;
      }
      if(flags&2){
        if(control) d+='Q'+control+' '+first;
        d+='Z'; first=control=null;
      }
    }
    map.set(char,{char,advance,count,made,points,d});
  }
  return map;
}

// One Blood computation per immutable face packet. Alternate glyph IDs
// are outside the base pair table in both preview and exported fonts.
const pairCache=new WeakMap();
function opticalPairs(packet){
  if(pairCache.has(packet))return pairCache.get(packet);
  const {e,buffer}=runtime(),out=buffer(new Int32Array(3*10*17));
  const n=e.ft_pairs(...buffer(packet),...out);
  const words=new Int32Array(e.memory.buffer,out[0],n);
  const pairs=new Map();
  for(let i=0;i<n;i+=3)pairs.set(String.fromCodePoint(words[i],words[i+1]),words[i+2]);
  pairCache.set(packet,pairs);
  return pairs;
}

const weights=new Map([[300,'Light'],[400,'Regular'],[500,'Medium'],[700,'Bold'],[900,'Black']]);
function familyFont(packet,family,weight,alternates=new Int32Array()){
  if(!weights.has(weight))throw Error('Unknown font weight.');
  if(weight===400)return trueType(packet,family,alternates);
  checkContextPackets(packet,alternates);
  const {e,buffer}=runtime();
  const out=buffer(new Uint8Array(65536+2*(packet.length+alternates.length)));
  const size=e.ft_weight(...buffer(packet),...buffer(new TextEncoder().encode(family)),
                         buffer(alternates.length?alternates:new Int32Array(1))[0],alternates.length,weight,...out);
  if(!size)throw Error('Could not generate '+weights.get(weight)+' for this design.');
  return new Uint8Array(e.memory.buffer,out[0],size).slice();
}

function nextDrawing(codes){
  if(!codes.length)return '';
  const {e,buffer}=runtime();
  const cp=e.ft_next(...buffer(codes));
  return cp?String.fromCodePoint(cp):'';
}
function relatedDrawings(packet,draft,codes){
  const {e,buffer}=runtime();
  // A larger imported outline can be repeated beneath several marks.
  const capacity=Math.min(1200000,packet.length+draft.length*codes.length);
  const out=buffer(new Int32Array(capacity));
  const size=e.ft_related(...buffer(packet),...buffer(Int32Array.from(draft)),...buffer(codes),...out);
  return new Int32Array(e.memory.buffer,out[0],size).slice();
}

function variableFont(packet,family,alternates=new Int32Array()){
  checkContextPackets(packet,alternates);
  const {e,buffer}=runtime();
  const out=buffer(new Uint8Array(Math.min(8388608,131072+8*(packet.length+alternates.length))));
  const size=e.ft_variable(...buffer(packet),...buffer(new TextEncoder().encode(family)),
                           buffer(alternates.length?alternates:new Int32Array(1))[0],alternates.length,...out);
  if(!size)throw Error('Variable export failed. Try a static weight or simplify the outlines.');
  return new Uint8Array(e.memory.buffer,out[0],size).slice();
}
