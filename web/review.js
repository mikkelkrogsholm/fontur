// Records in the session are plain arrays so accepted and locked drawings can
// round-trip independently of the current family settings.
const reviewState={active:false,source:null,workspaces:{}};
let baseFace, reviewDraft;
const proposalButtons=()=>document.querySelectorAll('[data-proposal]');
function reviewSource(key, fresh=false){
  if(fresh){
    for(const workspace of Object.keys(reviewState.workspaces)){
      if(workspace.startsWith(key+'/'))delete reviewState.workspaces[workspace];
    }
  }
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
function resolveFace(base){
  baseFace=base;
  if(!base){reviewDraft=null;return null}
  const {edits}=reviewWorkspace();
  const records=new Map();
  let changed=false;
  for(let i=0;i<base.packet.length;){
    const end=i+4+base.packet[i+2]*3;
    const ch=String.fromCodePoint(base.packet[i]);
    const edit=edits[ch];
    const replacement=base.packet[i+3]?activeRecord(edit):edit?.locked;
    records.set(ch,base.packet.subarray(i,end));
    if(replacement)changed=true;
    i=end;
  }
  base.records=records;
  if(!changed)return base;
  const active=Array.from(records,([ch,record])=>{
    const edit=edits[ch];
    return (record[3]?activeRecord(edit):edit?.locked)??record;
  });
  const packet=new Int32Array(active.reduce((sum,record)=>sum+record.length,0));
  let offset=0;
  for(const record of active){
    packet.set(record,offset);
    offset+=record.length;
  }
  return {packet,glyphs:unpack(packet)};
}
function reviewSelection(){
  const workspace=reviewWorkspace();
  const ch=workspace.selected;
  if(face?.glyphs.has(ch))return ch;
  return face?.glyphs.has('H')?'H':face?.glyphs.keys().next().value;
}
function glyphForPreview(ch,live){
  return (live&&reviewState.active&&reviewDraft?.glyph.char===ch?reviewDraft.glyph:face.glyphs.get(ch));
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
function renderReview(){
  const open=reviewState.active&&!!face;
  $('reviewToggle').disabled=!face;
  $('reviewToggle').setAttribute('aria-pressed',String(open));
  $('reviewToggle').textContent=open?'Finish review':fullLatin?'Review glyphs':'Review letters';
  $('glyphHint').textContent=open?'Select a glyph to review it':'Click a glyph to type it';
  $('reviewPanel').hidden=!open;
  if(!open)return;
  const ch=reviewSelection(), g=face.glyphs.get(ch), edit=reviewWorkspace().edits[ch];
  const proposed=reviewDraft?.glyph;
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
  if(proposed)$('reviewProposedCaption').textContent='Proposed · '+proposed.advance+' units';
  $('reviewKinds').hidden=!g.made||locked;
  for(const button of proposalButtons()){
    button.hidden=button.dataset.proposal==='Pen'&&!['A','H','V'].includes(ch);
    button.setAttribute('aria-pressed',String(button.dataset.proposal===reviewDraft?.options.kind));
  }
  $('reviewPen').hidden=reviewDraft?.options.kind!=='Pen';
  document.querySelector('output[for=pressure]').textContent=$('pressure').value+'%';
  $('reviewAccept').hidden=$('reviewDiscard').hidden=!proposed;
  $('reviewRevert').hidden=!revised||locked||!!proposed;
  $('reviewNote').textContent=locked?'The outline and advance stay fixed as family settings change.':
    !g.made?'This drawing comes from the source and is protected from proposals.':
    proposed?((proposed.advance!==g.advance?'Advance changes by '+(proposed.advance-g.advance)+' units. ':'')+
      'Exports use the current drawing until you accept.'):
    'Wide may increase the advance and change spacing.';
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
  $('reviewWord').textContent=contains?(reviewDraft?'Preview shows the proposal.':''):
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
    if(reviewDraft.key===reviewKey()&&reviewDraft.glyph.char===ch)updateReviewDraft(reviewDraft.options.kind);
    else reviewDraft=null;
  }
}
function refreshReview(){
  face=resolveFace(baseFace);
  updateInkName();
  showGlyphs();
  paint();
}
function setReview(active){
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
  $('reviewToggle').onclick=()=>{
    setReview(!reviewState.active);
    if(reviewState.active)$('reviewHeading').focus();
  };
  for(const button of proposalButtons())button.onclick=()=>{
    const kind=button.dataset.proposal;
    if(kind==='Pen'&&reviewDraft?.options.kind!=='Pen'){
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
    const edit=edits[ch]??={};
    if(edit.locked){
      delete edit.locked;
      delete edit.trace;
      if(!edit.accepted&&!edit.discarded)delete edits[ch];
    }else{
      edit.locked=Array.from(edit.accepted??baseFace.records.get(ch));
      if(!fixed&&!edit.locked[3])edit.trace=baseFace.trace;
    }
    reviewDraft=null;
    refreshReview();
  };
  $('reviewAccept').onclick=()=>{
    if(!reviewDraft)return;
    const ch=reviewDraft.glyph.char;
    const edit=reviewWorkspace().edits[ch]??={};
    edit.accepted=Array.from(reviewDraft.record);
    edit.options=reviewDraft.options;
    reviewDraft=null;
    refreshReview();
    $('reviewLock').focus();
  };
  $('reviewDiscard').onclick=()=>{
    if(!reviewDraft)return;
    const ch=reviewDraft.glyph.char;
    const edit=reviewWorkspace().edits[ch]??={};
    edit.discarded=reviewDraft.options;
    const {kind}=reviewDraft.options;
    reviewDraft=null;
    renderReview();
    paint();
    for(const button of proposalButtons())if(button.dataset.proposal===kind)button.focus();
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
