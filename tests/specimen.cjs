// Populate the README with outlines exported from the running app.
const fs=require('node:fs');
const samples=['kontur','slab','relay'];
module.exports=function writeSpecimen(results){
  const marks=results.map((svg,i)=>{
    const original=fs.readFileSync('examples/'+samples[i]+'.svg','utf8');
    const before=original.slice(original.indexOf('<g '),original.lastIndexOf('</svg>'));
    const after=svg.slice(svg.indexOf('<g '),svg.lastIndexOf('</svg>'));
    const y=76+i*132;
    return `
    <g transform="translate(0 ${y})">
      <g fill="#1d211f" fill-rule="evenodd" transform="translate(30 0) scale(.37)">${before}</g>
      <path d="M566 44h59m-14-14 14 14-14 14" stroke="#999b95" stroke-width="3" fill="none"/>
      <g transform="translate(704 7.4) scale(.10277778)">${after}</g>
    </g>`;
  });
  fs.writeFileSync('docs/specimen.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="1232" height="476" viewBox="0 0 1232 476">
    <title>Three KONTUR drawings and the FONTUR wordmarks constructed from them</title>
    <rect width="1232" height="476" fill="#f7f7f3" rx="18"/>
    <path d="M40 185H1192M40 317H1192" stroke="#dddfda"/>
    <g font-family="monospace" font-size="18" letter-spacing="2" fill="#555951">
      <text x="40" y="46">SOURCE LETTERING</text>
      <text x="708" y="46">FONTUR OUTPUT</text>
    </g>${marks.join('')}
</svg>\n`);
};
