const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const engines = require('playwright-core');

const root = path.resolve(__dirname, '..');
const examples = {
  ink: ['Ink', 'ink', 'NORDHAVET'],
  display: ['Display', '0', 'FORM'],
  slab: ['Slab', '1', 'SØNDAG'],
  relay: ['Relay', '2', 'SIGNAL']
};
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.fontur': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.zip': 'application/zip'
};

function serveLibrary(stage) {
  return http.createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const name = pathname === '/fontur/' ? 'index.html' : pathname.slice('/fontur/'.length);
    const file = path.join(stage, name);
    if (!/^\/fontur\/(?:(?:examples\/)?[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+)?$/.test(pathname) ||
        !types[path.extname(name)] || !fs.existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': types[path.extname(name)],
      'Content-Length': fs.statSync(file).size
    });
    fs.createReadStream(file).pipe(response);
  });
}

async function checkDownload(page, selector, filename) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator(selector).click()
  ]);
  assert.equal(download.suggestedFilename(), path.basename(filename));
  assert.deepEqual(fs.readFileSync(await download.path()), fs.readFileSync(path.join(root, 'docs', filename)));
}

async function checkFit(page) {
  await page.waitForFunction(() => {
    const samples = [...document.querySelectorAll('.sample')];
    return samples.every(sample => {
      const area = sample.parentElement.getBoundingClientRect();
      const bounds = sample.getBoundingClientRect();
      return sample.style.fontSize && bounds.left >= area.left && bounds.right <= area.right &&
        bounds.top >= area.top && bounds.bottom <= area.bottom;
    });
  });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width);
}

async function run(engineName, base) {
  const browser = await engines[engineName].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    const film = page.locator('#film-image');
    const stop = page.getByRole('button', { name: 'Stop animation' });
    await stop.waitFor();
    assert.equal(await film.getAttribute('src'), 'fontur.gif');
    await stop.press('Enter');
    assert.equal(await film.getAttribute('src'), 'fontur-poster.png');
    await page.getByRole('button', { name: 'Play animation' }).press('Space');
    assert.equal(await film.getAttribute('src'), 'fontur.gif');

    const reduced = await browser.newPage({ reducedMotion: 'reduce' });
    const requested = [];
    reduced.on('request', request => requested.push(request.url()));
    await reduced.goto(base);
    await reduced.getByRole('button', { name: 'Play animation' }).waitFor();
    assert.equal(await reduced.locator('#film-image').getAttribute('src'), 'fontur-poster.png');
    assert.ok(!requested.some(url => url.endsWith('/fontur.gif')));
    await reduced.getByRole('button', { name: 'Play animation' }).click();
    assert.equal(await reduced.locator('#film-image').getAttribute('src'), 'fontur.gif');
    await reduced.close();

    const input = page.getByLabel('Try your text');
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() =>
      [...document.fonts].map(font => [font.family, font.status]).sort()
    );
    assert.deepEqual(loaded, Object.values(examples).map(([name]) => [name, 'loaded']).sort());
    await checkFit(page);
    assert.deepEqual(await page.locator('.sample').allTextContents(), Object.values(examples).map(values => values[2]));

    await input.fill('nordhavet');
    await page.waitForFunction(() => [...document.querySelectorAll('.sample')]
      .every(sample => sample.textContent === 'NORDHAVET'));
    await input.fill('international');
    await page.waitForFunction(() => [...document.querySelectorAll('.sample')]
      .every(sample => sample.textContent === 'INTERNATIONAL'));

    const phrase = 'BLÅBÆR Ø 29,95: JA-NEJ!?@';
    await input.fill(phrase.toLowerCase());
    await page.waitForFunction(text => [...document.querySelectorAll('.sample')]
      .every(sample => sample.textContent.replace(/\n/g, ' ') === text), phrase);
    await input.fill('blåbær 🙂 é ß');
    assert.match(await page.getByRole('status').textContent(), /🙂.*é.*ß/);
    assert.equal(await input.getAttribute('aria-invalid'), 'true');
    assert.equal((await page.locator('#ink .sample').textContent()).replace(/\n/g, ' '), phrase);

    for (const [id, [name, value]] of Object.entries(examples)) {
      const selector = `#${id} .workshop-link`;
      const href = await page.getAttribute(selector, 'href');
      assert.equal(href, `Fontur.html#${id}?text=${encodeURIComponent(phrase)}`);
      const workshop = await browser.newPage();
      await workshop.goto(new URL(href, base).href);
      await workshop.waitForSelector('#art svg');
      assert.equal(await workshop.inputValue('#style'), value);
      assert.equal(await workshop.inputValue('#text'), phrase);
      assert.equal(new URL(workshop.url()).search, '');
      await workshop.close();

      const download = `#${id} a[download]`;
      await checkDownload(page, download, `Fontur-${name}.ttf`);
    }
    await checkDownload(page, '#library .section-head a[download]', 'Fontur-Fonts.zip');
    for (const name of ['letters.png', 'letters.svg', 'Trace.fontur', 'Hello.fontur']) {
      const file = `examples/${name}`;
      await checkDownload(page, `a[href="${file}"]`, file);
    }

    const projectPage = await browser.newPage();
    await projectPage.goto(new URL('Fontur.html', base).href);
    for (const [file, text, alternates] of [['Trace.fontur', 'FONTUR', {}], ['Hello.fontur', 'Hello Hello Hello', { H: 2, l: 2 }]]) {
      const [chooser] = await Promise.all([
        projectPage.waitForEvent('filechooser'),
        projectPage.getByRole('button', { name: 'Open project' }).press('Enter')
      ]);
      await chooser.setFiles(path.join(root, 'docs', 'examples', file));
      await projectPage.waitForFunction(text => document.querySelector('#text').value === text, text);
      assert.equal(await projectPage.locator('#contextEnabled').isChecked(), Object.keys(alternates).length > 0);
      assert.equal(await projectPage.locator('#glyphCount').textContent(), '348');
      const saved = await projectPage.evaluate(() => Object.fromEntries(
        Object.entries(reviewWorkspace().context?.forms ?? {}).map(([letter, forms]) => [letter, forms.length])
      ));
      assert.deepEqual(saved, alternates);
    }
    await projectPage.close();

    await page.getByRole('button', { name: 'Reset' }).click();
    assert.equal(await input.inputValue(), '');
    assert.equal(await page.getByRole('status').textContent(), '');
    assert.ok(await input.evaluate(el => el === document.activeElement));
    for (const [id, [, , defaults]] of Object.entries(examples)) {
      await page.waitForFunction(({ id, defaults }) =>
        document.querySelector(`#${id} .sample`).textContent === defaults, { id, defaults });
      assert.equal(await page.getAttribute(`#${id} .workshop-link`, 'href'), `Fontur.html#${id}?text=${encodeURIComponent(defaults)}`);
    }

    await page.setViewportSize({ width: 320, height: 740 });
    await checkFit(page);
    assert.equal(await page.locator('.spread').evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length), 1);
    const longWord = 'W'.repeat(48);
    await input.fill(longWord);
    await page.waitForFunction(text => [...document.querySelectorAll('.sample')]
      .every(sample => sample.textContent.replace(/\n/g, '') === text), longWord);
    await checkFit(page);
    assert.equal(await page.locator('.sample').count(), 4);
    assert.deepEqual(errors, []);

    const offline = await browser.newPage({ javaScriptEnabled: false });
    await offline.goto(`${base}#ink`);
    assert.equal(await offline.locator(':target').getAttribute('id'), 'ink');
    assert.equal(await offline.locator('#film-image').getAttribute('src'), 'fontur-poster.png');
    assert.equal(await offline.locator('#film-control').isVisible(), false);
    assert.equal(await offline.locator('#ink .sample').textContent(), 'NORDHAVET');
    assert.equal(await offline.locator('#ink .workshop-link').getAttribute('href'), 'Fontur.html#ink?text=NORDHAVET');
    await checkDownload(offline, '#ink a[download]', 'Fontur-Ink.ttf');
    await checkDownload(offline, '.making-actions a[download]', 'Fontur.zip');
    console.log(`${engineName}: film controls, reduced motion, fonts, downloads, example projects, workshop links and 320px fit passed`);
  } finally {
    await browser.close();
  }
}

async function main() {
  const build = path.join(root, 'build');
  fs.mkdirSync(build, { recursive: true });
  const stage = fs.mkdtempSync(path.join(build, 'library-test-'));
  const server = serveLibrary(stage);
  try {
    execFileSync(path.join(root, 'stage-site.sh'), [stage]);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}/fontur/`;
    const targets = process.argv.slice(2);
    for (const engine of targets.length ? targets : ['chromium']) {
      assert.ok(['chromium', 'firefox', 'webkit'].includes(engine), `Unknown engine ${engine}`);
      await run(engine, base);
    }
  } finally {
    server.close();
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
