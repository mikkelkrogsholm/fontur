// Lay out the SVG paths downloaded by the browser test. The actual
// advances, side bearings, colors and curve data come from Fontur.
const fs=require('node:fs');
module.exports=function alphabet(downloads,phrases){
  const families=['Display','Slab','Relay'];
  const sections=downloads.map((svg,i)=>{
    const glyphs=[...svg.matchAll(/<g transform="translate\((\d+) 0\)">(.*?)<\/g>/g)];
    if(glyphs.length!==46)throw Error('Missing character');
    const end=+svg.match(/viewBox="0 -190 (\d+) /)[1];
    const left=at=>at===glyphs.length?end:+glyphs[at][1];
    const rows=[[0,15],[15,29],[29,46]];
    const scale=Math.min(0.102,1168/Math.max(...rows.map(([a,b])=>left(b)-left(a))));
    const row=([a,b],n)=>`<g transform="translate(52 ${56+n*103}) scale(${scale}) translate(${-left(a)} 0)">${glyphs.slice(a,b).map(g=>g[0]).join('')}</g>`;
    return `
    <g transform="translate(0 ${88+i*374})">
      <path d="M52 0h1176" stroke="#cbcfc8"/>
      <text x="52" y="34" class="family">Fontur ${families[i]}</text>
      <text x="1228" y="34" text-anchor="end" class="label">0${i+1} / 03</text>
      ${rows.map(row).join('\n      ')}
    </g>`;
  });
  const style='<style>.family{font:bold 23px sans-serif;fill:#1d211f}.label{font:16px monospace;letter-spacing:1.6px;fill:#525753}</style>';
  fs.writeFileSync('docs/alphabet.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="1210" viewBox="0 0 1280 1210">
    <title>From KONTUR to 46 characters in three styles</title>
    <desc>The six original capitals are dark and the forty characters constructed by Fontur are orange.</desc>
    ${style}
    <rect width="1280" height="1210" fill="#f7f7f3" rx="20"/>
    <text class="label" x="52" y="53">FONTUR 0.3  /  46 GLYPHS</text>
    <circle cx="747" cy="47" r="8" fill="#1d211f"/><text class="label" x="770" y="53">06 SUPPLIED</text>
    <circle cx="976" cy="47" r="8" fill="#ec4524"/><text class="label" x="999" y="53">40 CONSTRUCTED</text>
${sections.join('')}
</svg>\n`);
  const proofs=phrases.map((svg,i)=>{
    const body=svg.slice(svg.indexOf('<g '),svg.lastIndexOf('</svg>'));
    const width=+svg.match(/viewBox="0 -190 (\d+) /)[1];
    return `
    <g transform="translate(52 ${94+i*205})">
      <path d="M0 0h1176" stroke="#cbcfc8"/>
      <text x="0" y="33" class="label">0${i+1}  /  ${families[i].toUpperCase()}</text>
      <g transform="translate(0 63) scale(${Math.min(0.15,1176/width)})">${body}</g>
    </g>`;
  });
  fs.writeFileSync('docs/phrases.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="710" viewBox="0 0 1280 710">
    <title>Danish display lettering made from KONTUR</title>
    <desc>BLÅBÆR 29,95, SØNDAG 10:30 and HEJ@FONTUR.DK in three original faces.</desc>
    ${style}
    <rect width="1280" height="710" fill="#f7f7f3" rx="20"/>
    <text class="family" x="52" y="55">Fontur 0.3</text>
    <circle cx="735" cy="47" r="8" fill="#1d211f"/><text class="label" x="758" y="53">FROM KONTUR</text>
    <circle cx="958" cy="47" r="8" fill="#ec4524"/><text class="label" x="981" y="53">DRAWN BY FONTUR</text>
${proofs.join('')}
</svg>\n`);
};
