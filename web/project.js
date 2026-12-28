const projectLimit=24*1024*1024;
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
function checkPen(options){
  requireProject(isObject(options)&&bounded(options.pressure,0,100)&&
    isBool(options.symmetric)&&isBool(options.crossing));
}
function checkDecision(options,ch){
  checkPen(options);
  requireProject(['Narrow','Wide','Pen'].includes(options.kind)&&
    (options.kind!=='Pen'||'AHV'.includes(ch)),'The project contains an invalid proposal decision.');
}
function projectGlyph(ch){
  return typeof ch==='string'&&ch.length===1&&(alphabet+signs).includes(ch);
}
function checkRecord(record,ch,made){
  requireProject(Array.isArray(record)&&record[0]===ch.codePointAt(0)&&bounded(record[1],1,5000)&&
    bounded(record[2],2,16000)&&record[3]===+made&&record.length===4+3*record[2],
    'The project contains an invalid drawing record.');
  let contour=0;
  for(let i=4;i<record.length;i+=3){
    const x=record[i], y=record[i+1], flags=record[i+2];
    requireProject(bounded(x,0,6000)&&bounded(y,-180,1200)&&bounded(flags,0,3)&&
      (contour>0||(flags&1)),'The project contains an invalid drawing point.');
    contour++;
    if(flags&2){
      requireProject(contour>=2,'The project contains an invalid drawing contour.');
      contour=0;
    }
  }
  requireProject(!contour,'The project contains an open drawing contour.');
}
function checkWorkshop(project){
  requireProject(isObject(project)&&project.format==='Fontur','This file is not a Fontur project.');
  requireProject(project.version===1,'This Fontur project version is not supported.');
  requireProject(projectSourceId(project.source)!==undefined,'The project refers to an unknown source.');
  const ink=project.source==='ink', uploaded=project.source==='custom';
  if(uploaded)checkProjectImage(project.image);
  else requireProject(project.image===null,'The project cannot replace a built-in source image.');
  checkProjectSettings(project.settings,ink);
  requireProject(isBool(project.guides)&&singleLine(project.family,$('family').maxLength));
  const review=project.review;
  requireProject(isObject(review)&&isBool(review.active)&&projectGlyph(review.selected)&&isObject(review.edits));
  checkPen(review.pen);
  const edits=Object.entries(review.edits);
  requireProject(edits.length<=alphabet.length+signs.length);
  const labels=normalizedLabels(project.settings.values[0]);
  const supplied=ink?'KMRUY':labels.replaceAll('-','');
  let words=0;
  for(const [ch,edit] of edits){
    requireProject(projectGlyph(ch)&&isObject(edit)&&
      Object.keys(edit).every(key=>['accepted','locked','options','discarded','trace'].includes(key))&&
      (edit.accepted!==undefined||edit.locked!==undefined||edit.discarded!==undefined));
    const made=!supplied.includes(ch);
    if(edit.accepted!==undefined){
      requireProject(made,'The project tries to revise a protected source drawing.');
      checkRecord(edit.accepted,ch,true);
      checkDecision(edit.options,ch);
      words+=edit.accepted.length;
    }else requireProject(edit.options===undefined);
    if(edit.locked!==undefined){
      checkRecord(edit.locked,ch,made);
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
  requireProject(words<=600000,'The project contains too much drawing data.');
  if(ink)requireProject(project.family===(edits.some(([,edit])=>edit.accepted)?'Fontur Ink Workshop':'Fontur Ink'));
}
function checkSourceLocks(project,image){
  const boxesByCut=new Map();
  const labels=normalizedLabels(project.settings.values[0]);
  const lockedSource=Object.entries(project.review.edits).filter(([,edit])=>edit.locked?.[3]===0);
  for(const [ch,{locked,trace}] of lockedSource){
    if(image){
      const {invert,threshold,space}=trace;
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
  const source=reviewState.source==='custom'?'custom':[...presets].find(([,id])=>id===reviewState.source)[0];
  const {selected,edits}=reviewState.workspaces[reviewKey()]??{selected:'H',edits:{}};
  const settings=captureSettings();
  const image=source==='custom'?{url:custom.url,name:custom.name}:null;
  if(source==='ink'){
    // Ink cannot edit the other sources' labels, recipes or geometry settings.
    settings.values=['KONTUR',settings.values[1],...ranges.map(id=>$(id).defaultValue)];
    settings.checks=[false,true,true,true,true];
    settings.recipes=buttons.map((_,i)=>String(i===0));
  }
  return {
    format:'Fontur',version:1,source,image,settings,guides:$('guides').checked,family:$('family').value,
    review:{
      active:reviewState.active,selected,edits,
      pen:{pressure:+$('pressure').value,symmetric:$('symmetric').checked,crossing:$('crossing').checked}
    }
  };
}
function applyWorkshop(project){
  applySettings(project.settings);
  $('guides').checked=project.guides;
  $('family').value=project.family;
  const {active,selected,edits,pen}=project.review;
  reviewState.active=active;
  reviewState.workspaces={[reviewKey()]:{selected,edits}};
  $('pressure').value=pen.pressure;
  $('symmetric').checked=pen.symmetric;
  $('crossing').checked=pen.crossing;
}
function saveProject(){
  if(!reviewState.source)return;
  if(reviewDraft){
    notify('Accept or discard the current proposal before saving the project.');
    return;
  }
  try{
    const project=captureProject();
    checkWorkshop(project);
    const name=project.family.trim().replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'Fontur';
    download(JSON.stringify(project),'application/json',name+'.fontur');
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
    const image=index==='ink'?null:await readImage(project.image?.url??samples[+index]);
    if(ticket!==revision)return;
    checkSourceLocks(project,image);

    cancelAnimationFrame(settingsFrame);
    custom=undefined;
    const customOption=$('style').lastElementChild;
    customOption.hidden=true;
    customOption.textContent='My image';
    if(index==='ink')loadInk(undefined,project);
    else activateImage(image,index,project.image?.name,{workshop:project});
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
