// Export real files for independent curve checks at 27 settings per sample.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch();
 try{
  const page=await b.newPage();
  await page.goto(pathToFileURL('Fontur.html').href);
  await page.waitForSelector('#glyphs button');
  fs.mkdirSync('build/03/settings',{recursive:true});
  for(let i=0;i<3;i++){
    if(i)await page.selectOption('#style',String(i));
    await page.waitForFunction(idx=>document.querySelector('#sample').src===samples[idx],i);
    const settings=await page.evaluate(()=>{
      const fonts=[];
      const boxes=segment(source.dark,source.w,128);
      for(const width of [65,90,125])for(const level of [31,49,66])for(const arm of [35,82,100]){
        const {glyphs,packet}=buildGlyphs(source.dark,source.w,boxes,'KONTUR',[128,28,width,arm,100-level,511]);
        if(glyphs.size!==46)throw Error('Missing characters');
        fonts.push({id:[width,level,arm].join('-'),bytes:[...trueType(packet,'Proof')]});
      }
      return fonts;
    });
    for(const {id,bytes} of settings)fs.writeFileSync('build/03/settings/'+i+'-'+id+'.ttf',Buffer.from(bytes));
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)});
