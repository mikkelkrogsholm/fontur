// SVG sheets are explicit. The preview URL is never sampled by the font builder.
const sheetLimit=1024*1024;
const sheetLabels=labels=>/^[A-ZÆØÅ0-9.,:!?@_-]+$/.test(labels)&&/[^_]/.test(labels);
function sheetCall({data,evenodd,probe},labels='',options=[]){
  const {e,buffer}=runtime();
  const out=labels?buffer(new Int32Array(300000)):[0,0];
  const codes=Uint32Array.from(labels,ch=>ch==='_'?0:ch.codePointAt(0));
  const len=e.ft_sheet(...buffer(data),...(labels?buffer(codes):[0,0]),
    ...(labels?buffer(Uint32Array.from([...options,+evenodd])):[0,0]),...out);
  if(len<=0){
    const errors=['','Check the SVG paths and transforms.','Close contours, separate touching edges and check the winding of holes.',
      'Check the scale and common baseline.','Use at most 64 simple shapes and 1 MiB of SVG.',
      'The alphabet has too many points.','Check the shape labels.','Check the KONTUR donors or turn off expansion.'];
    throw Error(errors[-len]||'Unable to build this SVG alphabet.');
  }
  if(!labels)return len;
  const packet=new Int32Array(e.memory.buffer,out[0],len).slice();
  if(probe)sheetOrigins.set(packet,{snapshot:packet.slice(),probe:probe.slice(),codes});
  return {packet,glyphs:unpack(packet)};
}
function readSheet(url){
  const prefix='data:image/svg+xml;base64,';
  const invalid=()=>{throw Error('Use plain SVG with one solid shape per letter. Convert strokes to paths and remove styles.')};
  if(!url.startsWith(prefix)||url.length>prefix.length+4*Math.ceil(sheetLimit/3))invalid();
  const bytes=Uint8Array.from(atob(url.slice(prefix.length)),c=>c.charCodeAt(0));
  if(bytes.length>sheetLimit)invalid();
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  if(/<!|<\?(?!xml\s)/i.test(text))invalid();
  const root=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
  const attrs=new Map([
    ['svg',['xmlns','viewBox','width','height','version','role','aria-label','preserveAspectRatio']],
    ['g',[]],['path',['d']],['rect',['x','y','width','height','rx','ry']],
    ['circle',['cx','cy','r']],['ellipse',['cx','cy','rx','ry']]
  ]);
  if(root.tagName!=='svg')invalid();
  let count=0,rule;
  function check(el,depth,inherited='nonzero'){
    const tag=el.tagName;
    if(depth>64||el.namespaceURI!=='http://www.w3.org/2000/svg')invalid();
    if((tag==='title'||tag==='desc')&&!el.children.length){el.remove();return}
    if(!attrs.has(tag)||(tag==='svg'&&depth))invalid();
    const fillRule=el.getAttribute('fill-rule')??inherited;
    if(tag!=='svg'&&tag!=='g'){
      if(el.children.length||++count>64)invalid();
      if(rule&&rule!==fillRule)throw Error('Use a single fill rule for all letters in the sheet.');
      rule=fillRule;
    }
    for(const a of el.attributes){
      if(a.name==='fill'&&/^(?:#[0-9a-f]{3}|#[0-9a-f]{6}|black|white|currentColor)$/i.test(a.value))continue;
      if(a.name==='fill-rule'&&['nonzero','evenodd'].includes(a.value))continue;
      if(!['id','transform'].includes(a.name)&&!attrs.get(tag).includes(a.name))invalid();
    }
    for(const child of [...el.children])check(child,depth+1,fillRule);
  }
  check(root,0);
  if(!count||root.textContent.trim())invalid();
  const hint=normalizedLabels(root.getAttribute('aria-label')||'');
  root.removeAttribute('aria-label');
  root.removeAttribute('role');
  const data=new TextEncoder().encode(new XMLSerializer().serializeToString(root));
  const evenodd=rule==='evenodd';
  if(sheetCall({data,evenodd})!==count)invalid();
  const labels=hint.length===count&&sheetLabels(hint)?hint:'';
  // Prefix a separate copy with a local coordinate marker. The original
  // document and the exported shapes never include these points.
  let probe;
  const paths=root.querySelectorAll('path[transform]');
  if(paths.length===count){
    const copy=root.cloneNode(true);
    for(const path of copy.querySelectorAll('path'))path.setAttribute('d','M0 0H1V1Z '+path.getAttribute('d'));
    const bytes=new TextEncoder().encode(new XMLSerializer().serializeToString(copy));
    if(bytes.length<=sheetLimit)probe=bytes;
  }
  return {url,sheet:{data,count,labels,evenodd,probe}};
}
async function openSheet(file){
  if(!file)return;
  const ticket=++revision;
  try{
    if(!file.size||file.size>sheetLimit)throw Error('Choose an SVG alphabet up to 1 MiB.');
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(ticket!==revision)return;
    let binary='';
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    const next=readSheet('data:image/svg+xml;base64,'+btoa(binary));
    activateImage(next,'custom',file.name);
  }catch(error){if(ticket===revision)notify(error.message)}
}
