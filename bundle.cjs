const fs = require('node:fs');
const text = path => fs.readFileSync(path, 'utf8');
const base64 = path => fs.readFileSync(path).toString('base64');
const wasm = base64('build/fontur.wasm');
const engine = new WebAssembly.Module(Buffer.from(wasm,'base64'));
if (WebAssembly.Module.imports(engine).length) throw Error('Expected a standalone Blood module.');
const samples = ['kontur','slab','relay'].map(name=>'data:image/svg+xml;base64,'+base64('examples/'+name+'.svg'));
// Ink stores the same glyph headers and quadratic point triples used by ft_build.
const ink = JSON.parse(text('examples/ink.json')).flat();
const script = 'const binary = "'+wasm+'", samples = '+JSON.stringify(samples)+', inkPacket = '+JSON.stringify(ink)+';\n'
  +text('web/engine.js')+'\n'+text('web/sheet.js')+'\n'+text('web/outline.js')+'\n'+text('web/structure.js')+'\n'+text('web/pen.js')+'\n'+text('web/review.js')+'\n'+text('web/project.js')+'\n'+text('web/family.js')+'\n'+text('web/app.js')+'\n'+text('web/typeface.js')+'\n'+text('web/studio.js');
const html = text('web/index.html')
  .replace('/* STYLE */',()=>text('web/style.css'))
  .replace('/* APP */',()=>script);
fs.writeFileSync('Fontur.html',html);
