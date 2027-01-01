// Keep the corners of a sampled stroke while removing points close to the
// finite chord. A line that doubles back must retain the turning point.
function reducePenStroke(points,tolerance){
  const keep=new Set([0,points.length-1]), spans=[[0,points.length-1]];
  while(spans.length){
    const [a,b]=spans.pop(),[x,y]=points[a],dx=points[b][0]-x,dy=points[b][1]-y;
    let peak=tolerance*tolerance,cut;
    for(let i=a+1;i<b;i++){
      const u=points[i][0]-x,v=points[i][1]-y;
      const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
      const d=(u-t*dx)**2+(v-t*dy)**2;
      if(d>peak){peak=d;cut=i}
    }
    if(cut!==undefined){
      keep.add(cut);
      spans.push([a,cut],[cut,b]);
    }
  }
  return points.filter((_,i)=>keep.has(i));
}

function beginDrawing(){
  const dialog=$('drawDialog'),pad=$('drawPad'),size=$('drawSize');
  let strokes=[],pending=[],pointer=null,x,y,ch,key,base;
  const clamp=(n,max)=>Math.round(Math.max(72,Math.min(max-72,n)));
  const path=points=>'M'+points.join('L')+(points.length===1?'L'+points[0]:'');
  function error(message){
    $('drawError').hidden=!message;
    $('drawError').textContent=message;
  }
  function redraw(){
    $('drawInk').setAttribute('d',strokes.map(path).join('')+(pending.length?path(pending):''));
    $('drawInk').setAttribute('stroke-width',size.value);
    $('drawCursor').setAttribute('r',size.valueAsNumber/2);
    $('drawWidth').value=size.value;
    const count=strokes.length+(strokes.length===1?' stroke':' strokes');
    if($('drawCount').textContent!==count)$('drawCount').textContent=count;
    $('drawPreview').disabled=!strokes.length||!!pending.length;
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
    const reduced=reducePenStroke(pending,4);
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
    if(prev&&Math.hypot(x-prev[0],y-prev[1])<3)return;
    if(pending.length>=1024)pending=reducePenStroke(pending,2);
    if(pending.length>=1024){reset();error('Stroke too long. Try drawing it in parts.');return}
    pending.push([x,y]);
  }
  pad.oncontextmenu=event=>event.preventDefault();
  pad.onpointerdown=event=>{
    if(event.button!==0||!event.isPrimary||pending.length)return;
    event.preventDefault();
    error('');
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
    redraw();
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
        if(!event.repeat&&pending.length<150){pending.push([x,y]);redraw()}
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
    $('drawTitle').textContent='Draw '+ch;
    $('drawHint').textContent=base[3]&&!reviewWorkspace().edits[ch]?.locked?
      'Use a mouse, pen or finger. Check the fit before accepting.':
      'The current drawing is protected. Draw an alternate instead.';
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
      previewAlternate(fitOutline(svg,base),true,{strokes,width});
    }catch(e){error(e.message)}
  };
}
