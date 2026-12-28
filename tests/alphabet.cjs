// Lay out the actual downloaded SVG paths at one scale per family.
const fs=require('node:fs');
module.exports=function alphabet(downloads){
  const families=['Display','Slab','Relay'];
  const sections=downloads.map((svg,i)=>{
    const glyphs=[...svg.matchAll(/<g transform="translate\((\d+) 0\)">(.*?)<\/g>/g)];
    if(glyphs.length!==26)throw Error('Missing letter');
    const mid=+glyphs[13][1];
    const end=+svg.match(/viewBox="0 -190 (\d+) /)[1];
    const scale=Math.min(0.102,1168/Math.max(mid,end-mid));
    const show=(a,b,x,y)=>`<g transform="translate(52 ${y}) scale(${scale}) translate(${-x} 0)">${glyphs.slice(a,b).map(g=>g[0]).join('')}</g>`;
    return `
    <g transform="translate(0 ${88+i*248})">
      <path d="M52 0h1176" stroke="#cbcfc8"/>
      <text x="52" y="34" class="family">Fontur ${families[i]}</text>
      <text x="1228" y="34" text-anchor="end" class="label">0${i+1} / 03</text>
      ${show(0,13,0,57)}
      ${show(13,26,mid,148)}
    </g>`;
  });
  fs.writeFileSync('docs/alphabet.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="840" viewBox="0 0 1280 840">
    <title>From KONTUR to A–Z in three styles</title>
    <desc>The six original capitals are dark and the twenty capitals constructed by Fontur are orange.</desc>
    <style>.family{font:bold 23px sans-serif;fill:#1d211f}.label{font:16px monospace;letter-spacing:1.6px;fill:#525753}</style>
    <rect width="1280" height="840" fill="#f7f7f3" rx="20"/>
    <text class="label" x="52" y="53">FONTUR 0.2  /  A–Z</text>
    <circle cx="747" cy="47" r="8" fill="#1d211f"/><text class="label" x="770" y="53">06 SUPPLIED</text>
    <circle cx="976" cy="47" r="8" fill="#ec4524"/><text class="label" x="999" y="53">20 CONSTRUCTED</text>
${sections.join('')}
</svg>\n`);
};
