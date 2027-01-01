const projectLimit=24*1024*1024;
const projectDrawingLimit=600000;
const imageLimit=12*1024*1024;
const projectSourceId=key=>key==='custom'?key:presets.get(key);
const validView=['type','outline','source'];
const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const bounded=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const singleLine=(value,size)=>typeof value==='string'&&value.length<=size&&!/[\x00\r\n]/.test(value);
const isBool=value=>typeof value==='boolean';
const sameRecord=(left,right)=>left.length===right.length&&left.every((word,i)=>word===right[i]);
function requireProject(condition,message='The project contains invalid settings or review data.'){
  if(!condition)throw Error(message);
}
function rangeSetting(value,id){
  return typeof value==='string'&&String(+value)===value&&bounded(+value,+$(id).min,+$(id).max);
}
function checkProjectSettings(settings,ink){
  requireProject(isObject(settings)&&Array.isArray(settings.values)&&settings.values.length===customFields.length);
  const [labels,text,...values]=settings.values;
  requireProject(singleLine(labels,$('labels').maxLength)&&singleLine(text,$('text').maxLength)&&
    (!ink||labels==='KONTUR')&&values.every((value,i)=>rangeSetting(value,ranges[i])));
  requireProject(Array.isArray(settings.checks)&&settings.checks.length===switches.length&&settings.checks.every(isBool));
  requireProject(Array.isArray(settings.recipes)&&settings.recipes.length===buttons.length&&
    settings.recipes.every(value=>value==='true'||value==='false'));
  requireProject(validView.includes(settings.view)&&(!ink||settings.view!=='source')&&isBool(settings.showSigns));
}
function checkProjectImage(image){
  requireProject(isObject(image)&&singleLine(image.name,255)&&image.name.length>0&&
    typeof image.url==='string','The embedded source image is missing or invalid.');
  const prefix=/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,/.exec(image.url);
  requireProject(prefix,'The project source must be an embedded PNG, JPEG, WebP or SVG image.');
  const data=image.url.slice(prefix[0].length);
  requireProject(data.length>0&&data.length%4===0&&data.length<=4*Math.ceil(imageLimit/3)&&
    !/[^A-Za-z0-9+/]/.test(data.slice(0,-2))&&/^(?:[A-Za-z0-9+/]{2}|[A-Za-z0-9+/]=|==)$/.test(data.slice(-2)),
    'The embedded image has invalid data or exceeds 12 MB.');
}
const sampleError='The project contains an invalid working sample.';
// The v2 sample is base64 gzip of the dark plane followed by the light plane.
async function encodeProjectSample(image){
  if(image.sample)return image.sample;
  const {w,dark,light}=image;
  const compressed=new Blob([dark,light]).stream().pipeThrough(new CompressionStream('gzip'));
  const packed=new Uint8Array(await new Response(compressed).arrayBuffer());
  let bytes='';
  for(let i=0;i<packed.length;i+=16384)bytes+=String.fromCharCode(...packed.subarray(i,i+16384));
  return image.sample={w,h:dark.length/w,data:btoa(bytes)};
}
function closeSampleChannel(saved,decoded,tolerance){
  let difference=0,mass=0;
  for(let i=0;i<decoded.length;i++){
    difference+=Math.abs(saved[i]-decoded[i]);
    mass+=decoded[i];
  }
  return difference<=Math.max(8*255,mass*tolerance);
}
async function restoreProjectSample(sample,image,uploaded){
  const length=image.dark.length;
  requireProject(isObject(sample)&&sample.w===image.w&&sample.h===length/image.w&&
    typeof sample.data==='string'&&sample.data.length>0&&sample.data.length%4===0&&
    sample.data.length<=4*Math.ceil((2*length+65536)/3),sampleError);
  const bytes=new Uint8Array(2*length);
  let offset=0;
  try{
    const raw=atob(sample.data);
    const packed=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)packed[i]=raw.charCodeAt(i);
    requireProject(packed.length>=18&&new DataView(packed.buffer).getUint32(packed.length-4,true)===bytes.length,sampleError);
    let cursor=0;
    const stream=new ReadableStream({
      pull(controller){
        // Bound each input chunk so an expanding stream can be stopped promptly.
        const end=Math.min(cursor+4096,packed.length);
        controller.enqueue(packed.subarray(cursor,end));
        cursor=end;
        if(cursor===packed.length)controller.close();
      }
    });
    const reader=stream.pipeThrough(new DecompressionStream('gzip')).getReader();
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(value.length>bytes.length-offset){
        await reader.cancel();
        throw Error(sampleError);
      }
      bytes.set(value,offset);
      offset+=value.length;
    }
  }catch{throw Error(sampleError)}
  requireProject(offset===bytes.length,sampleError);
  const dark=bytes.subarray(0,length),light=bytes.subarray(length);
  for(let i=0;i<length;i++)requireProject(dark[i]+light[i]<=255,sampleError);
  // Compare each channel against its own ink mass, including for opaque backgrounds.
  const tolerance=uploaded?0.12:0.04;
  requireProject(closeSampleChannel(dark,image.dark,tolerance)&&closeSampleChannel(light,image.light,tolerance),
    'The working sample does not match the project source.');
  return {...image,dark,light,sample};
}
function checkPen(options){
  requireProject(isObject(options)&&bounded(options.pressure,0,100)&&
    isBool(options.symmetric)&&isBool(options.crossing));
}
function checkDecision(options,ch){
  checkPen(options);
  requireProject(['Narrow','Wide','Pen'].includes(options.kind)&&
    (options.kind!=='Pen'||'AHV'.includes(ch)),'The project contains an invalid proposal decision.');
}
function projectGlyph(ch,expanded){
  return typeof ch==='string'&&ch.length===1&&(expanded?latinDrawings.has(ch):originalGlyphs.includes(ch));
}
function checkRecord(record,ch,made,minContour=2){
  requireProject(Array.isArray(record)&&record[0]===ch.codePointAt(0)&&bounded(record[1],1,5000)&&
    bounded(record[2],minContour,16000)&&record[3]===+made&&record.length===4+3*record[2],
    'The project contains an invalid drawing record.');
  let contour=0;
  for(let i=4;i<record.length;i+=3){
    const x=record[i], y=record[i+1], flags=record[i+2];
    requireProject(bounded(x,0,6000)&&bounded(y,-180,1200)&&bounded(flags,0,3)&&
      (contour>0||(flags&1)),'The project contains an invalid drawing point.');
    contour++;
    if(flags&2){
      requireProject(contour>=minContour,'The project contains an invalid drawing contour.');
      contour=0;
    }
  }
  requireProject(!contour,'The project contains an open drawing contour.');
}
function checkProjectContext(context,edits){
  requireProject(isObject(context)&&Object.keys(context).length===2&&
    isBool(context.enabled)&&isObject(context.forms),'The project contains invalid contextual alternates.');
  requireProject(context.enabled||Object.keys(context.forms).length,'The project contains empty contextual alternate data.');
  let words=0;
  for(const [ch,forms] of Object.entries(context.forms)){
    requireProject(contextLetter(ch)&&Array.isArray(forms)&&bounded(forms.length,1,contextFormLimit),
      'The project contains an invalid alternate letter or too many forms.');
    const base=activeRecord(edits[ch]);
    for(const [index,record] of forms.entries()){
      // Imported artwork uses the source flag and proposals use the constructed flag.
      checkRecord(record,ch,record?.[3]===1,3);
      requireProject(!sameOutline(record,base)&&!forms.slice(0,index).some(form=>sameOutline(form,record)),
        'The project contains duplicate alternate outlines.');
      words+=record.length;
    }
  }
  return words;
}
function remainingProjectDrawingWords(){
  const activeKey=reviewKey(), prefix=reviewState.source+'/';
  let remaining=projectDrawingLimit;
  for(const [key,workspace] of Object.entries(reviewState.workspaces)){
    if(key!==activeKey&&!key.startsWith(prefix))continue;
    for(const edit of Object.values(workspace.edits)){
      remaining-=(edit.accepted?.length??0)+(edit.locked?.length??0);
    }
    for(const records of Object.values(workspace.context?.forms??{})){
      for(const record of records)remaining-=record.length;
    }
  }
  return remaining;
}
function checkReviewWorkspace(review,supplied,ink,version){
  const expanded=version>=3;
  requireProject(isObject(review)&&projectGlyph(review.selected,expanded)&&isObject(review.edits));
  const edits=Object.entries(review.edits);
  requireProject(edits.length<=(expanded?latinDrawings.size:originalGlyphs.length));
  let words=0;
  const minContour=version>=4?3:2;
  for(const [ch,edit] of edits){
    requireProject(projectGlyph(ch,expanded)&&isObject(edit)&&
      Object.keys(edit).every(key=>['accepted','locked','options','discarded','trace'].includes(key))&&
      (edit.accepted!==undefined||edit.locked!==undefined||edit.discarded!==undefined));
    const made=!supplied.includes(ch);
    if(edit.accepted!==undefined){
      requireProject(made,'The project tries to revise a protected source drawing.');
      checkRecord(edit.accepted,ch,true,minContour);
      if(isObject(edit.options)&&edit.options.kind==='Outline'){
        requireProject(version>=5&&Object.keys(edit.options).length===1,
          'The project contains an invalid outline decision.');
      }else checkDecision(edit.options,ch);
      words+=edit.accepted.length;
    }else requireProject(edit.options===undefined);
    if(edit.locked!==undefined){
      checkRecord(edit.locked,ch,made,minContour);
      words+=edit.locked.length;
      requireProject(!edit.accepted||sameRecord(edit.accepted,edit.locked),'The locked and accepted drawings disagree.');
    }
    const traced=!!edit.locked&&!made&&!ink;
    requireProject(traced===Object.hasOwn(edit,'trace'));
    if(traced){
      requireProject(isObject(edit.trace));
      const {threshold,space,invert}=edit.trace;
      requireProject(rangeSetting(String(threshold),'threshold')&&
        rangeSetting(String(space),'space')&&Number.isInteger(threshold)&&Number.isInteger(space)&&isBool(invert));
    }
    if(edit.discarded!==undefined){
      requireProject(made,'The project includes a proposal for a protected source drawing.');
      checkDecision(edit.discarded,ch);
    }
  }
  if(review.context!==undefined){
    requireProject(version>=4,'Contextual alternates require a version 4 project.');
    words+=checkProjectContext(review.context,review.edits);
  }
  return words;
}
function checkWorkshop(project){
  requireProject(isObject(project)&&project.format==='Fontur','This file is not a Fontur project.');
  requireProject([1,2,3,4,5,6].includes(project.version),'This Fontur project version is not supported.');
  const expanded=project.version>=3;
  requireProject(projectSourceId(project.source)!==undefined,'The project refers to an unknown source.');
  const ink=project.source==='ink', uploaded=project.source==='custom';
  if(uploaded)checkProjectImage(project.image);
  else requireProject(project.image===null,'The project cannot replace a built-in source image.');
  const vector=project.version===6;
  if(vector)requireProject(uploaded&&project.sample===null&&project.image.url.startsWith('data:image/svg+xml;base64,'),sampleError);
  else if(project.version>=2)requireProject(ink?project.sample===null:isObject(project.sample),sampleError);
  checkProjectSettings(project.settings,ink);
  requireProject(isBool(project.guides)&&singleLine(project.family,$('family').maxLength));
  const review=project.review;
  requireProject(isObject(review)&&isBool(review.active));
  checkPen(review.pen);
  const labels=normalizedLabels(project.settings.values[0]);
  let words=checkReviewWorkspace(review,ink?'KMRUY':labels,ink,project.version);
  if(expanded){
    requireProject(isBool(project.latin));
    if(review.workspaces!==undefined){
      requireProject(!ink&&isObject(review.workspaces));
      for(const [other,workspace] of Object.entries(review.workspaces)){
        requireProject(other!==labels&&other.length<=64&&(vector?sheetLabels(other):labelPattern.test(other)&&other.replaceAll('-','').length>0));
        words+=checkReviewWorkspace(workspace,other,false,project.version);
      }
    }
  }
  requireProject(words<=projectDrawingLimit,'The project contains too much drawing data.');
  if(ink){
    const latin=expanded&&project.latin;
    const revised=Object.entries(review.edits).some(([ch,edit])=>edit.accepted&&(latin||originalGlyphs.includes(ch)));
    requireProject(project.family===inkFamily(latin,revised));
  }
}
function checkProjectSheet(project,sheet){
  const values=project.settings.values;
  checkSheetGeometry(sheet,normalizedLabels(values[0]),+values[customFields.indexOf('space')]);
}
function checkSourceLocks(project,image){
  const boxesByCut=new Map();
  const workspaces=[[normalizedLabels(project.settings.values[0]),project.review]];
  if(project.version>=3&&project.review.workspaces)workspaces.push(...Object.entries(project.review.workspaces));
  for(const [labels,{edits}] of workspaces)for(const [ch,{locked,trace}] of Object.entries(edits)){
    if(locked?.[3]!==0)continue;
    if(image){
      const {invert,threshold,space}=trace;
      if(image.sheet){
        const key=labels+'/'+space;
        requireProject(sheetLabels(labels)&&labels.length===image.sheet.count);
        if(!boxesByCut.has(key)){
          requireProject(boxesByCut.size<128,'Too many different SVG lock settings.');
          const {packet}=sheetCall(image.sheet,labels,[128,space,90,82,51,0]);
          boxesByCut.set(key,splitDrawings(packet));
        }
        const original=boxesByCut.get(key).get(ch);
        requireProject(original&&sameRecord(original,locked),'A supplied lock does not match the SVG source.');
        continue;
      }
      const ink=invert?image.light:image.dark;
      const key=Number(invert)*256+threshold;
      let boxes=boxesByCut.get(key);
      if(!boxes){boxes=segment(ink,image.w,threshold);boxesByCut.set(key,boxes)}
      const index=labels.indexOf(ch);
      requireProject(labels.length===boxes.length/4&&index!==-1,'A supplied lock does not match the project source.');
      const {packet}=buildGlyphs(ink,image.w,boxes.subarray(4*index,4*index+4),ch,[threshold,space,90,82,51,0]);
      requireProject(sameRecord(packet,locked),'A supplied lock does not match the project source.');
    }else{
      let i=0;
      while(i<inkPacket.length){
        const end=i+4+3*inkPacket[i+2];
        if(inkPacket[i]===ch.codePointAt(0)){
          requireProject(sameRecord(inkPacket.slice(i,end),locked),'A supplied lock does not match Fontur Ink.');
          break;
        }
        i=end;
      }
    }
  }
}
function captureProject(){
  const sourceKey=reviewState.source==='custom'?'custom':[...presets].find(([,id])=>id===reviewState.source)[0];
  const {selected,edits,context}=reviewWorkspace();
  const settings=captureSettings();
  const latin=$('fullLatin').checked;
  const image=sourceKey==='custom'?{url:custom.image.url,name:custom.name}:null;
  if(sourceKey==='ink'){
    // Ink cannot edit the other sources' labels, recipes or geometry settings.
    settings.values=['KONTUR',settings.values[1],...ranges.map(id=>$(id).defaultValue)];
    settings.checks=[false,true,true,true,true];
    settings.recipes=buttons.map((_,i)=>String(i===0));
  }
  const workspacePrefix=reviewState.source+'/';
  const otherWorkspaces=Object.fromEntries(Object.entries(reviewState.workspaces)
    .filter(([key,workspace])=>key.startsWith(workspacePrefix)&&key!==reviewKey()&&
      (workspace.context||workspace.selected!=='H'||Object.keys(workspace.edits).length))
    .map(([key,workspace])=>[key.slice(workspacePrefix.length),workspace]));
  const hasOther=Object.keys(otherWorkspaces).length>0;
  const hasContext=context||Object.values(otherWorkspaces).some(workspace=>workspace.context);
  const expanded=latin||hasOther||[selected,...Object.keys(edits)].some(ch=>!originalGlyphs.includes(ch));
  const hasOutline=[edits,...Object.values(otherWorkspaces).map(workspace=>workspace.edits)]
    .some(edits=>Object.values(edits).some(edit=>edit.accepted&&edit.options?.kind==='Outline'));
  const version=!fixed&&source.sheet?6:hasOutline?5:hasContext?4:expanded?3:2;
  return {
    format:'Fontur',version,source:sourceKey,image,sample:fixed?null:source.sample??null,settings,guides:$('guides').checked,family:$('family').value,
    ...(version>=3?{latin}:{}),
    review:{
      active:reviewState.active,selected,edits,
      pen:{pressure:+$('pressure').value,symmetric:$('symmetric').checked,crossing:$('crossing').checked},
      ...(hasOther?{workspaces:otherWorkspaces}:{}),
      ...(context?{context}:{})
    }
  };
}
function applyWorkshop(project){
  applySettings(project.settings);
  $('fullLatin').checked=project.version>=3&&project.latin;
  $('guides').checked=project.guides;
  $('family').value=project.family;
  const {active,selected,edits,pen,context}=project.review;
  reviewState.active=active;
  reviewState.workspaces={[reviewKey()]:{selected,edits,...(context?{context}:{})}};
  if(project.version>=3&&project.review.workspaces){
    for(const [labels,workspace] of Object.entries(project.review.workspaces)){
      reviewState.workspaces[reviewState.source+'/'+labels]=workspace;
    }
  }
  $('pressure').value=pen.pressure;
  $('symmetric').checked=pen.symmetric;
  $('crossing').checked=pen.crossing;
}
async function saveProject(){
  if(!reviewState.source)return;
  if(reviewDraft){
    notify('Accept or discard the current proposal, or keep it as an alternate, before saving the project.');
    return;
  }
  try{
    const project=structuredClone(captureProject());
    if(!fixed&&!source.sheet)project.sample=await encodeProjectSample(source);
    checkWorkshop(project);
    if(project.version===6)checkProjectSheet(project,source.sheet);
    const name=project.family.trim().replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'Fontur';
    const contents=new Blob([JSON.stringify(project)],{type:'application/json'});
    requireProject(contents.size<=projectLimit,'The project exceeds 24 MB. Try a smaller source image.');
    download(contents,contents.type,name+'.fontur');
    notify('Project saved.');
  }catch(err){notify(err.message)}
}
async function openProject(file){
  if(!file)return;
  const ticket=++revision;
  try{
    requireProject(file.size>0&&file.size<=projectLimit,'Choose a .fontur project smaller than 24 MB.');
    let project;
    try{project=JSON.parse(await file.text())}
    catch{throw Error('Could not read the file as a Fontur project.')}
    if(ticket!==revision)return;
    checkWorkshop(project);
    const index=projectSourceId(project.source);
    let image=project.version===6?readSheet(project.image.url):index==='ink'?null:await readImage(project.image?.url??samples[+index]);
    if(ticket!==revision)return;
    if(image&&!image.sheet&&project.version>=2)image=await restoreProjectSample(project.sample,image,index==='custom');
    if(ticket!==revision)return;
    if(image?.sheet)checkProjectSheet(project,image.sheet);
    checkSourceLocks(project,image);

    cancelAnimationFrame(settingsFrame);
    custom=undefined;
    restoredPresets.clear();
    const customOption=$('style').lastElementChild;
    customOption.hidden=true;
    customOption.textContent='My image';
    if(index==='ink')loadInk(undefined,project);
    else{
      if(index!=='custom')restoredPresets.set(index,image);
      activateImage(image,index,project.image?.name,{workshop:project});
    }
    notify('Project opened.');
  }catch(err){if(ticket===revision)notify(err.message)}
}
function beginProjects(){
  $('saveProject').onclick=saveProject;
  $('openProject').onclick=()=>$('projectFile').click();
  $('projectFile').onchange=()=>{
    const file=$('projectFile').files[0];
    $('projectFile').value='';
    openProject(file);
  };
}
