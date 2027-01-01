// Keep the corners of a sampled stroke while removing points close to the
// finite chord. A line that doubles back must retain the turning point.
function reducePenStroke(points,tolerance,pressure=false){
  const keep=new Set([0,points.length-1]), spans=[[0,points.length-1]];
  while(spans.length){
    const [a,b]=spans.pop(),[x,y]=points[a],dx=points[b][0]-x,dy=points[b][1]-y;
    let peak=tolerance*tolerance,cut;
    for(let i=a+1;i<b;i++){
      const u=points[i][0]-x,v=points[i][1]-y;
      const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
      // Keep pressure extrema even when the pen travels in a straight line.
      // At the largest size the usable radius range is 0.8 * 144 / 2.
      const dr=pressure?57.6*(points[i][2]-points[a][2]-t*(points[b][2]-points[a][2])):0;
      const d=(u-t*dx)**2+(v-t*dy)**2+dr*dr;
      if(d>peak){peak=d;cut=i}
    }
    if(cut!==undefined){
      keep.add(cut);
      spans.push([a,cut],[cut,b]);
    }
  }
  return points.filter((_,i)=>keep.has(i));
}

// Render the very same closed polygon that the grid fitter will receive.
function brushInk(strokes,width,mode){
  const {e,buffer}=runtime(),out=buffer(new Float64Array(6144));
  const n=e.ft_pressure_path(...buffer(Float64Array.from(strokes.flat(2))),
    ...buffer(Uint32Array.from(strokes,s=>s.length)),width,mode==='pressure'?1:2,...out);
  if(n<=0){
    const messages=['','Check the stroke mode.','Check for tiny or touching strokes.',
      'Check the pressure and size.','Use fewer or simpler strokes.','The outline exceeds 2,048 points.'];
    throw Error(messages[-n]||'Unable to draw this stroke.');
  }
  const points=new Float64Array(e.memory.buffer,out[0],n).slice();
  let d='',move=true;
  for(let i=0;i<n;i+=3){
    d+=(move?'M':'L')+points[i]+' '+points[i+1];
    move=points[i+2]===3;
    if(move)d+='Z';
  }
  return {d,points};
}
function fitBrush(points,base){
  const {e,buffer}=runtime(),out=buffer(new Int32Array(6148));
  const n=e.ft_ink_outline(...buffer(points),...buffer(new Int32Array(base)),...out);
  if(!n)throw Error('The contours touch or collapse on the font grid. Adjust the pen size or redraw.');
  return new Int32Array(e.memory.buffer,out[0],n).slice();
}

function beginDrawing(){
  const dialog=$('drawDialog'),pad=$('drawPad'),size=$('drawSize');
  const mode=$('drawMode'),ink=$('drawInk');
  let strokes=[],pending=[],pointer=null,x,y,ch,key,base,brush,frame;
  const reduce=tolerance=>reducePenStroke(pending,tolerance,mode.value==='pressure');
  const clamp=(n,max)=>Math.round(Math.max(72,Math.min(max-72,n)));
  const path=points=>{
    const xy=points.map(([x,y])=>x+','+y);
    return 'M'+xy.join('L')+(xy.length===1?'L'+xy[0]:'');
  };
  function error(message){
    $('drawError').hidden=!message;
    $('drawError').textContent=message;
  }
  function redraw(){
    cancelAnimationFrame(frame);
    frame=null;
    brush=null;
    const variable=mode.value!=='constant';
    ink.setAttribute('stroke-width',size.value);
    ink.setAttribute('stroke',variable?'none':'#1d211f');
    ink.setAttribute('fill',variable?'#1d211f':'none');
    if(variable){
      const samples=pending.length?[...strokes,reduce(4)]:strokes;
      try{
        if(samples.length)brush=brushInk(samples,size.valueAsNumber,mode.value);
        error('');
      }catch(e){error(e.message)}
      ink.setAttribute('d',brush?.d??'');
    }else ink.setAttribute('d',strokes.map(path).join('')+(pending.length?path(pending):''));
    $('drawCursor').setAttribute('r',size.valueAsNumber/2);
    $('drawWidth').value=size.value;
    const count=strokes.length+(strokes.length===1?' stroke':' strokes');
    if($('drawCount').textContent!==count)$('drawCount').textContent=count;
    $('drawPreview').disabled=!strokes.length||!!pending.length||(variable&&!brush);
    $('drawUndo').disabled=$('drawClear').disabled=!strokes.length&&!pending.length;
  }
  function reset(){
    pending=[];
    pointer=null;
    error('');
    redraw();
  }
  function finish(){
    if(!pending.length)return;
    const reduced=reduce(4);
    const count=strokes.reduce((n,stroke)=>n+stroke.length,reduced.length);
    if(strokes.length>=12||count>150){
      reset();
      error('Last stroke skipped. Try a simpler stroke or undo one first.');
      return;
    }
    strokes.push(reduced);
    reset();
  }
  function cursor(a,b){
    x=clamp(a,840);
    y=clamp(b,760);
    $('drawCursor').setAttribute('cx',x);
    $('drawCursor').setAttribute('cy',y);
  }
  function sample(event){
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(pad.getScreenCTM().inverse());
    cursor(p.x,p.y);
    const prev=pending.at(-1);
    // Pointer-up reports zero after contact ends. Keep the last contact width.
    const pressure=event.pointerType!=='pen'?1:event.type==='pointerup'?prev?.[2]??1:event.pressure;
    if(prev&&Math.hypot(x-prev[0],y-prev[1])<3&&
       (mode.value!=='pressure'||Math.abs(pressure-prev[2])<0.04))return;
    if(pending.length>=1024)pending=reduce(2);
    if(pending.length>=1024){reset();error('Stroke too long. Try drawing it in parts.');return}
    pending.push([x,y,pressure]);
  }
  pad.oncontextmenu=event=>event.preventDefault();
  pad.onpointerdown=event=>{
    if(event.button!==0||!event.isPrimary||pending.length)return;
    event.preventDefault();
    error('');
    if(!dialog.contains(document.activeElement))dialog.focus({preventScroll:true});
    pointer=event.pointerId;
    pad.setPointerCapture(pointer);
    sample(event);
    redraw();
  };
  pad.onpointermove=event=>{
    if(event.pointerId!==pointer)return;
    for(const point of event.getCoalescedEvents?.()??[]){
      if(pointer===null)return;
      sample(point);
    }
    if(pointer!==null)sample(event);
    if(pointer===null)return;
    if(mode.value==='constant')redraw();
    else frame??=requestAnimationFrame(redraw);
  };
  pad.onpointerup=event=>{
    if(event.pointerId!==pointer)return;
    sample(event);
    finish();
  };
  pad.onlostpointercapture=pad.onpointercancel=event=>{
    if(event.pointerId===pointer)reset();
  };
  pad.onkeydown=event=>{
    if(pointer!==null)return;
    const step=event.shiftKey?4:20;
    switch(event.key){
      case 'ArrowLeft': cursor(x-step,y); break;
      case 'ArrowRight': cursor(x+step,y); break;
      case 'ArrowDown': cursor(x,y+step); break;
      case 'ArrowUp': cursor(x,y-step); break;
      case ' ':
        if(!event.repeat&&pending.length<150){pending.push([x,y,1]);redraw()}
        break;
      case 'Enter': finish(); break;
      default:return;
    }
    event.preventDefault();
  };
  dialog.onkeydown=event=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){
      event.preventDefault();
      $('drawUndo').click();
    }
  };
  $('drawUndo').onclick=()=>{if(!pending.length)strokes.pop();reset()};
  $('drawClear').onclick=()=>{strokes=[];reset()};
  $('drawCancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    if(dialog.open)return;
    base=null;
    strokes=[];
    reset();
    $('drawReference').removeAttribute('d');
  };
  function hint(){
    const primary=base[3]&&!reviewWorkspace().edits[ch]?.locked;
    const brushHint=mode.value==='pressure'?'Use a pressure-sensitive pen. Other tools draw at full size.':
      mode.value==='taper'?'Draw with fine ends using a mouse, pen or finger.':
      'Use a mouse, pen or finger. Check the fit before accepting.';
    $('drawHint').textContent=primary?brushHint:'Protected letter. Draw an alternate. '+brushHint;
  }
  mode.onchange=()=>{hint();error('');redraw()};
  size.oninput=()=>{error('');redraw()};
  $('drawGuide').onchange=()=>pad.classList.toggle('hide-guide',!$('drawGuide').checked);
  $('reviewDraw').onclick=()=>{
    ch=reviewSelection();
    if(!contextLetter(ch))return;
    alternateImportRevision++;
    key=reviewKey();
    base=face.records.get(ch);
    const previous=reviewDraft?.drawing;
    strokes=previous?.strokes.slice()??[];
    if(previous)size.value=previous.width;
    mode.value=previous?.mode??'constant';
    $('drawTitle').textContent='Draw '+ch;
    hint();
    cursor(420,380);
    reset();
    dialog.showModal();
    const ref=$('drawReference');
    ref.setAttribute('d',face.glyphs.get(ch).d);
    const {x,y,width,height}=ref.getBBox();
    const scale=Math.min(680/width,600/height);
    ref.setAttribute('transform','translate(420 380) scale('+scale+') translate('+(-x-width/2)+' '+(-y-height/2)+')');
  };
  $('drawPreview').onclick=()=>{
    if(!reviewState.active||reviewKey()!==key||reviewSelection()!==ch||face?.records.get(ch)!==base){
      dialog.close();
      notify('The drawing changed. Open the pad again.');
      return;
    }
    // Only numeric samples from the pad enter the same vector pipeline
    // as imported pen strokes. The project keeps the fitted record only.
    const width=size.valueAsNumber;
    const svg='<svg xmlns="http://www.w3.org/2000/svg"><path fill="none" stroke="black" stroke-width="'+
      width+'" stroke-linecap="round" stroke-linejoin="round" d="'+strokes.map(path).join('')+'"/></svg>';
    try{
      const record=mode.value==='constant'?fitOutline(svg,base):fitBrush(brush.points,base);
      previewAlternate(record,true,{strokes,width,mode:mode.value});
    }catch(e){error(e.message)}
  };
}
