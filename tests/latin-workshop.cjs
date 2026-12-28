// Run from the repository root with the built standalone Fontur.html.
// node tests/latin-workshop.cjs [build/05/workshop] [tests/designs/five.json]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {gunzipSync} = require('node:zlib');
const playwright = require('playwright-core');
const {offline, download, open, exportsFor, record, selectGlyph, propose} = require('./project.cjs');

const [output = 'build/05/workshop', manifest = 'tests/designs/five.json'] = process.argv.slice(2);
const engines = ['chromium', 'firefox', 'webkit'];
const widths = [1360, 320];
const fixtures = [
  {id: 'Display', source: 'display', family: 'Fontur Display Latin'},
  {id: 'Ink', source: 'ink', family: 'Fontur Ink Latin Workshop'},
  {id: 'KONTUR', source: 'custom', family: 'Fontur Custom Latin'},
];
const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ';
const lower = 'abcdefghijklmnopqrstuvwxyzæøå';
const core = upper + '0123456789.,:-!?@';
const range = (first, last) => Array.from({length: last - first + 1}, (_, i) => String.fromCodePoint(first + i));
const drawings = [...range(0x21, 0x7e), ...range(0xa1, 0x17f), ...'ȘșȚțẞ–—‘’‚“”„•…‹›€−∞≠≤≥≈√™‰†‡←→'];
const proof = 'Åå Ææ Øø Blåbærgrød – 29,95 € Ůș';
const special = `A\u030a <&>"' ø\u00a0e\u00adn`;
const kontur = fs.readFileSync('examples/kontur.svg');
const konturDataUrl = 'data:image/svg+xml;base64,' + kontur.toString('base64');
const groupNames = ['Uppercase', 'Lowercase', 'Accented capitals', 'Accented lowercase', 'Numbers', 'Punctuation & symbols'];

const press = (page, selector) => page.locator(selector).press('Enter');
const glyphs = page => page.locator('#glyphs button').evaluateAll(nodes => nodes.map(node => node.dataset.char));

async function checkCoverage(page) {
  assert.ok(await page.locator('#fullLatin').isChecked());
  assert.ok(await page.locator('#latinBrowse').isVisible());
  assert.equal(await page.textContent('#glyphCount'), '348');
  assert.equal(await page.textContent('#latinCoverage'), '350 characters · 348 drawings · 2 spaces');
}

async function find(page, query, expected) {
  await page.fill('#glyphSearch', query);
  assert.deepEqual(await glyphs(page), expected === undefined ? [] : [expected]);
  assert.equal(await page.textContent('#glyphSearchStatus'), expected === undefined ? 'No matching glyph.' : '1 glyph found');
}

async function review(page, ch, search = ch) {
  await find(page, search, ch);
  await selectGlyph(page, ch);
  assert.equal(await page.textContent('#reviewHeading'), 'Review ' + ch);
  assert.equal(await page.locator('#glyphs button').getAttribute('aria-pressed'), 'true');
}

async function fit(page, width) {
  const controls = ['#open', '#openProject', '#saveProject', '#save', '#export', '#fullLatin', '#reviewToggle', '#glyphCategory', '#glyphSearch'];
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Document overflows at ${width}px`);
  for (const selector of controls) {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width + 0.5, `${selector} is outside ${width}px viewport`);
  }
}

async function snapshot(page) {
  return page.evaluate(() => {
    const records = {};
    for (let i = 0; i < face.packet.length;) {
      const end = i + 4 + 3 * face.packet[i + 2];
      records[String.fromCodePoint(face.packet[i])] = Array.from(face.packet.subarray(i, end));
      i = end;
    }
    return records;
  });
}

async function checkSvg(page, text, bytes, {tall = false} = {}) {
  const label = text.normalize('NFC');
  const {glyphData, svg} = await page.evaluate(({characters, xml}) => {
    const root = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
    return {
      glyphData: Object.fromEntries([...new Set(characters)].map(ch => {
        const g = face.glyphs.get(ch);
        return [ch, g && {d: g.d, advance: g.advance, ys: g.points.map(p => p.y)}];
      })),
      svg: {
        type: root.localName,
        label: root.getAttribute('aria-label'),
        frame: root.getAttribute('viewBox')?.split(' ').map(Number),
        paths: [...root.querySelectorAll('path')].map(node => [node.parentElement.getAttribute('transform'), node.getAttribute('d')]),
      },
    };
  }, {characters: label, xml: bytes.toString()});
  assert.equal(svg.type, 'svg', 'download must be well-formed SVG XML');
  assert.equal(svg.label, label);
  let advance = 0;
  const paths = [], ys = [];
  for (const ch of label) {
    if (ch === ' ' || ch === '\u00a0') { advance += 290; continue; }
    if (ch === '\u00ad' && label.length > 1) continue;
    const glyph = glyphData[ch];
    assert.ok(glyph?.d, `missing proof drawing for ${JSON.stringify(ch)}`);
    paths.push([`translate(${advance} 0)`, glyph.d]);
    ys.push(...glyph.ys);
    advance += glyph.advance;
  }
  assert.deepEqual(svg.paths, paths, 'SVG drawings and positions must match active glyphs in proof order');
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const [x, y, w, h] = svg.frame;
  assert.equal(x, 0);
  assert.equal(w, advance);
  assert.ok(y <= top && y + h >= bottom, 'SVG viewBox clips a drawing');
  if (tall) {
    assert.ok(top < -190 && bottom > 720, 'fixture must exceed the original vertical frame');
    assert.equal(y, top - 20);
    assert.equal(y + h, bottom + 20);
  }
}

async function checkFresh(page, width) {
  await checkCoverage(page);
  assert.equal(await page.inputValue('#text'), 'København');
  assert.equal(await page.inputValue('#family'), 'Fontur Display Latin');
  assert.equal(await page.getAttribute('#art svg', 'aria-label'), 'København');
  const defaultSvg = (await download(page, '#save')).bytes;
  await checkSvg(page, 'København', defaultSvg);
  fs.writeFileSync(path.join(output, `fresh-${width}.svg`), defaultSvg);
  const seen = [];
  for (const group of groupNames) {
    await page.selectOption('#glyphCategory', {label: group});
    const entries = await glyphs(page);
    assert.ok(entries.length > 0, group);
    if (group === 'Uppercase') assert.equal(entries.join(''), upper);
    if (group === 'Lowercase') assert.equal(entries.join(''), lower);
    if (group === 'Accented capitals') assert.ok(entries.includes('Ů'));
    if (group === 'Accented lowercase') assert.ok(entries.includes('ț'));
    if (group === 'Numbers') assert.ok(entries.includes('½'));
    if (group === 'Punctuation & symbols') assert.ok(entries.includes('€'));
    seen.push(...entries);
  }
  assert.deepEqual(seen.sort(), [...drawings].sort());
  await find(page, 'a\u030a', 'å');
  await page.fill('#text', '');
  await page.getByRole('button', {name: 'Append å', exact: true}).press('Enter');
  assert.equal(await page.inputValue('#text'), 'å');
  await find(page, 'U+00C5', 'Å');
  await find(page, 'u+20ac', '€');
  await find(page, 'U+00A0');
  await find(page, '🙂');
  for (const ch of lower) {
    const [shape] = await record(page, ch);
    assert.ok(shape);
    assert.notEqual(shape, (await record(page, ch.toUpperCase()))[0], `${ch} must have an independent lowercase drawing`);
  }
  await page.fill('#text', 'He🙂');
  assert.match(await page.textContent('#message'), /Missing characters.*🙂/);
  assert.ok(await page.isDisabled('#save'));
  for (const [name, text] of [['punctuation', special], ['soft-hyphen', '\u00ad'], ['tall', 'Ůș']]) {
    await page.fill('#text', text);
    assert.equal(await page.getAttribute('#art svg', 'aria-label'), text.normalize('NFC'));
    const {bytes} = await download(page, '#save');
    await checkSvg(page, text, bytes, {tall: text === 'Ůș'});
    if (text === special) assert.ok(bytes.includes('&lt;&amp;&gt;&quot;&apos;'));
    if (width === widths[0]) fs.writeFileSync(path.join(output, `fresh-${name}.svg`), bytes);
  }
  await page.fill('#glyphSearch', '');
  await page.selectOption('#glyphCategory', {label: 'Lowercase'});
  await page.fill('#text', 'København');
  await fit(page, width);
  await page.screenshot({path: path.join(output, `fresh-${width}.png`), fullPage: true});
}

async function uploadKONTUR(page, file) {
  await page.setInputFiles('#file', file);
  await page.waitForFunction(name => document.querySelector('#style').selectedOptions[0].textContent === name, file.name);
  assert.equal(await page.textContent('#found'), '6 shapes');
  await page.fill('#labels', 'KONTUR');
  assert.equal(await page.inputValue('#labels'), 'KONTUR');
  await checkCoverage(page);
}

async function exerciseReview(page) {
  const expanded = await snapshot(page);
  await page.uncheck('#fullLatin');
  const legacy = await snapshot(page);
  assert.deepEqual(Object.keys(legacy).sort(), [...core].sort());
  for (const ch of core) assert.deepEqual(expanded[ch], legacy[ch], `Full Latin changed original ${ch}`);
  await page.check('#fullLatin');
  await page.fill('#text', proof);
  await press(page, '#reviewToggle');

  await review(page, 'K');
  assert.equal(await page.textContent('#reviewStatus'), 'Protected source');
  assert.ok(await page.isHidden('#reviewKinds'));
  await press(page, '#reviewLock');
  assert.equal(await page.getAttribute('#glyphs button', 'aria-description'), 'Locked, Protected source');

  for (const [ch, upperCase, query, kind, rejected] of [
    ['å', 'Å', 'U+00E5', 'Narrow', 'Wide'],
    ['€', null, 'u+20ac', 'Wide', 'Narrow'],
  ]) {
    await review(page, ch, query);
    const before = await record(page, ch);
    const previousSvg = (await download(page, '#save')).bytes;
    assert.ok(await page.isHidden('[data-proposal=Pen]'));
    await propose(page, kind);
    const proposal = await page.getAttribute('#reviewProposed path[fill]', 'd');
    assert.ok(proposal);
    assert.notEqual(proposal, before[0]);
    const livePaths = await page.locator('#art svg path').evaluateAll(nodes => nodes.map(node => node.getAttribute('d')));
    assert.ok(livePaths.includes(proposal), `the live proof must show the pending ${ch} drawing`);
    assert.deepEqual((await download(page, '#save')).bytes, previousSvg, 'draft should affect only the live preview');
    await press(page, '#saveProject');
    await page.waitForFunction(() => document.querySelector('#toast').textContent.includes('Accept or discard'));
    await press(page, '#reviewAccept');
    const accepted = await record(page, ch);
    assert.equal(accepted[0], proposal);
    assert.notDeepEqual((await download(page, '#save')).bytes, previousSvg, 'acceptance must change the downloaded proof');
    await propose(page, rejected);
    await press(page, '#reviewDiscard');
    assert.deepEqual(await record(page, ch), accepted);
    await press(page, '#reviewLock');
    assert.equal(await page.getAttribute('#reviewLock', 'aria-pressed'), 'true');
    assert.ok(await page.isHidden('#reviewKinds'));
    if (upperCase) {
      const after = await snapshot(page);
      assert.deepEqual(after[upperCase], expanded[upperCase], `reviewing ${ch} changed ${upperCase}`);
      await review(page, upperCase);
      assert.equal(await page.getAttribute('#reviewLock', 'aria-pressed'), 'false');
    }
  }
  await review(page, 'å');
  return expanded;
}

async function save(page) {
  const file = await download(page, '#saveProject');
  assert.match(file.name, /\.fontur$/);
  return file;
}

async function checkFont(page, stem, font) {
  const filename = path.join(output, stem + '.ttf');
  fs.writeFileSync(filename, font);
  const packet = await page.evaluate(() => Array.from(face.packet));
  execFileSync('python3', ['-B', path.join(__dirname, 'check-workshop-font.py'), filename], {input: JSON.stringify(packet)});
  assert.equal(await page.evaluate(async data => {
    const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    return (await new FontFace('DownloadedWorkshop', bytes).load()).status;
  }, font.toString('base64')), 'loaded');
}

async function withOffline(browser, width, run) {
  const {context, page, faults} = await offline(browser, width);
  page.setDefaultTimeout(10000);
  try {
    await run(page);
    assert.deepEqual(faults, [], 'page errors or HTTP requests in standalone session');
  } finally { await context.close(); }
}

async function create(browser, fixture, width) {
  let result;
  await withOffline(browser, width, async page => {
    const origin = browser.browserType().name();
    if (fixture.source === 'ink') await page.selectOption('#style', 'ink');
    if (fixture.source === 'custom') {
      await uploadKONTUR(page, {name: 'kontur.svg', mimeType: 'image/svg+xml', buffer: kontur});
    }
    await checkCoverage(page);
    const originals = await exerciseReview(page);
    const beforeSettings = await snapshot(page);
    if (fixture.source !== 'ink') {
      await page.locator('#space').press('End');
      await page.waitForFunction(() => document.querySelector('output[for=space]').textContent === '230 / 1000 em');
    }
    if (fixture.source === 'custom') {
      await page.locator('#threshold').press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('output[for=threshold]').textContent === '129');
    }
    await page.uncheck('#guides');
    await press(page, '[data-view=outline]');
    const records = await snapshot(page);
    for (const ch of ['K', 'å', '€']) assert.deepEqual(records[ch], beforeSettings[ch], `${ch} did not stay locked`);
    assert.deepEqual(records.K, originals.K);
    if (fixture.source !== 'ink') assert.notDeepEqual(records.H, beforeSettings.H, 'test settings must change an unlocked drawing');
    await fit(page, width);
    const exports = await exportsFor(page, proof, fixture.family);
    await checkSvg(page, proof, exports.svg);
    const stem = `${fixture.id}-${origin}`;
    await checkFont(page, stem, exports.ttf);
    fs.writeFileSync(path.join(output, stem + '.svg'), exports.svg);
    const file = await save(page);
    fs.writeFileSync(path.join(output, stem + '.fontur'), file.bytes);
    const project = JSON.parse(file.bytes);
    assert.deepEqual([project.version, project.latin, project.source, project.review.selected], [3, true, fixture.source, 'å']);
    assert.deepEqual(project.image, fixture.source === 'custom' ? {name: 'kontur.svg', url: konturDataUrl} : null);
    if (fixture.source === 'ink') assert.equal(project.sample, null);
    else {
      const {w, h, data} = project.sample;
      assert.ok(w > 0 && h > 0);
      assert.equal(gunzipSync(Buffer.from(data, 'base64')).length, 2 * w * h);
    }
    assert.deepEqual(Object.keys(project.review.edits).sort(), ['K', 'å', '€'].sort());
    for (const [ch, kind, rejected] of [['å', 'Narrow', 'Wide'], ['€', 'Wide', 'Narrow']]) {
      const edit = project.review.edits[ch];
      assert.equal(edit.options.kind, kind);
      assert.equal(edit.discarded.kind, rejected);
      assert.deepEqual(edit.accepted, records[ch]);
      assert.deepEqual(edit.locked, records[ch]);
    }
    assert.deepEqual(project.review.edits.K.locked, records.K);

    await page.uncheck('#fullLatin');
    assert.equal(await page.textContent('#glyphCount'), '46');
    assert.ok(await page.isHidden('#latinBrowse'));
    const disabled = await save(page);
    const inactive = JSON.parse(disabled.bytes);
    assert.deepEqual([inactive.version, inactive.latin, inactive.review.edits], [3, false, project.review.edits]);
    fs.writeFileSync(path.join(output, stem + '-disabled.fontur'), disabled.bytes);
    await page.check('#fullLatin');
    await checkCoverage(page);
    assert.deepEqual(await snapshot(page), records);
    result = {file, disabled, project, exports, records};
    console.log(`${origin} ${fixture.id} ${width}px · active and disabled v3 saves · downloaded SVG and fontTools-verified TTF`);
  });
  return result;
}

async function reject(page, saved) {
  const {project, file} = saved;
  const change = (ch, edit) => ({...project, review: {...project.review, edits: {...project.review.edits, [ch]: edit}}});
  const euro = project.review.edits['€'];
  const sourceLock = project.review.edits.K;
  const cases = [
    ['read the file', '{'],
    ['invalid settings or review data', {...project, latin: 'false'}],
    ['invalid drawing record', change('€', {...euro, accepted: project.review.edits['å'].accepted})],
    ['invalid drawing point', change('€', {...euro, accepted: euro.accepted.map((word, i) => i === 6 ? 99 : word)})],
    ['locked and accepted drawings disagree', change('€', {...euro, locked: euro.locked.map((word, i) => i === 1 ? word + 1 : word)})],
    ['protected source drawing', change('K', {...sourceLock, accepted: sourceLock.locked, options: euro.options})],
    ['supplied lock does not match', change('K', {...sourceLock, locked: sourceLock.locked.map((word, i) => i === 1 ? word + 1 : word)})],
    ['invalid working sample', {...project, sample: {...project.sample, w: project.sample.w + 1}}],
    ['embedded PNG', {...project, image: {name: 'remote.png', url: 'https://example.test/remote.png'}}],
  ];
  for (const [message, value] of cases) {
    const bytes = Buffer.from(typeof value === 'string' ? value : JSON.stringify(value));
    await open(page, {name: 'malformed.fontur', bytes}, message);
    assert.deepEqual((await save(page)).bytes, file.bytes, `rejection changed the current project (${message})`);
  }
}

async function replay(browser, origin, fixture, saved, width) {
  await withOffline(browser, width, async page => {
    const target = browser.browserType().name();
    await open(page, saved.disabled);
    assert.equal(await page.locator('#fullLatin').isChecked(), false);
    assert.equal(await page.textContent('#glyphCount'), '46');
    assert.ok(await page.isHidden('#latinBrowse'));
    assert.ok(await page.isDisabled('#save'), 'mixed proof contains characters unavailable with Full Latin disabled');
    assert.deepEqual((await save(page)).bytes, saved.disabled.bytes);
    await page.check('#fullLatin');
    await checkCoverage(page);
    assert.deepEqual(await snapshot(page), saved.records);
    assert.equal(await page.textContent('#reviewHeading'), 'Review å');
    assert.deepEqual(await exportsFor(page, proof, fixture.family), saved.exports);

    if (origin === 'chromium' && target === 'firefox' && fixture.source === 'custom') {
      await page.uncheck('#danish');
      assert.ok(await page.locator('#fullLatin').isChecked());
      assert.equal(await page.textContent('#glyphCount'), '43');
      assert.match(await page.textContent('#latinCoverage'), /needs all 46 base glyphs/);
      const partial = await save(page);
      const p = JSON.parse(partial.bytes);
      assert.deepEqual([p.version, p.latin, p.review.edits], [3, true, saved.project.review.edits]);
      await open(page, partial);
      assert.equal(await page.textContent('#glyphCount'), '43');
      assert.deepEqual((await save(page)).bytes, partial.bytes);
      await page.check('#danish');
      assert.deepEqual(await snapshot(page), saved.records);
      fs.writeFileSync(path.join(output, 'KONTUR-firefox-partial.fontur'), partial.bytes);
      await page.locator('#space').press('Home');
      await page.waitForFunction(() => document.querySelector('output[for=space]').textContent === '0 / 1000 em');
      assert.notDeepEqual(await snapshot(page), saved.records);
      await page.fill('#text', 'different word');
    }

    await open(page, saved.file);
    await checkCoverage(page);
    assert.equal(await page.inputValue('#text'), proof);
    assert.equal(await page.textContent('#reviewHeading'), 'Review å');
    assert.equal(await page.getAttribute('[data-view=outline]', 'aria-pressed'), 'true');
    assert.equal(await page.locator('#guides').isChecked(), false);
    assert.deepEqual(await snapshot(page), saved.records);
    assert.deepEqual((await save(page)).bytes, saved.file.bytes);
    assert.deepEqual(await exportsFor(page, proof, fixture.family), saved.exports);
    await fit(page, width);
    if (origin === 'chromium' && target === 'firefox' && fixture.source === 'custom') {
      await reject(page, saved);
      console.log('Firefox KONTUR · unavailable Full Latin restored · nine malformed files rejected with the current project intact');
    }
    console.log(`${origin} → ${target} ${fixture.id} ${width}px · byte-exact project, SVG and TTF · zero HTTP requests`);
  });
}

async function pngPass(browser, design, index) {
  const [name, relative, digest] = design;
  const font = fs.readFileSync(path.join(process.env.FONTUR_FONTS || '/usr/share/fonts/truetype', relative));
  assert.equal(createHash('sha256').update(font).digest('hex'), digest, `unexpected local source for ${name}`);
  const width = widths[index % widths.length];
  await withOffline(browser, width, async page => {
    const png = await page.evaluate(async data => {
      const fixture = await new FontFace('WorkshopFixture', Uint8Array.from(atob(data), c => c.charCodeAt(0))).load();
      document.fonts.add(fixture);
      const canvas = Object.assign(document.createElement('canvas'), {width: 2400, height: 420});
      const ctx = canvas.getContext('2d');
      ctx.font = '325px WorkshopFixture';
      [...'KONTUR'].forEach((ch, i) => ctx.fillText(ch, i * 400 + 40, 330));
      document.fonts.delete(fixture);
      return canvas.toDataURL();
    }, font.toString('base64'));
    await uploadKONTUR(page, {name: name + '.png', mimeType: 'image/png', buffer: Buffer.from(png.split(',')[1], 'base64')});
    const text = 'København — Blåbærgrød €';
    const exports = await exportsFor(page, text, 'Fontur Custom Latin');
    await checkSvg(page, text, exports.svg);
    await checkFont(page, `PNG-${index + 1}`, exports.ttf);
    fs.writeFileSync(path.join(output, `PNG-${index + 1}.svg`), exports.svg);
    const file = await save(page);
    const project = JSON.parse(file.bytes);
    assert.deepEqual([project.version, project.latin, project.image], [3, true, {name: name + '.png', url: png}]);
    assert.ok(project.sample?.data);
    fs.writeFileSync(path.join(output, `PNG-${index + 1}.fontur`), file.bytes);
    await fit(page, width);
    console.log(`Chromium PNG ${name} ${width}px · mixed SVG and fontTools-verified TTF · zero HTTP requests`);
  });
}

async function main() {
  fs.mkdirSync(output, {recursive: true});
  const designs = JSON.parse(fs.readFileSync(manifest));
  assert.equal(designs.length, 5);
  assert.equal(new Set(designs.map(([name]) => name)).size, 5);
  const browsers = {};
  try {
    for (const engine of engines) browsers[engine] = await playwright[engine].launch();
    for (const width of widths) {
      await withOffline(browsers.chromium, width, page => checkFresh(page, width));
      console.log(`Chromium fresh ${width}px · 348 browsable drawings · NFC, XML, blank spaces, soft hyphen and tall accents`);
    }
    for (const fixture of fixtures) {
      for (const [index, origin] of engines.entries()) {
        const saved = await create(browsers[origin], fixture, widths[index % widths.length]);
        for (const [n, target] of engines.entries()) {
          if (target === origin) continue;
          // Each receiving engine reopens from two origin engines, one at each width.
          const senderIndex = index < n ? index : index - 1;
          await replay(browsers[target], origin, fixture, saved, widths[(senderIndex + n) % widths.length]);
        }
      }
    }
    for (const [index, design] of designs.entries()) await pngPass(browsers.chromium, design, index);
  } finally { await Promise.all(Object.values(browsers).map(browser => browser.close())); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
