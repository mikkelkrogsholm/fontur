// Records in the session are plain arrays so accepted and locked drawings can
// round-trip independently of the current family settings.
const reviewState={active:false,source:null,workspaces:{}};
const contextFormLimit=5;
let baseFace, reviewDraft;
let alternateImportRevision=0;
const proposalButtons=()=>document.querySelectorAll('[data-proposal]');
function reviewSource(key, fresh=false){
  if(fresh){
    for(const workspace of Object.keys(reviewState.workspaces)){
      if(workspace.startsWith(key+'/'))delete reviewState.workspaces[workspace];
    }
  }
  alternateImportRevision++;
  reviewState.source=key;
  reviewDraft=null;
  resetPenControls();
}
function reviewKey(){
  return reviewState.source==='ink'?'ink':reviewState.source+'/'+letters();
}
function reviewWorkspace(){
  return reviewState.workspaces[reviewKey()]??={selected:'H',edits:{}};
}
function resetPenControls(){
  $('pressure').value=50;
  $('symmetric').checked=true;
  $('crossing').checked=false;
}
function activeRecord(edit){
  return edit?.locked??edit?.accepted;
}
function contextLetter(ch){
  return typeof ch==='string'&&ch.length===1&&(alphabet+lowercase).includes(ch);
}
function sameOutline(left,right){
  if(!left||!right||left.length!==right.length)return false;
  for(let i=4;i<left.length;i++)if(left[i]!==right[i])return false;
  return true;
}
function contextRecords(ch,workspace=reviewWorkspace()){
  return workspace.context?.forms[ch]??[];
}
function contextFormError(ch,record,primary=false){
  if(!contextLetter(ch))return 'Alternates are available for A–Z, Æ, Ø, Å and their lowercase letters.';
  const saved=contextRecords(ch);
  if(sameOutline(face.records.get(ch),record))return 'This outline matches the current drawing.';
  if(saved.some(form=>sameOutline(form,record)))return 'This alternate is already saved.';
  if(!primary&&saved.length>=contextFormLimit)return 'Remove an alternate before keeping another for '+ch+'.';
  const credit=primary?(reviewWorkspace().edits[ch]?.accepted?.length??0):0;
  if(record.length>remainingProjectDrawingWords()+credit)return 'The project has too much drawing data. Remove a saved alternate before adding another.';
  return '';
}
function keepContextForm(ch,record){
  const error=contextFormError(ch,record);
  if(error)throw Error(error);
  const context=reviewWorkspace().context??={enabled:true,forms:{}};
  (context.forms[ch]??=[]).push(Array.from(record));
}
async function importAlternate(file,direct=false){
  if(!file||!reviewState.active||!face)return;
  const ch=reviewSelection(), key=reviewKey(), base=face.records.get(ch);
  if(!contextLetter(ch))return;
  const ticket=++alternateImportRevision, previous=reviewDraft;
  const current=()=>ticket===alternateImportRevision&&reviewState.active&&reviewKey()===key&&
    reviewSelection()===ch&&face?.records.get(ch)===base&&reviewDraft===previous;
  if(!file.size||file.size>imageLimit)return notify('Choose an alternate image smaller than 12 MB.');
  if(!letteringImageType.test(file.type))return notify('Choose a PNG, JPEG, WebP or SVG image.');
  if(direct&&file.size>240000)return notify("Choose a plain SVG up to 240 KB.");
  const url=direct?null:URL.createObjectURL(file);
  try{
    const image=direct?await file.text():await readImage(url);
    if(!current())return;
    const record=direct?fitOutline(image,base):traceAlternate(image.dark,image.w,fixed?128:+$('threshold').value,base);
    previewAlternate(record,direct);
  }catch(error){if(current())notify(error.message)}
  finally{if(url)URL.revokeObjectURL(url)}
}
function previewAlternate(record,direct,drawing){
  const ch=reviewSelection(),base=face.records.get(ch);
  const primary=direct&&base[3]&&!reviewWorkspace().edits[ch]?.locked;
  const error=contextFormError(ch,record,primary);
  if(error)throw Error(error);
  reviewDraft={key:reviewKey(),record,base,glyph:unpack(record).get(ch),imported:true,direct,drawing};
  if(drawing)$('drawDialog').close();
  renderReview();
  if(view==='source')changeView('type');
  else paint();
  $(primary?'reviewAccept':'reviewKeepAlternate').focus();
}
function clearEmptyContext(workspace){
  if(!workspace.context.enabled&&!Object.keys(workspace.context.forms).length)delete workspace.context;
}
function resolveContext(workspace,records){
  if(!workspace.context?.enabled)return;
  const forms=new Map(), active=[];
  for(const [ch,base] of records){
    const distinct=contextRecords(ch,workspace).filter(record=>!sameOutline(record,base));
    if(!distinct.length)continue;
    forms.set(ch,distinct.map(record=>unpack(record).get(ch)));
    active.push(...distinct);
  }
  if(active.length)return {forms,packet:packRecords(active)};
}
function packRecords(records){
  const packet=new Int32Array(records.reduce((sum,record)=>sum+record.length,0));
  let offset=0;
  for(const record of records){
    packet.set(record,offset);
    offset+=record.length;
  }
  return packet;
}
function resolveFace(base){
  baseFace=base;
  if(!base){reviewDraft=null;return null}
  const workspace=reviewWorkspace(), {edits}=workspace;
  const records=new Map();
  for(let i=0;i<base.packet.length;){
    const end=i+4+base.packet[i+2]*3;
    records.set(String.fromCodePoint(base.packet[i]),base.packet.subarray(i,end));
    i=end;
  }
  base.records=records;
  const active=new Map();
  let changed=false;
  for(const [ch,record] of records){
    const edit=edits[ch];
    const replacement=record[3]?activeRecord(edit):edit?.locked;
    active.set(ch,replacement??record);
    changed||=!!replacement;
  }
  const context=resolveContext(workspace,active);
  if(!changed)return context?{...base,context}:base;
  const packet=packRecords([...active.values()]);
  return {packet,glyphs:unpack(packet),records:active,context};
}
function reviewSelection(){
  const workspace=reviewWorkspace();
  const ch=workspace.selected;
  if(face?.glyphs.has(ch))return ch;
  return face?.glyphs.has('H')?'H':face?.glyphs.keys().next().value;
}
function glyphForPreview(ch,live,form){
  if(live&&reviewState.active&&reviewDraft?.glyph.char===ch)return reviewDraft.glyph;
  if(live&&reviewState.active&&reviewDraft?.guide?.open&&reviewDraft.guide.glyphs.has(ch))return reviewDraft.guide.glyphs.get(ch);
  if(form)return face.context.forms.get(ch)[form-1];
  return face.glyphs.get(ch);
}
function resetGlyphBrowser(){
  $('glyphSearch').value='';
  const selected=reviewState.active?reviewSelection():null;
  $('glyphCategory').selectedIndex=selected?latinCategory(selected):0;
}
function inkFamily(latin,revised){
  return 'Fontur Ink'+(latin?' Latin':'')+(revised?' Workshop':'');
}
function updateInkName(){
  if(!fixed)return;
  const revised=Object.entries(reviewWorkspace().edits).some(([ch,edit])=>edit.accepted&&face?.glyphs.has(ch));
  $('family').value=inkFamily(fullLatin,revised);
  $('inkAbout').textContent=revised?'Workshop copy with your accepted revisions.':
    fullLatin?'Latin edition with 5 source drawings and 343 designed glyphs.':
    'A finished typeface with 5 source drawings and 41 individually designed glyphs.';
}
function drawReviewGlyph(g,width,left,[top,bottom]){
  return '<svg viewBox="-25 '+top+' '+(width+50)+' '+(bottom-top)+'" aria-hidden="true">'+
    '<path d="M-25 0H'+(width+25)+'M-25 720H'+(width+25)+'" class="review-guides"/>'+
    '<path fill="currentColor" d="'+g.d+'" transform="translate('+left+' 0)"/></svg>';
}
function contextExample(ch){
  return ch.repeat(contextRecords(ch).length+1);
}
function renderContextReview(ch,proposed){
  const saved=contextRecords(ch);
  $('reviewKeepAlternate').hidden=!proposed||!contextLetter(ch)||
    (canAcceptOutline(ch)&&saved.length>=contextFormLimit);
  $('reviewAlternates').hidden=!saved.length;
  if(!saved.length)return;
  const current=face.records.get(ch);
  const label=contextExample(ch);
  const proof=layout(false,label);
  const [top,bottom]=drawingRange(proof.items.map(({g})=>g),-190,890);
  $('contextExample').innerHTML='<svg viewBox="-25 '+top+' '+(proof.width+50)+' '+(bottom-top)+'" role="img" aria-label="'+
    label+'">'+paths(proof)+'</svg>';
  $('contextExampleLabel').textContent=face.context?.forms.has(ch)?'In context · '+label:'Base drawing · '+label;
  $('contextFormCount').textContent=saved.length+' of '+contextFormLimit+' saved';
  $('contextForms').replaceChildren(...saved.map((record,i)=>{
    const item=document.createElement('li');
    const glyph=unpack(record).get(ch);
    item.innerHTML=drawReviewGlyph(glyph,glyph.advance,0,drawingRange([glyph],-190,890))+
      '<span>Alternate '+(i+1)+'</span><span class="sub">'+
      (sameOutline(current,record)?'Matches current':glyph.advance+' units')+'</span>';
    const remove=document.createElement('button');
    remove.type='button';
    remove.className='plain';
    remove.textContent='Remove';
    remove.setAttribute('aria-label','Remove alternate '+(i+1)+' for '+ch);
    remove.onclick=()=>{
      const workspace=reviewWorkspace();
      saved.splice(i,1);
      if(!saved.length)delete workspace.context.forms[ch];
      clearEmptyContext(workspace);
      refreshReview();
      const buttons=$('contextForms').querySelectorAll('button');
      (buttons[Math.min(i,buttons.length-1)]??$('reviewLock')).focus();
    };
    item.append(remove);
    return item;
  }));
}
function canAcceptOutline(ch){
  return reviewDraft?.direct&&reviewDraft.key===reviewKey()&&reviewDraft.glyph.char===ch&&
    face?.glyphs.get(ch)?.made&&!reviewWorkspace().edits[ch]?.locked;
}
function renderReview(){
  const open=reviewState.active&&!!face;
  $('contextEnabled').checked=!!reviewWorkspace().context?.enabled;
  $('contextEnabled').disabled=!face;
  $('reviewToggle').disabled=!face;
  $('reviewToggle').setAttribute('aria-pressed',String(open));
  $('reviewToggle').textContent=open?'Finish review':fullLatin?'Review glyphs':'Review letters';
  $('glyphHint').textContent=open?'Select a glyph to review it':'Click a glyph to type it';
  $('reviewPanel').hidden=!open;
  if(!open)return;
  if(reviewDraft?.guide&&!guideValid(reviewDraft.guide))reviewDraft=null;
  const ch=reviewSelection(), g=face.glyphs.get(ch), edit=reviewWorkspace().edits[ch];
  const proposed=reviewDraft?.glyph;
  showStructure();
  const imported=!!reviewDraft?.imported, drawn=!!reviewDraft?.drawing;
  const locked=!!edit?.locked, revised=!!edit?.accepted;
  $('reviewHeading').textContent='Review '+(ch===softHyphen?'soft hyphen':ch);
  $('reviewStatus').textContent=[g.made?(fixed?'Designed glyph':'Constructed'):'Protected source',
    revised?'Revised':'',locked?'Locked':''].filter(Boolean).join(' · ');
  $('reviewLock').setAttribute('aria-pressed',String(locked));
  $('reviewLock').textContent=locked?'Unlock drawing':'Lock drawing';
  const width=Math.max(g.advance,proposed?.advance??0);
  const range=fullLatin?drawingRange(proposed?[g,proposed]:[g],-210,920):[-190,890];
  $('reviewCurrent').innerHTML=drawReviewGlyph(g,width,(width-g.advance)/2,range);
  $('reviewCurrentCaption').textContent='Current · '+g.advance+' units';
  $('reviewProposedFigure').hidden=!proposed;
  $('reviewProposed').innerHTML=proposed?drawReviewGlyph(proposed,width,(width-proposed.advance)/2,range):'';
  if(proposed)$('reviewProposedCaption').textContent=(drawn?'Drawn':imported?'Imported':'Proposed')+' · '+proposed.advance+' units';
  $('reviewKinds').hidden=!g.made||locked;
  $('reviewDraw').textContent=drawn?'Edit drawing':'Draw by hand';
  $('reviewDraw').hidden=$('reviewOutline').hidden=$('reviewImportAlternate').hidden=!contextLetter(ch);
  for(const button of proposalButtons()){
    button.hidden=button.dataset.proposal==='Pen'&&!['A','H','V'].includes(ch);
    button.setAttribute('aria-pressed',String(button.dataset.proposal===reviewDraft?.options?.kind));
  }
  $('reviewPen').hidden=reviewDraft?.options?.kind!=='Pen';
  document.querySelector('output[for=pressure]').textContent=$('pressure').value+'%';
  const acceptOutline=canAcceptOutline(ch);
  $('reviewAccept').hidden=!proposed||(imported&&!acceptOutline);
  $('reviewDiscard').hidden=!proposed;
  $('reviewKeepAlternate').classList.toggle('primary',imported);
  $('reviewRevert').hidden=!revised||locked||!!proposed;
  $('reviewNote').textContent=acceptOutline&&contextRecords(ch).length>=contextFormLimit?
    'Accept to replace the current drawing and keep all saved alternates.':
    drawn?(acceptOutline?'Check the fit, then accept the drawing or keep it as an alternate.':
      'The current drawing is protected. Keep your drawing as an alternate.'):
    acceptOutline?'Check the fit, then accept the imported drawing or keep it as an alternate.':
    imported?'Check the fit, then keep the imported drawing as an alternate.':
    locked?'The outline and advance stay fixed as family settings change.':
    !g.made?(contextLetter(ch)?'The source drawing is protected. Draw or import an alternate.':
      'This drawing comes from the source and is protected from proposals.'):
    proposed?((proposed.advance!==g.advance?'Advance changes by '+(proposed.advance-g.advance)+' units. ':'')+
      'Exports use the current drawing until you accept.'):
    'Wide may increase the advance and change spacing.';
  renderContextReview(ch,proposed);
  try{renderGuide()}catch(error){notify(error.message)}
  for(const button of document.querySelectorAll('[data-proof]')){
    button.hidden=button.hasAttribute('data-latin')&&!fullLatin;
    button.disabled=[...button.dataset.proof].some(c=>!face.glyphs.has(c));
  }
  updateReviewWord();
}
function updateReviewWord(){
  if($('reviewPanel').hidden)return;
  const ch=reviewSelection();
  if(!ch)return;
  const contains=ch===softHyphen?previewText()===ch:previewText().includes(ch);
  $('reviewShow').hidden=contains;
  $('reviewShow').textContent='Show '+(ch===softHyphen?'soft hyphen':ch);
  if(reviewDraft?.guide?.open){
    const visible=[...new Set(previewText())].filter(c=>reviewDraft.guide.changes.has(c));
    $('reviewWord').textContent=visible.length?'Previewing group changes for '+visible.join(', ')+'.':
      'Type a letter from the group to preview its changes.';
    return;
  }
  const label=reviewDraft?.drawing?'Preview shows your drawing.':canAcceptOutline(ch)?'Preview shows the imported outline.':
    reviewDraft?.imported?'Preview shows the imported alternate.':'Preview shows the proposal.';
  $('reviewWord').textContent=contains?(reviewDraft?label:''):
    (ch===softHyphen?'The soft hyphen':ch)+' is absent from the preview.';
}
function updateReviewDraft(kind){
  reviewDraft=null;
  const ch=reviewSelection(), record=baseFace?.records.get(ch);
  if(!record?.[3]||reviewWorkspace().edits[ch]?.locked)return;
  const options={kind,pressure:+$('pressure').value,symmetric:$('symmetric').checked,crossing:$('crossing').checked};
  try{
    const proposal=proposeGlyph(record,options);
    reviewDraft={key:reviewKey(),options,record:proposal,glyph:unpack(proposal).get(ch)};
  }catch(e){notify(e.message)}
}
function reconcileReview(sourceChanged){
  if(!reviewState.active||!face)return;
  const workspace=reviewWorkspace(), ch=reviewSelection();
  if(!fullLatin&&(sourceChanged||ch!==workspace.selected))showSigns=signs.includes(ch);
  if(reviewDraft){
    if(reviewDraft.key!==reviewKey()||reviewDraft.glyph.char!==ch)reviewDraft=null;
    else if(!reviewDraft.imported)updateReviewDraft(reviewDraft.options.kind);
    else if(!sameRecord(reviewDraft.base,face.records.get(ch))){
      reviewDraft=null;
      notify('Import the alternate again to fit the new drawing.');
    }
  }
}
function refreshReview(){
  face=resolveFace(baseFace);
  updateInkName();
  showGlyphs();
  paint();
}
function setReview(active){
  alternateImportRevision++;
  reviewState.active=active;
  reviewDraft=null;
  if(active){
    if(fullLatin)resetGlyphBrowser();
    else showSigns=signs.includes(reviewSelection());
    if(view==='source')changeView('type');
  }
  showGlyphs();
  paint();
}
function selectReviewGlyph(ch){
  if(ch!==reviewSelection()){
    alternateImportRevision++;
    reviewDraft=null;
    resetPenControls();
  }
  reviewWorkspace().selected=ch;
  for(const button of $('glyphs').children){
    button.setAttribute('aria-pressed',String(button.dataset.char===ch));
  }
  renderReview();
  paint();
}
function beginReview(){
  beginDrawing();
  $('guidePreview').onclick=()=>useGuide(false);
  $('guideAccept').onclick=()=>useGuide(true);
  $('reviewOutline').onclick=()=>$('outlineFile').click();
  $('outlineFile').onchange=()=>{
    const file=$('outlineFile').files[0];
    $('outlineFile').value='';
    importAlternate(file,true);
  };
  $('reviewImportAlternate').onclick=()=>{
    const ch=reviewSelection();
    if(contextRecords(ch).length>=contextFormLimit)return notify('Remove an alternate before keeping another for '+ch+'.');
    $('alternateFile').click();
  };
  $('alternateFile').onchange=()=>{
    const file=$('alternateFile').files[0];
    $('alternateFile').value='';
    importAlternate(file);
  };
  $('contextEnabled').onchange=()=>{
    const workspace=reviewWorkspace();
    const context=workspace.context??={enabled:false,forms:{}};
    context.enabled=$('contextEnabled').checked;
    clearEmptyContext(workspace);
    refreshReview();
  };
  $('reviewToggle').onclick=()=>{
    setReview(!reviewState.active);
    if(reviewState.active)$('reviewHeading').focus();
  };
  for(const button of proposalButtons())button.onclick=()=>{
    const kind=button.dataset.proposal;
    if(kind==='Pen'&&reviewDraft?.options?.kind!=='Pen'){
      const accepted=reviewWorkspace().edits[reviewSelection()]?.options;
      if(accepted?.kind==='Pen'){
        $('pressure').value=accepted.pressure;
        $('symmetric').checked=accepted.symmetric;
        $('crossing').checked=accepted.crossing;
      }else resetPenControls();
    }
    updateReviewDraft(kind);
    renderReview();
    if(view==='source')changeView('type');
    else paint();
  };
  const adjustPen=()=>{
    updateReviewDraft('Pen');
    renderReview();
    paint();
  };
  $('pressure').oninput=adjustPen;
  $('symmetric').onchange=$('crossing').onchange=adjustPen;
  for(const button of document.querySelectorAll('[data-proof]'))button.onclick=()=>{
    $('text').value=button.dataset.proof;
    changeView('type');
  };
  $('reviewShow').onclick=()=>{
    $('text').value=reviewSelection();
    changeView('type');
    $('text').focus();
  };
  $('reviewLock').onclick=()=>{
    const ch=reviewSelection(), edits=reviewWorkspace().edits;
    const edit=edits[ch];
    if(edit?.locked){
      delete edit.locked;
      delete edit.trace;
      if(!edit.accepted&&!edit.discarded)delete edits[ch];
    }else{
      if(contextRecords(ch).some(form=>sameOutline(form,face.records.get(ch)))){
        notify('Remove the alternate that matches this drawing before locking it.');
        return;
      }
      const next=edits[ch]??={};
      next.locked=Array.from(next.accepted??baseFace.records.get(ch));
      if(!fixed&&!next.locked[3])next.trace=baseFace.trace;
    }
    reviewDraft=null;
    refreshReview();
  };
  $('reviewAccept').onclick=()=>{
    if(!reviewDraft||reviewDraft.guide?.open)return;
    const ch=reviewDraft.glyph.char;
    const outline=canAcceptOutline(reviewSelection());
    if(!outline&&!reviewDraft.options)return;
    if(contextRecords(ch).some(form=>sameOutline(form,reviewDraft.record))){
      notify('Remove the matching alternate before accepting this drawing.');
      return;
    }
    const edit=reviewWorkspace().edits[ch]??={};
    edit.accepted=Array.from(reviewDraft.record);
    if(outline)edit.accepted[3]=1;
    edit.options=outline?{kind:'Outline'}:reviewDraft.options;
    reviewDraft=null;
    refreshReview();
    $('reviewLock').focus();
  };
  $('reviewKeepAlternate').onclick=()=>{
    if(!reviewDraft||reviewDraft.guide?.open)return;
    try{
      keepContextForm(reviewDraft.glyph.char,reviewDraft.record);
      reviewDraft=null;
      refreshReview();
      $('alternatesHeading').focus();
    }catch(error){notify(error.message)}
  };
  $('reviewDiscard').onclick=()=>{
    if(!reviewDraft)return;
    const {glyph,options,drawing}=reviewDraft;
    if(options&&!reviewDraft.guide?.open){
      const edit=reviewWorkspace().edits[glyph.char]??={};
      edit.discarded=options;
    }
    reviewDraft=null;
    renderReview();
    paint();
    if(!options)$(drawing?'reviewDraw':'reviewImportAlternate').focus();
    for(const button of proposalButtons())if(button.dataset.proposal===options?.kind)button.focus();
  };
  $('reviewRevert').onclick=()=>{
    const edits=reviewWorkspace().edits, ch=reviewSelection(), edit=edits[ch];
    delete edit.accepted;
    delete edit.options;
    if(!edit.discarded)delete edits[ch];
    refreshReview();
    $('reviewLock').focus();
  };
}

// The host removes protected work before asking Blood to rank or fit.
// Saved alternates count even when contextual substitution is off.
function guideAvailable(){
  const workspace=reviewWorkspace(), codes=[];
  for(const [ch,record] of face.records){
    if(record[3]&&!activeRecord(workspace.edits[ch])&&!contextRecords(ch,workspace).length){
      codes.push(ch.codePointAt(0));
    }
  }
  return Uint32Array.from(codes);
}
function guidePlan(codes){
  const draft=reviewDraft, ch=draft.glyph.char;
  if(!/^[a-z]$/.test(ch)||!codes.includes(ch.codePointAt(0))||
     !(canAcceptOutline(ch)||['Narrow','Wide'].includes(draft.options?.kind)))return;
  const related=relatedDrawings(face.packet,draft.record,codes);
  if(!related.length)return;
  const primary=Int32Array.from(draft.record);
  primary[3]=1;
  const changes=new Map([[ch,primary]]);
  for(let i=0;i<related.length;){
    const end=i+4+related[i+2]*3;
    changes.set(String.fromCodePoint(related[i]),related.subarray(i,end));
    i=end;
  }
  return {key:reviewKey(),source:face.packet.slice(),codes,draft:draft.record.slice(),
    changes,glyphs:unpack(related),open:false};
}
function guideValid(plan){
  return fullLatin&&reviewState.active&&plan.key===reviewKey()&&reviewDraft?.key===plan.key&&
    reviewDraft.glyph.char===reviewSelection()&&sameRecord(plan.draft,reviewDraft.record)&&
    sameRecord(plan.source,face.packet)&&sameRecord(plan.codes,guideAvailable())&&
    sameRecord(plan.source,packRecords([...face.records.values()]));
}
function renderGuide(){
  $('guideSuggestion').hidden=$('guidePreview').hidden=$('guideChanges').hidden=true;
  $('guidePairs').replaceChildren();
  if(!fullLatin)return;
  const codes=guideAvailable();
  if(!reviewDraft){
    const ch=nextDrawing(codes);
    if(!ch)return;
    $('guideNext').textContent='Draw '+ch+' next';
    $('guideNext').onclick=()=>{
      selectReviewGlyph(ch);
      resetGlyphBrowser();
      showGlyphs();
      $('reviewOutline').focus();
    };
    const feature=({n:'Its stem and shoulder set the width of related arches.',
      o:'Its curves guide the proportions of other bowls.',
      v:'Its opening guides the spread of other diagonals.'})[ch]??'Refine this generated lowercase drawing.';
    $('guideReason').textContent=feature+' Draw by hand, import an SVG outline or try Wide or Narrow.';
    $('guideSuggestion').hidden=false;
    return;
  }
  const plan=reviewDraft.guide??=guidePlan(codes);
  if(!plan)return;
  if(!plan.open){
    $('guidePreview').textContent='Preview '+plan.glyphs.size+' related';
    $('guidePreview').hidden=false;
    return;
  }
  $('reviewAccept').hidden=$('reviewKeepAlternate').hidden=true;
  $('reviewNote').textContent='The live preview includes the related drawings. Discard cancels the entire group.';
  $('guideChanges').hidden=false;
  $('guideSummary').textContent='Compare the proposed drawings. Accepting saves these drawings together with '+reviewSelection()+'.';
  $('guideAccept').textContent='Accept all '+plan.changes.size+' drawings';
  for(const [ch,proposed] of plan.glyphs){
    const current=face.glyphs.get(ch), width=Math.max(current.advance,proposed.advance);
    const range=drawingRange([current,proposed],-210,920);
    const image=(g,label)=>'<span>'+drawReviewGlyph(g,width,(width-g.advance)/2,range)+label+'</span>';
    const card=document.createElement('figure');
    card.dataset.related=ch;
    card.innerHTML='<figcaption></figcaption><div>'+image(current,'Current')+image(proposed,'Proposed')+'</div>';
    card.firstChild.textContent=ch;
    $('guidePairs').append(card);
  }
}
function useGuide(accept){
  const plan=reviewDraft?.guide;
  if(!plan||plan.open!==accept)return;
  if(!guideValid(plan)){
    reviewDraft=null;
    refreshReview();
    notify('The drawings changed. Start a new proposal.');
    return;
  }
  if(!accept){
    alternateImportRevision++;
    plan.open=true;
    renderReview();
    paint();
    $('guideHeading').focus();
    return;
  }
  // Prepare all decisions off the workspace. A failed validation leaves
  // both the saved face and every previous review decision untouched.
  const workspace=reviewWorkspace(), edits={...workspace.edits};
  let remaining=remainingProjectDrawingWords(), words=face.packet.length;
  try{
    for(const [ch,record] of plan.changes){
      if(!plan.codes.includes(ch.codePointAt(0))||contextRecords(ch).length||activeRecord(edits[ch])){
        throw Error('A drawing in this group is protected.');
      }
      const accepted=Array.from(record);
      checkRecord(accepted,ch,true,3);
      remaining-=accepted.length;
      words+=accepted.length-face.records.get(ch).length;
      edits[ch]={...edits[ch],accepted,options:{kind:'Outline'}};
    }
    if(remaining<0||words>1200000)throw Error('This group exceeds the project drawing limit. Discard it and try a smaller change.');
  }catch(error){notify(error.message);return}
  workspace.edits=edits;
  reviewDraft=null;
  refreshReview();
  $('reviewHeading').focus();
}
