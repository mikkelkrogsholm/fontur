const {chromium}=require('playwright-core');
const fs=require('node:fs');
const root=process.argv[2];
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1120,height:800}});
  const styles=['Light','Regular','Medium','Bold','Black'];
  let css='',html='<b>Fontur</b>'+styles.map(s=>'<b>'+s+'</b>').join('');
  for(const [i,d] of fs.readdirSync(root+'/families').entries()){
   html+='<b>'+d+'</b>';
   for(const [j,s] of styles.entries()){
    const data=fs.readFileSync(root+'/families/'+d+'/'+s+'.ttf').toString('base64');
    css+='@font-face{font-family:F'+i+j+';src:url(data:font/ttf;base64,'+data+')}';
    html+='<div style="font-family:F'+i+j+'">Håbe Og<br>gafler 82</div>';
   }
  }
  await page.setContent('<style>'+css+'body{display:grid;grid-template-columns:130px repeat(5,1fr);background:#faf9f5;color:#182b28}b{font:13px monospace}div,b{padding:9px;border-bottom:1px solid #c9c6be}div{font-size:28px;line-height:1.2;white-space:nowrap;overflow:hidden}</style>'+html);
  await page.evaluate(async()=>{await document.fonts.ready;if([...document.fonts].filter(f=>f.status==='loaded').length!==50)throw Error('Missing family faces')});
  await page.screenshot({path:root+'/proof.png',fullPage:true});
 }finally{await browser.close()}
})();
