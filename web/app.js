const $ = id=>document.getElementById(id);
const icons={
  folder:'M3 19V5h7l2 3h9v4M3 19l3-8h16l-3 8Z',
  vector:'M3 14C3 7 11 4 17 4M2 14h4v4H2ZM17 2h4v4h-4ZM10 10l10 4-5 2-2 5Z',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  type:'M4 8V4h16v4M12 4v16m-4 0h8',
  nodes:'M4 4h5v5H4ZM15 15h5v5h-5ZM2 20v-3m18-15h-3M6 9v9m3-12h9M6 9c0 5 4 9 9 9',
  photo:'M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M16 8h.1',
  close:'M6 6l12 12M6 18 18 6',
  reset:'M3 5v6h6M3 11a9 9 0 1 1 3 8',
  help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 1 1 4.5 2.6C12 12.5 12 13 12 14m0 3h.1',
  chip:'M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3'
};
document.querySelectorAll('[data-icon]').forEach(i=>{
  i.setAttribute('aria-hidden','true');
  i.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i.dataset.icon]+'"/></svg>';
});
let source, custom, face, preview, pending, toastTimer, revision=0, settingsFrame, view='type', fixed=false;
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ';
const signs='0123456789.,:-!?@';
const groups=[['danish',64,'ÆØÅ'],['digits',128,'0123456789'],['marks',256,'.,:-!?@']];
let showSigns=false;
const recipes='FELIH';
const buttons=Array.from(recipes, (ch,i)=>{
  const btn=document.createElement('button');
  btn.textContent=ch;
  btn.setAttribute('aria-label','Construct '+ch);
  btn.setAttribute('aria-pressed',String(i===0));
  btn.onclick=()=>{
    btn.setAttribute('aria-pressed',String(btn.getAttribute('aria-pressed')!=='true'));
    if(view==='source') changeView('type');
    refresh();
  };
  $('recipes').append(btn);
  return btn;
});
const ranges=['width','arm','level','space','threshold'];
const switches=['invert','extend',...groups.map(([id])=>id)];
const customFields=['labels','text',...ranges];
const presets=new Map([['display','0'],['slab','1'],['relay','2'],['ink','ink']]);
const restoredPresets=new Map();
const normalizedLabels=value=>value.normalize('NFC').replace(/\s/g,'').toUpperCase();
const letters=()=>normalizedLabels($('labels').value);
const labelPattern=/^[A-ZÆØÅ0-9-]+$/;
const allowed=/^[A-ZÆØÅ0-9 .,:!?@-]*$/;
function notify(msg){
  clearTimeout(toastTimer);
  $('toast').textContent=msg;
  $('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,4200);
}
function report(text=''){
  $('message').textContent=text;
  $('message').hidden=!text;
}
function download(bytes,type,name){
  const href=URL.createObjectURL(new Blob([bytes],{type}));
  const link=document.createElement('a');
  link.href=href;
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
}
function resetSettings(){
  for(const key of ranges) $(key).value=$(key).defaultValue;
  $('invert').checked=false;
  $('extend').checked=true;
  for(const [id] of groups)$(id).checked=true;
  showSigns=false;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0)));
}
async function readImage(url){
  const img=new Image();
  img.src=url;
  try { await img.decode() } catch {throw Error('Could not decode this image. Try a PNG, JPEG, WebP or SVG.')}
  const w=img.naturalWidth,h=img.naturalHeight;
  if(!w||!h||w*h>40000000) throw Error('Try an image below 40 megapixels.');
  const ratio=Math.min(4096/w,1200/h,Math.max(1,400/h));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(w*ratio));
  canvas.height=Math.max(1,Math.round(h*ratio));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const dark=new Uint8Array(rgba.length/4),light=new Uint8Array(dark.length);
  for(let i=0;i<dark.length;i++){
    const p=4*i;
    const value=(54*rgba[p]+183*rgba[p+1]+19*rgba[p+2])/256;
    light[i]=Math.round(value*rgba[p+3]/255);
    dark[i]=rgba[p+3]-light[i];
  }
  return {url,w:canvas.width,dark,light};
}
function setFixed(active){
  fixed=active;
  for(const id of ['sourceControls','buildControls','spacingControls','reset','familyHint'])$(id).hidden=active;
  document.querySelector('[data-view="source"]').hidden=active;
  $('inkAbout').hidden=!active;
  $('styleHeading').textContent=active?'Typeface':'Source lettering';
  $('suppliedLegend').textContent=active?'Source drawing':'Source';
  $('madeLegend').textContent=active?'Designed glyph':'Constructed';
  $('family').readOnly=active;
}
function captureSettings(){
  return {
    values:customFields.map(id=>$(id).value),
    checks:switches.map(id=>$(id).checked),
    recipes:buttons.map(b=>b.getAttribute('aria-pressed')),
    view,showSigns
  };
}
function applySettings(settings){
  customFields.forEach((id,i)=>$(id).value=settings.values[i]);
  switches.forEach((id,i)=>$(id).checked=settings.checks[i]);
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',settings.recipes[i]));
  showSigns=settings.showSigns;
}
function saveCustomSettings(){
  if(!fixed&&custom&&source===custom.image)custom.settings=captureSettings();
}
function captureWorkshop(){
  return JSON.parse(JSON.stringify({
    source:fixed?'ink':reviewState.source,
    image:reviewState.source==='custom'?{url:custom.image.url,name:custom.name}:null,
    settings:captureSettings(),
    guides:$('guides').checked,
    family:$('family').value,
    review:reviewState
  }));
}
function loadInk(linkedText,workshop){
  ++revision;
  saveCustomSettings();
  const text=$('text').value;
  const keepPreview=(fixed||source&&source!==custom?.image)&&allowed.test(text.normalize('NFC').toUpperCase());
  $('text').value=linkedText??(keepPreview?text:'FONTUR');
  $('style').value='ink';
  $('family').value='Fontur Ink';
  setFixed(true);
  reviewSource('ink');
  if(workshop)applyWorkshop(workshop);
  const packet=Int32Array.from(inkPacket);
  face=resolveFace({packet,glyphs:unpack(packet)});
  if(!workshop)showSigns=reviewState.active&&signs.includes(reviewSelection());
  updateInkName();
  $('export').disabled=$('saveProject').disabled=false;
  showGlyphs();
  changeView(workshop?.settings.view??'type');
}
async function load(url,index,name,{linkedText,restore}={}){
  const ticket=++revision;
  let next;
  try {next=(restore?custom.image:restoredPresets.get(index))??await readImage(url)}
  catch(e){if(ticket===revision)notify(e.message);return}
  if(ticket!==revision)return;
  activateImage(next,index,name,{linkedText,restore});
}
function activateImage(next,index,name,{linkedText,restore,workshop}={}){
  const {url}=next;
  const user=index==='custom';
  const keepPreview=!user&&(fixed||source&&source!==custom?.image)&&allowed.test($('text').value.normalize('NFC').toUpperCase());
  saveCustomSettings();
  source=next;
  setFixed(false);
  if(user){
    custom={image:next,name};
    const option=$('style').lastElementChild;
    option.textContent=name;option.hidden=false;
  }
  $('style').value=index;
  $('raw').src=$('sample').src=url;
  $('labels').value=user?'':'KONTUR';
  if(linkedText!==undefined)$('text').value=linkedText;
  else if(!keepPreview)$('text').value=user?'':'FONTUR';
  $('importOpts').hidden=!user;
  $('family').value=user?'Fontur Custom':['Fontur Display','Fontur Slab','Fontur Relay'][index];
  resetSettings();
  if(restore)applySettings(restore);
  reviewSource(index,user&&!restore);
  if(workshop)applyWorkshop(workshop);
  $('saveProject').disabled=false;
  refresh(!workshop);
  changeView(workshop?.settings.view??restore?.view??(user?'source':'type'));
  if(user&&!restore&&!workshop)$('labels').focus();
}
function upload(file){
  if(!file)return;
  if(file.size>imageLimit)return notify('Try an image smaller than 12 MB.');
  if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type))return notify('Choose a PNG, JPEG, WebP or SVG image.');
  const ticket=++revision;
  const reader=new FileReader();
  reader.onload=()=>{if(ticket===revision)load(reader.result,'custom',file.name)};
  reader.onerror=()=>{if(ticket===revision)notify('Could not read this file.')};
  reader.readAsDataURL(file);
}
function collect(){
  const ink=$('invert').checked?source.light:source.dark;
  const cut=+$('threshold').value;
  const boxes=segment(ink,source.w,cut);
  const n=boxes.length/4;
  $('found').textContent=n+(n===1?' shape':' shapes');
  const code=letters();
  if(code.length!==n) throw Error('Label the '+n+' shapes from left to right. Enter one character per shape or a dash to skip it.');
  if(!labelPattern.test(code)||!code.replaceAll('-','')) throw Error('Use A–Z, Æ, Ø, Å, digits or a dash to skip a shape.');
  const donor=Array.from('KHELNR').find(c=>code.includes(c));
  const canBuild=!!donor&&code.includes('T');
  const available=canBuild&&code.includes('O');
  const full=available&&$('extend').checked;
  $('toggle').hidden=!available;
  $('recipes').hidden=full;
  $('contributions').hidden=!full;
  $('sets').hidden=!full;
  let mask=full?63:0;
  let requested=alphabet.slice(0,26);
  for(const [id,flag,set] of groups){
    if(full&&$(id).checked){mask|=flag;requested+=set}
  }
  buttons.forEach((b,i)=>{
    const original=code.includes(b.textContent);
    b.disabled=!canBuild||original;
    b.title=original?'Already in the source':!canBuild?'A stem and a T are needed':'Construct '+b.textContent;
    if(!b.disabled&&b.getAttribute('aria-pressed')==='true') mask|=1<<i;
  });
  const result=buildGlyphs(ink,source.w,boxes,code,[cut,+$('space').value,+$('width').value,
    +$('arm').value,100-$('level').value,mask]);
  result.trace={threshold:cut,space:+$('space').value,invert:$('invert').checked};
  const made=[...result.glyphs.values()].filter(g=>g.made).length;
  const all=[...result.glyphs.keys()];
  const missing=[...requested].filter(c=>!result.glyphs.has(c));
  $('method').textContent=!canBuild?'Include a T and a straight K, H, E, L, N or R to construct new letters.':
    mask&&!made&&missing.length?'No clear stem or top bar. Try a straight, upright sample.':
    full&&!missing.length?'A–Z is included. Choose what else to build.':
    full&&missing.length>3?'For the full set, draw KONTUR with a clear O and a straight upright.':
    full?'Supply '+missing.join(', ')+'. Check the O, the T and the upright in your drawing.':
    'Choose letters to build from a straight stem and the top bar of T.';
  $('contributions').textContent=(all.length-made)+' supplied  ·  '+made+' constructed';
  $('width').disabled=!(mask&55)||!made;
  $('arm').disabled=!['E','F'].some(c=>result.glyphs.get(c)?.made);
  $('level').disabled=!(mask&51)||!made;
  return result;
}
function showGlyphs(){
  $('glyphs').replaceChildren();
  $('glyphCount').textContent=face?.glyphs.size||0;
  $('groups').hidden=$('examples').hidden=true;
  if(!face){renderReview();return}
  const hasLetters=[...alphabet].some(c=>face.glyphs.has(c));
  const hasSigns=[...signs].some(c=>face.glyphs.has(c));
  $('groups').hidden=!hasLetters||!hasSigns;
  if(!hasLetters||!hasSigns)showSigns=hasSigns;
  $('lettersTab').setAttribute('aria-pressed',String(!showSigns));
  $('signsTab').setAttribute('aria-pressed',String(showSigns));
  $('glyphs').classList.toggle('signs',showSigns);
  let usable=false;
  for(const opt of $('examples').options){
    if(!opt.value)continue;
    opt.disabled=[...opt.value].some(c=>c!==' '&&!face.glyphs.has(c));
    if(!opt.disabled)usable=true;
  }
  $('examples').hidden=!usable;
  const ordered=[...alphabet+signs].map(c=>face.glyphs.get(c)).filter(Boolean);
  for(const g of ordered){
    const btn=document.createElement('button');
    if(g.made&&!fixed)btn.className='constructed';
    btn.hidden=showSigns!==signs.includes(g.char);
    const reviewing=reviewState.active;
    const action=reviewing?'Review ':'Append ';
    btn.dataset.char=g.char;
    btn.setAttribute('aria-label',action+g.char);
    btn.title=action+g.char+' · '+g.count+' points';
    if(reviewing){
      const lock=reviewWorkspace().edits[g.char]?.locked;
      btn.setAttribute('aria-pressed',String(g.char===reviewSelection()));
      btn.classList.toggle('protected',!g.made);
      btn.classList.toggle('locked',!!lock);
      if(lock||!g.made)btn.setAttribute('aria-description',[lock?'Locked':'',!g.made?'Protected source':''].filter(Boolean).join(', '));
    }
    btn.innerHTML='<svg viewBox="-35 -190 '+(g.advance+70)+' 1080" aria-hidden="true"><path fill="currentColor" d="'+g.d+'"/></svg><span>'+g.char+'</span>';
    btn.onclick=event=>{
      if(reviewing){
        selectReviewGlyph(g.char);
        if(!event.detail)$('reviewHeading').focus();
        else $('reviewHeading').scrollIntoView({block:'nearest'});
        return;
      }
      if($('text').value.length>=48)return;
      $('text').value+=g.char;
      changeView('type');
    };
    $('glyphs').append(btn);
  }
  renderReview();
}
function refresh(sourceChanged=false){
  if(!source||fixed)return;
  for(const key of ranges){
    const value=+$(key).value;
    document.querySelector('output[for="'+key+'"]').textContent=key==='space'?2*value+' / 1000 em':value+(key==='threshold'?'':'%');
  }
  report();$('found').textContent='';
  try {
    face=resolveFace(collect());
    reconcileReview(sourceChanged);
  } catch(e) {
    face=resolveFace(null);
    report(e instanceof WebAssembly.RuntimeError?'Image too complex. Try a cleaner crop.':e.message);
    $('sets').hidden=$('toggle').hidden=$('contributions').hidden=true;
    $('recipes').hidden=false;
    buttons.forEach(b=>b.disabled=true);
    for(const k of ['width','arm','level'])$(k).disabled=true;
    $('method').textContent='Label the source to begin.';
  }
  $('export').disabled=!face;
  showGlyphs();
  paint();
}
function schedule(){
  cancelAnimationFrame(settingsFrame);
  settingsFrame=requestAnimationFrame(()=>refresh());
}
function changeView(next){
  view=next;
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  $('guides').disabled=view==='source';
  $('legend').hidden=fixed&&view!=='outline';
  paint();
}
function layout(live=false){
  const str=$('text').value.normalize('NFC').toUpperCase().trim();
  if(!str||!face)return;
  if(!allowed.test(str))throw Error('Use letters, digits, spaces or . , : - ! ? @');
  const missing=new Set();
  const items=[];
  let width=0,points=0;
  for(const ch of str){
    if(ch===' '){width+=290;continue}
    const g=glyphForPreview(ch,live);
    if(!g){missing.add(ch);continue}
    items.push({g,x:width});
    width+=g.advance;points+=g.count;
  }
  if(missing.size)throw Error('Missing characters · '+[...missing].join('  '));
  return {str,items,width,points};
}
function paths(proof,outline=false,radius=0){
  return proof.items.map(({g,x})=>{
    const color=g.made&&(!fixed||outline)?'#ec4524':'#1d211f';
    const pen=outline?'fill="none" stroke="'+color+'" stroke-width="'+(radius*.62)+'"':'fill="'+color+'"';
    let body='<path '+pen+' d="'+g.d+'"/>';
    if(outline){
      body+=g.points.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+(p.on?radius:radius*.72)+'" fill="'+(p.on?color:'#fff')+'" stroke="'+color+'" stroke-width="'+(radius*.4)+'"/>').join('');
    }
    return '<g transform="translate('+x+' 0)">'+body+'</g>';
  }).join('');
}
function paint(){
  updateReviewWord();
  $('raw').hidden=view!=='source';
  $('art').hidden=$('empty').hidden=true;
  $('stats').textContent='';
  $('save').disabled=true;
  preview=null;
  if(!face){
    if(view!=='source')showEmpty('Check the source lettering.');
    return;
  }
  report();
  try{preview=layout(true)}catch(e){report(e.message)}
  $('save').disabled=!preview;
  if(view==='source')return;
  if(!preview)return showEmpty($('text').value.trim()?'Choose letters from the glyphs below.':'Type a word or select a glyph below.');
  const w=$('canvas').clientWidth,h=$('canvas').clientHeight;
  if(!w||!h)return;
  const scale=Math.min(w*.887/preview.width,h*.51/720);
  const x=(w-preview.width*scale)/2,top=(h-720*scale)/2;
  const base=h-top;
  const label=(yy,txt)=>'<text x="'+Math.max(14,x)+'" y="'+yy+'" font-family="monospace" font-size="10" letter-spacing="1.3" fill="#6a6d65">'+txt+'</text>';
  const grid=$('guides').checked?
    '<path d="M0 '+top+'H'+w+'M0 '+base+'H'+w+'" stroke="#bcbfb5" stroke-width=".8"/>'+
    '<path d="M0 '+h/2+'H'+w+'" stroke="#c3c6bc" stroke-dasharray="4 5"/>'+
    label(top-12-(preview.str.includes('Å')?180*scale:0),'CAP HEIGHT')+
    label(base+21+(/[@,]/.test(preview.str)?161*scale:0),'BASELINE'):'';
  const dot=fixed?Math.min(1.7,Math.max(.45,scale*9)):2.45;
  $('art').innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+preview.str+'">'+grid+
    '<g transform="translate('+x+' '+top+') scale('+scale+')">'+paths(preview,view==='outline',dot/scale)+'</g></svg>';
  $('art').hidden=false;
  $('stats').textContent=preview.items.length+' glyph'+(preview.items.length===1?'':'s')+' · '+preview.points+' points';
}
function showEmpty(msg){$('empty').textContent=msg;$('empty').hidden=false}
function wordmark(proof){
  // Include descenders when present. Keep the 0.2 canvas for capitals.
  let height=930;
  for(const {g} of proof.items)for(const p of g.points)height=Math.max(height,210+p.y);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -190 '+proof.width+' '+height+'" role="img" aria-label="'+proof.str+'">'+paths(proof)+'</svg>';
}
$('save').onclick=()=>{
  if(!preview)return;
  const proof=reviewDraft?layout():preview;
  download(wordmark(proof),'image/svg+xml',(proof.str.replace(/[^A-ZÆØÅ0-9]+/g,'-').replace(/^-|-$/g,'')||'Fontur')+'.svg');
};
let currentFont;
$('export').onclick=async()=>{
  if(!face)return;
  const all=[...alphabet+signs].filter(c=>face.glyphs.has(c)).join(' ');
  $('exportProof').textContent=all;
  $('coverage').textContent=face.glyphs.size+' glyphs plus space. Lowercase keys use the same shapes.';
  $('naming').showModal();
  try{
    const font=new FontFace('CurrentProof',trueType(face.packet,'Fontur Preview'));
    await font.load();
    if(currentFont)document.fonts.delete(currentFont);
    document.fonts.add(font);
    currentFont=font;
    $('exportProof').style.fontFamily='CurrentProof';
  }catch{ $('exportProof').style.fontFamily='inherit' }
};
$('fontForm').onsubmit=e=>{
  e.preventDefault();
  const name=$('family').value.trim();
  try{
    const bytes=trueType(face.packet,name);
    download(bytes,'font/ttf',name.replaceAll(' ','-')+'.ttf');
    $('naming').close();
  }catch(err){$('naming').close();notify(err.message)}
};
$('cancel').onclick=()=>$('naming').close();
$('help').onclick=()=>$('instructions').showModal();
$('text').oninput=()=>view==='source'?changeView('type'):paint();
$('clear').onclick=()=>{$('text').value='';$('text').focus();changeView('type')};
$('open').onclick=()=>$('file').click();
$('file').onchange=()=>{upload($('file').files[0]);$('file').value=''};
$('labels').oninput=()=>{
  refresh();
  if(face){
    $('text').value=[...face.glyphs.values()].filter(g=>!g.made).map(g=>g.char).join('');
    changeView('type');
  }
};
$('guides').onchange=paint;
$('extend').onchange=()=>refresh();
for(const [id] of groups)$(id).onchange=()=>refresh();
$('lettersTab').onclick=()=>{showSigns=false;showGlyphs()};
$('signsTab').onclick=()=>{showSigns=true;showGlyphs()};
$('examples').onchange=()=>{
  if(!$('examples').value)return;
  $('text').value=$('examples').value;
  $('examples').value='';
  changeView('type');
};
$('invert').onchange=()=>refresh();
$('style').onchange=()=>{
  const id=$('style').value;
  if(id==='ink')loadInk();
  else if(id==='custom')load(custom.image.url,id,custom.name,{restore:custom.settings});
  else load(samples[+id],id);
};
$('reset').onclick=()=>{
  resetSettings();
  if($('style').value!=='custom'){
    $('labels').value='KONTUR';$('text').value='FONTUR';
  }
  reviewDraft=null;
  refresh();changeView(face?'type':'source');
};
ranges.forEach(id=>$(id).oninput=schedule);
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.view));
window.addEventListener('dragover',e=>{e.preventDefault();$('drop').hidden=false});
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').hidden=true});
window.addEventListener('drop',e=>{e.preventDefault();$('drop').hidden=true;upload(e.dataTransfer.files[0])});
window.addEventListener('paste',e=>{if(e.clipboardData.files[0])upload(e.clipboardData.files[0])});
new ResizeObserver(()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(paint)}).observe($('canvas'));
function openPreset(){
  const fragment=location.hash.match(/^#([^?]+)(?:\?(.*))?$/);
  const preset=presets.get(fragment?.[1]);
  if(preset===undefined)return false;
  const phrase=new URLSearchParams(fragment[2]).get('text')?.normalize('NFC');
  const linkedText=phrase?.trim()&&phrase.length<=$('text').maxLength&&/^[A-ZÆØÅ0-9 .,:!?@-]+$/i.test(phrase)
    ? phrase : 'FONTUR';
  if(preset==='ink')loadInk(linkedText);
  else load(samples[+preset],preset,undefined,{linkedText});
  return true;
}
window.addEventListener('hashchange',openPreset);
beginReview();
beginProjects();
if(!openPreset())load(samples[0],'0');
