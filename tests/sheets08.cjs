const {chromium}=require('playwright-core');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:980,height:300}});
  for(const dir of process.argv.slice(2)){
   const img=path=>'<img style="display:block;width:100%" src="data:image/png;base64,'+fs.readFileSync(dir+'/'+path+'.png').toString('base64')+'">';
   await page.setContent('<style>body{margin:0}section{display:flex}div{width:50%}</style>'+img('compare')+'<section><div>'+img('extras')+'</div><div>'+img('latin-words')+'</div></section>');
   await page.screenshot({path:dir+'/../'+dir.split('/').pop()+'.png',fullPage:true});
  }
 }finally{await browser.close()}
})();
