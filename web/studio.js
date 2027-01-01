// The TTF session is independent of the image project, including its undo state.
(function(){
  const controls=['Width','Shift','Spacing'],modal=$('studio');
  let design,drawings,edits,previewFace,serial=0;
  const current=()=>$('typeChar').value;
  const record=ch=>edits.get(ch)?.record||drawings.get(ch);
  const packet=()=>joinDrawings(Array.from(drawings.keys(),record));
  const status=msg=>$('typeStatus').textContent=msg;
  const weight=()=>Number($('typeWeight').value);
  for(const [w,name] of weights)$('typeWeight').add(new Option(name,w));
  $('typeWeight').add(new Option('Variable · 300–900','variable'));
  const axis=weightAxis('typeAxis',[$('typeProof')]);
  const variable=()=>$('typeWeight').value==='variable';
  $('typeWeight').value='400';
  function draw(){
    const glyph=unpack(record(current())).get(current());
    $('typeShape').setAttribute('d',glyph.d);
    const xs=glyph.points.map(p=>p.x),ys=glyph.points.map(p=>p.y);
    const left=Math.min(0,...xs)-50,top=Math.min(-80,...ys)-50;
    $('typeGlyph').setAttribute('viewBox',[left,top,Math.max(glyph.advance,...xs)+50-left,Math.max(900,...ys)+50-top].join(' '));
    for(const k of controls)$(k.toLowerCase()+'Value').textContent=$('type'+k).value+(k==='Width'?'%':'');
  }
  async function proof(){
    const ticket=++serial;
    axis(variable());
    $('typeSave').textContent=variable()?'Save variable TTF':'Save TTF';
    draw();
    $('typeProof').style.fontFamily='';
    try{
      const data=variable()?variableFont(packet(),'Studio Proof'):familyFont(packet(),'Studio Proof',weight());
      const font=await new FontFace('Studio'+ticket,data).load();
      if(ticket!==serial)return;
      if(previewFace)document.fonts.delete(previewFace);
      document.fonts.add(font);
      previewFace=font;
      $('typeProof').style.fontFamily=font.family;
      status(edits.size+' edited · '+data.length.toLocaleString('en')+' bytes in preview');
    }catch(err){if(ticket===serial)status(err.message)}
  }
  function select(){
    const settings=edits.get(current())?.settings||{width:100,shift:0,spacing:0};
    for(const k of controls)$('type'+k).value=settings[k.toLowerCase()];
    draw();
  }
  function populate(){
    const ch=current()||'A';
    drawings=$('extendType').checked?design.expanded:design.source;
    $('typeChar').replaceChildren(...latinOrder.filter(c=>drawings.has(c)).map(c=>
      new Option(c+' · '+(design.source.has(c)?'Original':'Generated'),c)));
    if(drawings.has(ch))$('typeChar').value=ch;
    select();
    proof();
  }
  for(const k of controls)$('type'+k).oninput=()=>{
    try{
      const settings=Object.fromEntries(controls.map(key=>[key.toLowerCase(),Number($('type'+key).value)]));
      const next=adjustDrawing(drawings.get(current()),settings);
      edits.set(current(),{record:next,settings});
      proof();
    }catch(err){select();status(err.message)}
  };
  $('resetType').onclick=()=>{edits.delete(current());select();proof()};
  $('typeChar').onchange=select;
  $('typeWeight').onchange=proof;
  $('extendType').onchange=populate;
  $('leaveStudio').onclick=()=>modal.close();
  $('openType').onclick=()=>design?modal.showModal():$('typeFile').click();
  $('replaceType').onclick=()=>$('typeFile').click();
  $('latinCopy').onchange=()=>{
    $('typeSave').disabled=$('typeZip').disabled=!$('latinCopy').checked;
  };
  $('typeFile').onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file)return;
    try{
      if(file.size>16777216)throw Error('Choose a TTF up to 16 MiB.');
      const next=openTypeface(new Uint8Array(await file.arrayBuffer()));
      if(design&&edits.size&&!confirm('Replace the current draft and its edits?'))return;
      design=next;
      $('latinCopy').checked=false;
      $('latinCopy').onchange();
      edits=new Map();
      $('inventory').textContent=file.name+' · '+design.source.size+' original drawings · '+design.em+' → 1000 units/em. '+
        (design.extensionError?'Extension unavailable for these outlines.':design.missing.length?'Extension requires '+design.missing.join(' '):design.expanded.size-design.source.size+' generated drawings.');
      $('extendType').checked=design.expanded.size>design.source.size;
      $('extendType').disabled=design.expanded===design.source;
      $('typeWeight').value=$('typeAxis').value='400';
      $('typeChar').replaceChildren();
      populate();
      if(!modal.open)modal.showModal();
    }catch(err){if(modal.open)status(err.message);else notify(err.message)}
  };
  function save(all){
    if(!$('latinCopy').checked||!$('typeName').reportValidity())return;
    const name=$('typeName').value.trim(),base=name.replaceAll(' ','-');
    try{
      const data=packet();
      const make=w=>({name:base+'-'+weights.get(w)+'.ttf',bytes:familyFont(data,name,w)});
      if(all)download(familyZip(Array.from(weights.keys(),make)),'application/zip',base+'-Family.zip');
      else if(variable())download(variableFont(data,name),'font/ttf',base+'-Variable.ttf');
      else{
        const file=make(weight());
        download(file.bytes,'font/ttf',file.name);
      }
    }catch(err){status(err.message)}
  }
  $('typeSave').onclick=()=>save(false);
  $('typeZip').onclick=()=>save(true);
})();
