function fitOutline(text,base){
  const invalid=()=>{throw Error('Choose one filled path or round pen strokes in a plain SVG. For other artwork use Import alternate.')};
  if(text.length>240000||/<!|<\?(?!xml\s)/i.test(text))invalid();
  const root=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
  const ns='http://www.w3.org/2000/svg';
  if(root.localName!=='svg'||root.namespaceURI!==ns||root.textContent.trim())invalid();
  const host=runtime(),{e,buffer}=host;
  const out=buffer(new Int32Array(6148));
  const baseBuffer=buffer(new Int32Array(base));
  const strokes=root.hasAttribute('stroke')||root.querySelector('[stroke]');
  const src=strokes?readPenOutline(root,host):readFilledOutline(root,ns,invalid,host);
  const len=e.ft_outline(src.byteOffset,src.length,...baseBuffer,...out);
  if(!len)throw Error('Check for touching or collapsed contours, excessive width or more than 2,048 fitted points.');
  return new Int32Array(e.memory.buffer,out[0],len).slice();
}
function readFilledOutline(root,ns,invalid,host){
  const transforms=[];
  let path=root;
  for(let depth=0;;depth++){
    const names=path===root?['xmlns','width','height','viewBox']:path.localName==='path'?['d','fill','fill-rule']:[];
    for(const a of path.attributes){
      if(a.name==='transform'){
        const value=a.value.trim();
        // Keep malformed attribute fragments from completing one another.
        if(!/^[a-z]/i.test(value)||!value.endsWith(')'))invalid();
        transforms.push(value);
      }else if(!names.includes(a.name))invalid();
    }
    if(path.localName==='path')break;
    if(path.children.length!==1||depth>64)invalid();
    path=path.firstElementChild;
    if(path.namespaceURI!==ns||!['g','path'].includes(path.localName))invalid();
  }
  if(path.children.length)invalid();
  if(path.hasAttribute('fill-rule')&&path.getAttribute('fill-rule')!=='nonzero')invalid();
  if(path.hasAttribute('fill')&&!/^(?:#[\da-f]{3}|#[\da-f]{6}|black)$/i.test(path.getAttribute('fill')))invalid();
  return readOutlinePath(path.getAttribute('d'),transforms.join(' '),host);
}
function readOutlinePath(d,transform='',host=runtime()){
  if(!d||d.length>200000||transform.length>16384)throw Error('Missing or oversized SVG path or transform.');
  const {e,buffer}=host,encoder=new TextEncoder();
  const out=buffer(new Float64Array(48000));
  const n=e.ft_path(...buffer(encoder.encode(d)),...(transform?buffer(encoder.encode(transform)):[0,0]),...out);
  if(n<=0){
    const errors=['','Invalid SVG path data.','Close every contour and check its points.',
      'Check the SVG transforms and coordinates.','SVG exceeds the input or point limit.'];
    throw Error(errors[-n]||'Unable to decode the SVG outline.');
  }
  return new Float64Array(e.memory.buffer,out[0],n);
}

// Accept only self-contained, opaque, single-ink pen drawings. Read SVG as
// data. Never attach the supplied DOM or ask the browser to paint it.
function readPenOutline(root,{e,buffer}){
  const paths=[],styles=[];
  let width,ink;
  const invalid=()=>{throw Error('Use plain round strokes without transforms, styles, masks or other artwork.')};
  const decimal=/^\+?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  function color(value){
    const lower=value.toLowerCase();
    if(/^(?:#[\da-f]{3}|#[\da-f]{6}|black)$/.test(lower))return lower;
    const match=/^rgb\(([^()]+)\)$/.exec(lower);
    if(!match)return null;
    const parts=match[1].split(',').map(p=>p.trim());
    const percent=parts[0].endsWith('%');
    if(parts.length!==3||!parts.every(p=>{
      if(p.endsWith('%')!==percent)return false;
      const n=percent?p.slice(0,-1):p;
      return decimal.test(n)&&Number(n)<=(percent?100:255);
    }))return null;
    return 'rgb('+parts.join(',')+')';
  }
  function checkViewport(name,value){
    if(name==='viewBox'){
      const box=value.split(/\s*,\s*|\s+/);
      if(box.length!==4||!box.every(n=>decimal.test(n.replace(/^-/,''))&&Number.isFinite(Number(n)))||
         !(Number(box[2])>0&&Number(box[3])>0))invalid();
    }else{
      const size=value.replace(/(?:mm|cm|in|pt|pc|px|em|ex|%)$/,'');
      if(!decimal.test(size)||!Number.isFinite(Number(size))||Number(size)<=0)invalid();
    }
  }
  function visit(node,parent,depth){
    const tag=node.localName,path=tag==='path';
    if(depth>64||node.namespaceURI!==root.namespaceURI||
       (node!==root&&!path&&tag!=='g'))invalid();
    if(path?node.children.length:!node.children.length)invalid();
    const paint={...parent};
    for(const {name,value} of node.attributes){
      const v=value.trim();
      if(node===root&&name==='xmlns')continue;
      if(node===root&&['width','height','viewBox'].includes(name)){
        checkViewport(name,v);
        continue;
      }
      if(tag==='g'&&name==='id'&&/^color-\d+$/.test(v))continue;
      if(path&&(name==='d'||(name==='data-symmetry'&&/^[xy]$/.test(v))))continue;
      if(name==='fill-rule'&&(v==='evenodd'||v==='nonzero'))continue;
      if(name==='fill'&&(v==='none'||color(v)))paint.fill=v;
      else if(name==='stroke'){
        paint.stroke=color(v);
        if(!paint.stroke)throw Error('Use an opaque stroke in black, hex or rgb() notation.');
      }
      else if(name==='stroke-width'&&decimal.test(v)&&Number(v)>0&&Number(v)<=1000000)paint.width=Number(v);
      else if(name==='stroke-linecap'||name==='stroke-linejoin'){
        if(v!=='round')throw Error('Set '+name+'="round" for a round pen.');
        if(name==='stroke-linecap')paint.cap=true;
        else paint.join=true;
      }
      else invalid();
    }
    if(!path){
      for(const child of node.children)visit(child,paint,depth+1);
      return;
    }
    if(paint.fill!=='none'||!paint.stroke||!paint.width||
       (width!==undefined&&(width!==paint.width||ink!==paint.stroke)))
      throw Error('Use fill="none", one solid stroke color and one positive stroke width for all paths.');
    const d=node.getAttribute('d');
    if(!d?.trim())invalid();
    if(paths.length>=128)throw Error('Use up to 128 SVG pen paths.');
    paths.push(d);
    styles.push((paint.cap?1:0)|(paint.join?2:0));
    width=paint.width;
    ink=paint.stroke;
  }
  visit(root,{},0);
  const bytes=new TextEncoder().encode(paths.join('\0'));
  if(bytes.length>200000)throw Error('SVG pen paths exceed 200 KB.');
  const out=buffer(new Float64Array(48000));
  const n=e.ft_stroke_path(...buffer(bytes),...buffer(Uint8Array.from(styles)),width,...out);
  if(n<=0){
    const errors=['','Invalid SVG pen path.','Check for empty, tiny or touching pen strokes.',
      'Check the SVG coordinates or pen width.','Use fewer or simpler pen strokes.','',
      'Set stroke-linecap="round" for open pen paths.',
      'Set stroke-linejoin="round" for pen paths with corners.'];
    throw Error(errors[-n]||'Unable to expand the SVG pen strokes.');
  }
  return new Float64Array(e.memory.buffer,out[0],n);
}
