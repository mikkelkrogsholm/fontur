// SVG sheets are explicit. The preview URL is never sampled by the font builder.
const sheetLimit=1024*1024;
const sheetLabels=labels=>/^[A-ZÆØÅ0-9.,:!?@_-]+$/.test(labels)&&/[^_]/.test(labels);
function sheetCall({data,evenodd,probe},labels='',options=[]){
  const {e,buffer}=runtime();
  const out=labels?buffer(new Int32Array(300000)):[0,0];
  const codes=Uint32Array.from(labels,ch=>ch==='_'?0:ch.codePointAt(0));
  const detail=buffer(new Uint32Array(2));
  const len=e.ft_sheet_diagnostic(...buffer(data),...(labels?buffer(codes):[0,0]),
    ...(labels?buffer(Uint32Array.from([...options,+evenodd])):[0,0]),...out,...detail);
  if(len<=0){
    const errors=['','Check the SVG paths and transforms.','Close contours, separate touching edges and check the winding of holes.',
      'Check the scale and common baseline.','Use at most 64 simple shapes and 1 MiB of SVG.',
      'The alphabet has too many points.','Check the shape labels.','Check the KONTUR donors or turn off expansion.'];
    const [drawing,stage]=new Uint32Array(e.memory.buffer,...detail);
    const check=['','outline','scale','font grid','winding'][stage];
    const message=errors[-len]||'Unable to build this SVG alphabet.';
    if(drawing>0&&drawing<=codes.length&&check){
      const label=sheetLabels(labels)&&codes[drawing-1]?' ('+labels[drawing-1]+')':'';
      throw Error('Drawing '+drawing+label+' failed the '+check+' check. '+message);
    }
    throw Error(message);
  }
  if(!labels)return len;
  const packet=new Int32Array(e.memory.buffer,out[0],len).slice();
  sheetOrigins.set(packet,{snapshot:packet.slice(),probe:probe?.slice(),codes});
  return {packet,glyphs:unpack(packet)};
}
// Validate supplied geometry before switching projects. Unlabelled sheets
// remain editable, and donor generation still uses the workshop settings.
function checkSheetGeometry(sheet,labels,space){
  if(!labels)return;
  if(labels.length!==sheet.count||!sheetLabels(labels))throw Error('Check the shape labels.');
  sheetCall(sheet,labels,[128,space,90,82,51,0]);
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
    ['circle',['cx','cy','r']],['ellipse',['cx','cy','rx','ry']],['polygon',['points']],
    ['defs',[]],['use',['href','x','y']]
  ]);
  if(root.tagName!=='svg')invalid();
  const definitions=new Map(),origins=new Set(),ids=new Set();
  let count=0,rule,placed=true;
  function check(el,depth,inherited='nonzero'){
    const tag=el.tagName;
    if(depth>64||el.namespaceURI!=='http://www.w3.org/2000/svg')invalid();
    // Check ID collisions before stripping metadata. A removed title
    // must not change which element an earlier local reference targets.
    if(el.id){
      if(ids.has(el.id))invalid();
      ids.add(el.id);
    }
    if(tag==='title'||tag==='desc'){
      if(el.children.length||[...el.attributes].some(a=>!['id','lang','xml:lang'].includes(a.name)))invalid();
      el.remove();
      return;
    }
    if(!attrs.has(tag)||(tag==='svg'&&depth))invalid();
    for(const a of el.attributes){
      if(a.name==='fill'&&/^(?:#[0-9a-f]{3}|#[0-9a-f]{6}|black|white|currentColor)$/i.test(a.value))continue;
      if(a.name==='fill-rule'&&['nonzero','evenodd'].includes(a.value))continue;
      if(!['id','transform'].includes(a.name)&&!attrs.get(tag).includes(a.name))invalid();
    }
    const fillRule=el.getAttribute('fill-rule')??inherited;
    const container=tag==='svg'||tag==='g'||tag==='defs';
    if(el.parentElement?.tagName==='defs'){
      if(container||tag==='use'||el.children.length||!el.id||definitions.has('#'+el.id))invalid();
      definitions.set('#'+el.id,el);
      return;
    }
    if(container){
      for(const child of [...el.children])check(child,depth+1,fillRule);
      return;
    }
    if(el.children.length||++count>64)invalid();
    // Only an earlier local definition can supply geometry. Its explicit
    // fill rule takes precedence over the rule inherited from the use.
    const target=tag==='use'?definitions.get(el.getAttribute('href')):el;
    if(!target)invalid();
    const effective=target.getAttribute('fill-rule')??fillRule;
    if(rule&&rule!==effective)throw Error('Use a single fill rule for all letters in the sheet.');
    rule=effective;
    if((target.tagName==='path'||target.tagName==='polygon')&&
       (el.hasAttribute('transform')||tag==='use'&&(el.hasAttribute('x')||el.hasAttribute('y')))){
      origins.add(target);
    }else placed=false;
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
  if(placed){
    // The full sheet is already serialized. Change only this detached
    // probe, marking each definition once before Struktur expands uses.
    for(const target of origins){
      let path=target;
      if(target.tagName==='polygon'){
        path=root.ownerDocument.createElementNS(root.namespaceURI,'path');
        for(const key of ['id','transform'])if(target.hasAttribute(key))path.setAttribute(key,target.getAttribute(key));
        path.setAttribute('d','M'+target.getAttribute('points')+'Z');
        target.replaceWith(path);
      }
      path.setAttribute('d','M0 0H1V1Z '+path.getAttribute('d'));
    }
    const bytes=new TextEncoder().encode(new XMLSerializer().serializeToString(root));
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
    checkSheetGeometry(next.sheet,next.sheet.labels,+$('space').defaultValue);
    activateImage(next,'custom',file.name);
  }catch(error){if(ticket===revision)notify(error.message)}
}
