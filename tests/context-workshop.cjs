// Run the standalone workshop in each installed browser with HTTP(S) blocked.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const playwright = require('playwright-core');
const {offline, download, open, selectGlyph, propose} = require('./project.cjs');

const [output = 'build/06/02/workshop', selection = 'chromium,firefox,webkit'] = process.argv.slice(2);
const phrase = 'HIM HIM HIM  HHHHHHH hh åå ÆÆ ØØ AH EH IH OH UH';
const plain = [...phrase].map(() => 0);
const varied = [
  [0,0,0],[1,0,0],[2,0,0],[], // Successive word initials and a double-space reset.
  [0,1,2,3,4,5,0],[1,0],[0,1],[1,0],[0,1],
  [0,1],[0,2],[0,3],[0,4],[0,5],
].flatMap((word,i)=>i?[0,...word]:word);
assert.equal(varied.length, phrase.length);
const press = (page, selector) => page.locator(selector).press('Enter');
const save = page => download(page, '#saveProject');
const parse = file => JSON.parse(file.bytes);
const context = '#contextEnabled';

async function select(page, ch) {
  if(await page.isChecked('#fullLatin')) await page.fill('#glyphSearch', ch);
  await selectGlyph(page, ch);
  assert.equal(await page.textContent('#reviewHeading'), 'Review ' + ch);
}

async function keep(page, kind, pressure) {
  await propose(page, kind);
  if(pressure !== undefined) await page.locator('#pressure').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }, pressure);
  await press(page, '#reviewKeepAlternate');
}

async function exports(page, verifyWords = false) {
  const focused = await page.locator('#save').evaluate(button => {
    button.focus();
    paint();
    return !button.disabled && document.activeElement === button;
  });
  assert.ok(focused, 'repainting a valid proof keeps keyboard focus on Save SVG');
  const [file] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  const svg = fs.readFileSync(await file.path());
  await press(page, '#export');
  await page.waitForFunction(() => document.querySelector('#exportProof').style.fontFamily === 'CurrentProof');
  assert.equal(await page.locator('#exportProof').evaluate(node => getComputedStyle(node).fontFeatureSettings), '"calt" 0');
  const sample = page.locator('#exportContextProof');
  if(await sample.isVisible()) {
    assert.equal(await sample.textContent(), phrase);
    const browser = page.context().browser().browserType().name();
    const webkit = browser === 'webkit';
    const widths = await sample.evaluate((node, checkWebKit) => {
      const text = node.textContent;
      const span = document.createElement('span');
      Object.assign(span.style, {display: 'inline-block', whiteSpace: 'pre'});
      node.append(span);
      function measure(content, value) {
        span.textContent = content;
        span.style.fontFeatureSettings = '"calt" ' + value;
        return span.getBoundingClientRect().width;
      }
      const result = {normal: measure(text, 1), nominal: measure(text, 0)};
      if(checkWebKit) {
        // Both separators map to the same glyph. WebKit undercounts a seeded
        // word with ordinary spaces even though it paints the alternate.
        result.nonbreaking = measure(text.replaceAll(' ', '\u00a0'), 1);
        result.suffix = measure(text.split('  ').at(-1), 1);
      }
      span.remove();
      return result;
    }, webkit);
    const width = Number(/viewBox="0 -?\d+ (\d+)/.exec(svg.toString())[1]);
    const shaped = webkit ? widths.nonbreaking : widths.normal;
    assert.ok(Math.abs(shaped - width * 0.032) < 0.2, `${shaped} != SVG width ${width * 0.032}`);
    assert.notEqual(widths.normal, widths.nominal, 'font dialog must actually shape with calt');
    if(webkit) {
      const suffix = await sample.evaluate(node => layout(false, node.textContent.split('  ').at(-1)).width);
      assert.ok(Math.abs(widths.suffix - suffix * 0.032) < 0.2, 'WebKit advances within the run');
    }
    if(verifyWords) {
      await sample.evaluate(node => {
        const span = document.createElement('span');
        span.id = 'wordRotationTest';
        Object.assign(span.style, {display: 'block', width: '235px', height: '48px', whiteSpace: 'pre'});
        span.textContent = node.textContent.split('  ')[0];
        node.append(span);
      });
      const words = page.locator('#wordRotationTest');
      const rendered = [];
      for(const value of ['0','1']) {
        await words.evaluate((node, setting) => node.style.fontFeatureSettings = '"calt" ' + setting, value);
        rendered.push(await words.screenshot({path: path.join(output, `words-${browser}-${value}.png`)}));
      }
      assert.notDeepEqual(...rendered, 'font dialog paints word rotation in HIM HIM HIM');
      await words.evaluate(node => node.remove());
    }
  }
  const ttf = (await download(page, '#fontForm button[type=submit]')).bytes;
  return {svg, ttf};
}

async function checkSvg(page, bytes, choices) {
  const {drawings, exported, live, width} = await page.evaluate(({text, xml, choices}) => {
    const expected = [];
    let x = 0;
    for(const [i, ch] of [...text].entries()) {
      if(ch === ' ') { x += 290; continue; }
      const g = choices[i] ? unpack(contextRecords(ch)[choices[i] - 1]).get(ch) : face.glyphs.get(ch);
      expected.push([g.d, `translate(${x} 0)`]);
      x += g.advance;
    }
    const svg = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
    const read = nodes => [...nodes].map(g => [g.firstElementChild.getAttribute('d'), g.getAttribute('transform')]);
    return {
      drawings: expected,
      exported: read(svg.querySelectorAll('g')),
      live: read(document.querySelectorAll('#art svg > g > g')),
      width: [svg.getAttribute('viewBox').split(' ')[2], String(x)]
    };
  }, {text: phrase, xml: bytes.toString(), choices});
  assert.deepEqual(exported, drawings, 'SVG must use each selected outline and advance');
  assert.deepEqual(live, drawings, 'live proof must use the same outlines and advances');
  assert.equal(...width);
}

async function reject(page, saved, svg) {
  const original = parse(saved);
  const snapshot = await page.evaluate(() => captureProject());
  const savedH = original.review.context.forms.H;
  const variant = change => {
    const project = structuredClone(original);
    change(project.review.context, project.review);
    return project;
  };
  function longForm(ch) {
    const count = 16000, record = [ch.codePointAt(0), 800, count, 1];
    for(let i = 0; i < count; i++) record.push(50 + i % 4, 600, i === count - 1 ? 3 : 1);
    return record;
  }
  const malformed = [
    ['invalid contextual alternates', variant(c => c.enabled = 'true')],
    ['invalid alternate letter', variant(c => c.forms['!'] = c.forms.H)],
    ['too many forms', variant(c => c.forms.H.push(c.forms.H[0]))],
    ['invalid drawing record', variant(c => c.forms.H[0][0] = 65)],
    ['invalid drawing point', variant(c => c.forms.H[0][6] = 4)],
    ['invalid drawing contour', variant(c => c.forms.H[0][9] = 3)],
    ['duplicate alternate outlines', variant(c => c.forms.H[1] = savedH[0].map((value, i) => i === 1 ? value + 1 : value))],
    ['duplicate alternate outlines', variant((c, r) => {
      r.edits.H = {accepted: c.forms.H[0], options: {kind: 'Wide', pressure: 50, symmetric: true, crossing: false}};
    })],
    ['duplicate alternate outlines', variant((c, r) => {
      r.edits.H = {locked: c.forms.H[0]};
    })],
    ['too much drawing data', variant(c => c.forms = Object.fromEntries([..."ABCDEFGHIJKLM"].map(ch => [ch, [longForm(ch)]])))],
    ['version 4', {...original, version: 3}],
  ];
  for(const [message, project] of malformed) {
    await open(page, {name: 'malformed.fontur', bytes: Buffer.from(JSON.stringify(project))}, message);
    assert.deepEqual(await page.evaluate(() => captureProject()), snapshot, message);
  }
  await checkSvg(page, svg, varied);
}

async function inspectFonts(page, enabled, disabled, project, dest) {
  fs.mkdirSync(dest, {recursive: true});
  fs.writeFileSync(path.join(dest, 'workshop.ttf'), enabled.ttf);
  fs.writeFileSync(path.join(dest, 'workshop-base.ttf'), disabled.ttf);
  const alternates = await page.evaluate(() => {
    const records = face.context.packet;
    const forms = [];
    for(let i = 0; i < records.length;) {
      const end = i + 4 + 3 * records[i + 2];
      forms.push(Array.from(records.slice(i, end)));
      i = end;
    }
    return forms;
  });
  fs.writeFileSync(path.join(dest, 'context.json'), JSON.stringify([
    {name: 'workshop', alternates, previews: [[phrase, varied]]},
  ]));
  assert.equal(alternates.length, 9);
  fs.writeFileSync(path.join(dest, 'workshop.fontur'), project.bytes);
  fs.writeFileSync(path.join(dest, 'workshop.svg'), enabled.svg);
  execFileSync('python3', ['-B', path.join(__dirname, 'check-context.py'), dest], {stdio: 'inherit'});
}

async function exercise(browser, width) {
  const {context: session, page, faults} = await offline(browser, width);
  page.setDefaultTimeout(10000);
  const name = browser.browserType().name();
  try {
    assert.equal(await page.isChecked(context), false);
    await page.fill('#text', phrase);
    await press(page, '#reviewToggle');
    await select(page, 'K');
    assert.ok(await page.isHidden('#reviewKinds'), 'source drawing remains protected');
    await select(page, 'M');
    await propose(page, 'Wide');
    const accepted = await page.getAttribute('#reviewProposed path[fill]', 'd');
    await press(page, '#reviewAccept');
    assert.equal(await page.getAttribute('#reviewCurrent path[fill]', 'd'), accepted);
    await propose(page, 'Wide');
    await press(page, '#reviewKeepAlternate');
    assert.match(await page.textContent('#toast'), /matches the current drawing/);
    await press(page, '#reviewDiscard');
    const original = await exports(page);
    const legacy = await save(page);
    assert.equal(parse(legacy).version, 3);
    await select(page, 'H');
    await propose(page, 'Wide');
    const draft = await page.getAttribute('#reviewProposed path[fill]', 'd');
    assert.ok(await page.locator('#art svg > g > g path').evaluateAll((nodes, d) => nodes.some(n => n.getAttribute('d') === d), draft));
    assert.deepEqual(await exports(page), original, 'pending proposals stay out of exports');
    await press(page, '#reviewKeepAlternate');
    assert.ok(await page.isChecked(context));
    assert.equal(await page.inputValue('#text'), phrase);
    assert.equal(await page.textContent('#contextExampleLabel'), 'In context · HH');
    await propose(page, 'Wide');
    await press(page, '#reviewKeepAlternate');
    assert.match(await page.textContent('#toast'), /already saved/);
    await press(page, '#reviewAccept');
    assert.match(await page.textContent('#toast'), /matching alternate/);
    await press(page, '#reviewDiscard');
    await keep(page, 'Narrow');
    await keep(page, 'Pen', 24);
    await keep(page, 'Pen', 61);
    await keep(page, 'Pen', 86);
    await keep(page, 'Pen', 97);
    assert.match(await page.textContent('#toast'), /Remove an alternate/);
    await press(page, '#reviewDiscard');
    assert.equal(await page.locator('#contextForms li').count(), 5);
    for(const ch of ['h', 'å', 'Æ', 'Ø']) {
      await select(page, ch);
      await keep(page, 'Wide');
    }
    await select(page, 'H');
    await press(page, '#reviewLock');
    assert.ok(await page.isHidden('#reviewKinds'));
    const h = await page.evaluate(() => Array.from(face.records.get('H')));
    await page.locator('#space').press('End');
    await page.waitForFunction(() => document.querySelector('output[for=space]').textContent === '230 / 1000 em');
    assert.deepEqual(await page.evaluate(() => Array.from(face.records.get('H'))), h);
    await page.locator('#space').evaluate(input => {
      input.value = input.defaultValue;
      input.dispatchEvent(new Event('input'));
    });
    await page.waitForFunction(() => document.querySelector('output[for=space]').textContent === '56 / 1000 em');
    await page.uncheck('#fullLatin');
    assert.equal(await page.locator('#contextForms li').count(), 5);
    assert.equal(await page.evaluate(() => face.context.forms.has('h')), false);
    await page.check('#fullLatin');
    assert.equal(await page.evaluate(() => face.context.forms.has('h')), true);

    await page.selectOption('#style', '1');
    await page.waitForFunction(() => reviewState.source === '1');
    assert.equal(await page.isChecked(context), false);
    await page.selectOption('#style', '0');
    await page.waitForFunction(() => reviewState.source === '0');
    assert.ok(await page.isChecked(context));
    assert.equal(await page.inputValue('#text'), phrase);

    await page.fill('#labels', '-ONTUR');
    assert.equal(await page.isChecked(context), false);
    await page.check(context);
    await page.fill('#labels', 'KONTUR');
    await page.fill('#text', phrase);
    await select(page, 'H');
    assert.ok(await page.isChecked(context));
    const enabled = await exports(page, true);
    await checkSvg(page, enabled.svg, varied);
    assert.notDeepEqual(enabled.svg, original.svg);
    assert.notDeepEqual(enabled.ttf, original.ttf);

    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const toggle = await page.locator(context).boundingBox();
    assert.ok(toggle.x >= 0 && toggle.x + toggle.width <= width);
    if(name === 'chromium') {
      await page.locator('#toast').waitFor({state: 'hidden'});
      await page.locator('#reviewHeading').click();
      await page.screenshot({path: path.join(output, 'workshop.png'), fullPage: true});
    }
    const project = await save(page), data = parse(project);
    assert.equal(data.version, 4);
    assert.equal(data.review.context.enabled, true);
    assert.equal(data.review.workspaces['-ONTUR'].context.enabled, true);
    assert.equal(data.review.context.forms.H.length, 5);
    assert.deepEqual(data.review.edits.H.locked, h);
    assert.equal(data.review.edits.H.accepted, undefined);
    assert.deepEqual(data.review.edits.M, parse(legacy).review.edits.M);

    await page.uncheck(context);
    assert.match(await page.textContent('#contextExampleLabel'), /Base drawing/);
    assert.equal(await page.locator('#contextForms li').count(), 5);
    assert.equal(await page.inputValue('#text'), phrase);
    const disabled = await exports(page);
    await checkSvg(page, disabled.svg, plain);
    assert.deepEqual(disabled, original);
    const savedOff = await save(page);
    assert.deepEqual(parse(savedOff).review.context, {...data.review.context, enabled: false});

    await open(page, legacy);
    assert.equal(await page.isChecked(context), false);
    assert.deepEqual(await exports(page), original);
    await open(page, savedOff);
    assert.equal(await page.isChecked(context), false);
    assert.deepEqual((await save(page)).bytes, savedOff.bytes);
    assert.deepEqual(await exports(page), disabled);
    await open(page, project);
    assert.ok(await page.isChecked(context));
    assert.deepEqual((await save(page)).bytes, project.bytes);
    assert.deepEqual(await exports(page), enabled);
    await reject(page, project, enabled.svg);
    if(name === 'chromium') await inspectFonts(page, enabled, disabled, project, output);

    await page.getByRole('button', {name: 'Remove alternate 1 for H', exact: true}).press('Enter');
    const edited = await page.evaluate(() => captureProject());
    assert.deepEqual(edited.review.context.forms.H, data.review.context.forms.H.slice(1));
    assert.deepEqual(edited.review.edits.H.locked, h);
    assert.equal(await page.inputValue('#text'), phrase);
    assert.deepEqual(faults, [], 'standalone page errors or HTTP requests');
    console.log(`${name} ${width}px: 9 saved alternates, actual calt preview, matching SVG advances, disabled compatibility, project validation and round trips`);
  } finally { await session.close(); }
}

async function main() {
  fs.mkdirSync(output, {recursive: true});
  for(const name of selection.split(',')) {
    const browser = await playwright[name].launch();
    try { await exercise(browser, name === 'chromium' ? 1220 : 320); }
    finally { await browser.close(); }
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
