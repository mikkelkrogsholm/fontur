const assert = require('node:assert/strict');
const playwright = require('playwright-core');
const {offline} = require('./project.cjs');

async function inspectOrigins() {
  const labels = 'KONTR';
  const stem = 'M5 0H15L35 100H25Z';
  const oval = 'M18 0H68L88 100H38Z M30 10L46 90H76L60 10Z';
  const tee = 'M22 100H88L86 90H60L42 0H32L50 90H20Z';
  function build(singleRow = true, beam = tee) {
    const paths = [stem, oval, stem, beam, stem];
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><g transform="translate(0 120) scale(1 -1)">' +
      paths.map((d,i)=>'<path transform="translate('+(i*120)+' '+(i===4&&!singleRow?1:0)+')" d="'+d+'"/>').join('') +
      '</g></svg>';
    const {sheet} = readSheet('data:image/svg+xml;base64,'+btoa(svg));
    return sheetCall(sheet,labels,[128,28,90,82,51,0]).packet;
  }
  const same = (a,b)=>a.length===b.length && a.every((v,i)=>v===b[i]);
  const expand = p=>expandLatin(p).packet;
  const packet = build();
  const original = packet.slice();
  const expanded = expand(packet);
  const fallback = expand(packet.slice());
  const repeated = expand(build());
  const tilted = build(false);
  // Same T outline, translated inside the cell. The origin no longer
  // agrees with a baseline shear, even though the compact packet does.
  const ordinary = build(true,'M7 100H73L71 90H45L27 0H17L35 90H5Z');
  packet[1]++;
  return {
    active: !same(expanded,fallback),
    preserved: same(original,expanded.slice(0,original.length)),
    ordinary: same(ordinary,original)&&same(expand(ordinary),fallback),
    deterministic: same(expanded,repeated),
    newRow: same(expand(tilted),expand(tilted.slice())),
    stale: same(expand(packet),expand(packet.slice()))
  };
}

(async()=>{
  for(const name of ['chromium','firefox','webkit']){
    const browser = await playwright[name].launch();
    try {
      const {page,faults} = await offline(browser,1280);
      const result = await page.evaluate(inspectOrigins);
      for(const [check,passed] of Object.entries(result))assert.ok(passed,name+' '+check);
      assert.deepEqual(faults,[]);
      console.log(name,'sheet origin checks passed');
    } finally { await browser.close(); }
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
