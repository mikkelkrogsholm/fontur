function fitOutline(text,base){
  const invalid=()=>{throw Error('Choose a plain SVG with one filled path. For other artwork use Import alternate.')};
  if(text.length>240000||/<!|<\?(?!xml\s)/i.test(text))invalid();
  const root=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
  const ns='http://www.w3.org/2000/svg',transforms=[];
  if(root.localName!=='svg'||root.namespaceURI!==ns||root.textContent.trim())invalid();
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
  const host=runtime(),{e,buffer}=host;
  const out=buffer(new Int32Array(6148));
  const baseBuffer=buffer(new Int32Array(base));
  const src=readOutlinePath(path.getAttribute('d'),transforms.join(' '),host);
  const len=e.ft_outline(src.byteOffset,src.length,...baseBuffer,...out);
  if(!len)throw Error('Check for touching or collapsed contours, excessive width or more than 2,048 fitted points.');
  return new Int32Array(e.memory.buffer,out[0],len).slice();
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
