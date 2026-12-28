// Exercise local alternate artwork import through the standalone workshop.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const playwright = require('playwright-core');
const {offline, download, open, selectGlyph} = require('./project.cjs');

const [output = 'build/06/04/import', browsers = 'chromium,firefox,webkit'] = process.argv.slice(2);
const phrase = 'KK jj';
const importButton = '#reviewImportAlternate';
const proposed = '#reviewProposedFigure';
const keep = '#reviewKeepAlternate';
const press = (page, selector) => page.locator(selector).press('Enter');
const svg = (name, drawing) => ({
  name: name + '.svg', mimeType: 'image/svg+xml',
  buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="245">'+drawing+'</svg>')
});
const capital = svg('alternate-capital', '<path d="M22 30h25v170H22zM65 100l65-70h28l-71 83 70 87h-30l-62-76z"/>');
const descender = svg('alternate-descender', '<circle cx="87" cy="27" r="14"/><path d="M75 58h25v106q0 54-49 54H25v-25h20q30 0 30-29Z"/>');

async function select(page, ch) {
  await page.fill('#glyphSearch', ch);
  await selectGlyph(page, ch);
  assert.equal(await page.textContent('#reviewHeading'), 'Review ' + ch);
}

async function choose(page, file) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), press(page, importButton)]);
  await chooser.setFiles(file);
}

async function inspectDraft(page, ch) {
  await page.locator(proposed).waitFor();
  assert.match(await page.textContent('#reviewProposedCaption'), /^Imported/);
  assert.ok(await page.isHidden('#reviewAccept'));
  assert.ok(await page.locator(keep).isVisible());
  const {base, alternate, drawing, proof} = await page.evaluate(ch => ({
    base: Array.from(face.records.get(ch)), alternate: Array.from(reviewDraft.record), drawing: reviewDraft.glyph.d,
    proof: [...document.querySelectorAll('#art svg > g > g path')].map(node => node.getAttribute('d'))
  }), ch);
  const dimensions = record => {
    const xs = [], ys = [];
    for(let i = 4; i < record.length; i += 3) { xs.push(record[i]); ys.push(record[i+1]); }
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  };
  const [left, right, low, high] = dimensions(base);
  const [altLeft, altRight, altLow, altHigh] = dimensions(alternate);
  assert.deepEqual([altLeft, altLow, altHigh], [left, low, high]);
  assert.equal(alternate[1] - altRight, Math.max(0, base[1] - right));
  assert.notEqual(alternate[1], base[1], 'imported advance must follow its own width');
  assert.equal(alternate[0], ch.codePointAt(0));
  assert.equal(alternate[3], 0);
  const contours = alternate.filter((word, i) => i >= 6 && i % 3 === 0 && (word & 2));
  assert.equal(contours.length, 2, 'both disconnected parts must survive tracing');
  assert.ok(proof.includes(drawing), 'current text should preview the imported outline');
  if(ch === 'j') assert.ok(altLow < 0, 'lowercase alternate must retain the descender');
  return {base, alternate};
}

async function font(page) {
  await press(page, '#export');
  await page.waitForFunction(() => document.querySelector('#exportProof').style.fontFamily === 'CurrentProof');
  if(await page.isVisible('#exportContextProof')) assert.equal(await page.textContent('#exportContextProof'), phrase);
  return (await download(page, '#fontForm button[type=submit]')).bytes;
}

async function checkSvg(page, bytes) {
  const {actual, expected} = await page.evaluate(({source, phrase}) => {
    const parsed = new DOMParser().parseFromString(source, 'image/svg+xml');
    const actual = [...parsed.querySelectorAll('g')].map(node => [node.firstElementChild.getAttribute('d'), node.getAttribute('transform')]);
    const expected = [];
    let x = 0;
    for(const [index, ch] of [...phrase].entries()) {
      if(ch === ' ') { x += 290; continue; }
      const shape = index === 1 || index === 3 ? unpack(contextRecords(ch)[0]).get(ch) : face.glyphs.get(ch);
      expected.push([shape.d, `translate(${x} 0)`]);
      x += shape.advance;
    }
    return {actual, expected};
  }, {source: bytes.toString(), phrase});
  assert.deepEqual(actual, expected);
}

async function reject(page, file, message) {
  const before = await page.evaluate(() => captureProject());
  await choose(page, file);
  await page.waitForFunction(text => !document.querySelector('#toast').hidden &&
    document.querySelector('#toast').textContent.includes(text), message);
  assert.deepEqual(await page.evaluate(() => captureProject()), before);
  assert.ok(await page.isHidden(proposed));
}

async function staleImport(page) {
  await page.evaluate(() => {
    window.originalReadImage = readImage;
    readImage = async url => {
      const result = await window.originalReadImage(url);
      if(url.startsWith('blob:')) await new Promise(resolve => {window.releaseAlternateImport = resolve;});
      return result;
    };
  });
  await choose(page, capital);
  await page.waitForFunction(() => window.releaseAlternateImport);
  await select(page, 'H');
  await select(page, 'K');
  await page.evaluate(async () => {
    window.releaseAlternateImport();
    readImage = window.originalReadImage;
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  assert.ok(await page.isHidden(proposed), 'a stale file read must not open a draft after returning to a letter');
}

async function checkRasterFormats(page) {
  const images = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), {width: 180, height: 245});
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'black';
    ctx.fillRect(35, 40, 16, 150);
    ctx.beginPath();
    ctx.moveTo(65, 110);
    ctx.lineTo(120, 40);
    ctx.lineTo(143, 40);
    ctx.lineTo(89, 113);
    ctx.lineTo(143, 190);
    ctx.lineTo(119, 190);
    ctx.closePath();
    ctx.fill();
    return ['png', 'jpeg', 'webp'].map(format => [format, canvas.toDataURL('image/' + format)]);
  });
  for(const [format, data] of images) {
    const mimeType = 'image/' + format;
    assert.ok(data.startsWith('data:' + mimeType + ';base64,'));
    await choose(page, {name: 'raster-capital.' + format, mimeType, buffer: Buffer.from(data.split(',')[1], 'base64')});
    await inspectDraft(page, 'K');
    await press(page, '#reviewDiscard');
  }
}

async function exercise(browser, width) {
  const name = browser.browserType().name();
  const {context, page, faults} = await offline(browser, width);
  const result = {};
  page.setDefaultTimeout(10000);
  try {
    await page.fill('#text', phrase);
    const baseSvg = (await download(page, '#save')).bytes;
    const baseTtf = await font(page);
    await press(page, '#reviewToggle');
    await select(page, 'K');
    await press(page, '#reviewLock');
    assert.match(await page.textContent('#reviewStatus'), /Protected source · Locked/);
    assert.ok(await page.isHidden('#reviewKinds'));
    const button = await page.locator(importButton).boundingBox();
    assert.ok(button && button.x >= 0 && button.x + button.width <= width);
    await staleImport(page);
    await choose(page, capital);
    const upper = await inspectDraft(page, 'K');
    assert.deepEqual((await download(page, '#save')).bytes, baseSvg, 'the draft must stay out of exports');
    await press(page, '#reviewDiscard');
    assert.ok(await page.isHidden(proposed));
    await choose(page, capital);
    await inspectDraft(page, 'K');
    await press(page, keep);
    assert.deepEqual(await page.evaluate(() => Array.from(face.records.get('K'))), upper.base);
    assert.match(await page.textContent('#reviewStatus'), /Protected source · Locked/);
    await reject(page, capital, 'already saved');
    await reject(page, svg('blank', ''), 'Could not trace a usable glyph');
    await reject(page, {name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not a PNG')}, 'Could not decode');
    if(name === 'chromium') await reject(page, {
      name: 'oversize.svg', mimeType: 'image/svg+xml', buffer: Buffer.alloc(12*1024*1024 + 1)
    }, 'smaller than 12 MB');

    await select(page, 'j');
    await choose(page, descender);
    const lower = await inspectDraft(page, 'j');
    await press(page, keep);
    assert.equal(await page.inputValue('#text'), phrase);
    result.svg = (await download(page, '#save')).bytes;
    await checkSvg(page, result.svg);
    result.ttf = await font(page);
    assert.notDeepEqual(result.ttf, baseTtf);
    result.project = await download(page, '#saveProject');
    const data = JSON.parse(result.project.bytes);
    assert.equal(data.version, 4);
    assert.equal(data.review.context.enabled, true);
    assert.deepEqual(data.review.context.forms, {K: [upper.alternate], j: [lower.alternate]});
    assert.deepEqual(data.review.edits.K.locked, upper.base);
    assert.equal(data.review.edits.j, undefined);
    assert.equal(data.image, null);
    assert.doesNotMatch(result.project.bytes.toString(), /alternate-capital|alternate-descender|blob:|image\/svg/);

    await page.selectOption('#style', 'ink');
    await page.waitForFunction(() => reviewState.source === 'ink');
    await select(page, 'K');
    await choose(page, capital);
    const fixed = await inspectDraft(page, 'K');
    await press(page, keep);
    assert.equal(fixed.base[3], 0);
    assert.deepEqual(await page.evaluate(() => Array.from(face.records.get('K'))), fixed.base);
    assert.deepEqual(await page.evaluate(() => captureProject().review.context.forms.K), [fixed.alternate]);

    if(name === 'chromium') {
      await checkRasterFormats(page);
      fs.writeFileSync(path.join(output, 'imported.ttf'), result.ttf);
      fs.writeFileSync(path.join(output, 'imported-base.ttf'), baseTtf);
      fs.writeFileSync(path.join(output, 'imported.svg'), result.svg);
      fs.writeFileSync(path.join(output, 'imported.fontur'), result.project.bytes);
      fs.writeFileSync(path.join(output, 'context.json'), JSON.stringify([
        {name: 'imported', alternates: [upper.alternate, lower.alternate], previews: [[phrase, [0,1,0,1,0]]]},
      ]));
      execFileSync('python3', ['-B', path.join(__dirname, 'check-context.py'), output], {stdio: 'inherit'});
    }
    assert.deepEqual(faults, [], 'HTTP requests or uncaught errors while offline');
  } finally { await context.close(); }
  return result;
}

async function replay(browser, width, original) {
  const {context, page, faults} = await offline(browser, width);
  page.setDefaultTimeout(10000);
  try {
    await open(page, original.project);
    assert.ok(await page.isChecked('#contextEnabled'));
    assert.equal(await page.inputValue('#text'), phrase);
    assert.deepEqual((await download(page, '#saveProject')).bytes, original.project.bytes);
    const bytes = (await download(page, '#save')).bytes;
    assert.deepEqual(bytes, original.svg);
    await checkSvg(page, bytes);
    assert.deepEqual(await font(page), original.ttf);
    assert.deepEqual(faults, [], 'HTTP requests or uncaught errors while offline');
  } finally { await context.close(); }
}

async function main() {
  fs.mkdirSync(output, {recursive: true});
  let first;
  for(const name of browsers.split(',')) {
    const browser = await playwright[name].launch();
    try {
      const width = name === 'chromium' ? 1200 : 320;
      const authored = await exercise(browser, width);
      first ??= authored;
      await replay(browser, width, first);
      console.log(`${name} ${width}px: protected and locked source, fixed Ink, lowercase descender, stale and invalid files, and byte-exact offline reload`);
    } finally { await browser.close(); }
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
