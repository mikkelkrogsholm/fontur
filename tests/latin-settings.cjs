// Export fresh Latin packets from the standalone workshop without reference fonts.
// Then run python3 tests/check-latin.py build/05/checks/settings.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

const workshop = pathToFileURL(path.resolve(__dirname, '../Fontur.html')).href;
const output = process.argv[2] || 'build/05/checks/settings';
const samples = ['Kontur', 'Slab', 'Relay'];
const core = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ0123456789.,:-!?@';
// Options follow the UI ranges: space, width, crossbar width and crossbar height.
const settings = [
  ['default',         28,  90,  82, 49],
  ['spacing-min',      0,  90,  82, 49],
  ['spacing-max',    115,  90,  82, 49],
  ['width-min',       28,  65,  82, 49],
  ['width-max',       28, 125,  82, 49],
  ['crossbar-short',  28,  90,  35, 49],
  ['crossbar-long',   28,  90, 100, 49],
  ['crossbar-low',    28,  90,  82, 31],
  ['crossbar-high',   28,  90,  82, 66],
  ['compact',          0,  65,  35, 31],
  ['loose',          115, 125, 100, 66],
];

async function exportLatin({name, settings, core}) {
  const recordMap = packet => {
    const records = new Map();
    for (let at = 0; at < packet.length;) {
      const [cp, advance, count] = packet.subarray(at, at + 3);
      const end = at + 4 + 3 * count;
      if (!(count >= 3 && advance > 0 && end <= packet.length) || records.has(cp)) {
        throw Error('Invalid or repeated record U+' + cp?.toString(16));
      }
      records.set(cp, packet.subarray(at, end));
      at = end;
    }
    return records;
  };

  const raster = name !== 'Ink';
  const boxes = raster ? segment(source.dark, source.w, 128) : null;
  const results = [];
  for (const [id, space, width, arm, level] of settings) {
    const filename = raster ? name + '-' + id : name;
    try {
      const original = raster
        ? buildGlyphs(source.dark, source.w, boxes, 'KONTUR',
          [128, space, width, arm, 100 - level, 511]).packet
        : Int32Array.from(inkPacket);
      const before = recordMap(original.slice());
      if (before.size !== core.length || [...core].some(ch => !before.has(ch.codePointAt(0)))) {
        throw Error('buildGlyphs did not provide the 46 original records');
      }
      const {packet, glyphs} = expandLatin(original);
      const after = recordMap(packet);
      for (const [cp, record] of before) {
        const expanded = after.get(cp);
        if (!expanded || expanded.length !== record.length ||
            !record.every((word, i) => word === expanded[i])) {
          throw Error('Changed original record for ' + String.fromCodePoint(cp));
        }
      }
      if (after.size !== 348 || glyphs.size !== 348 ||
          [...after.keys()].some(cp => !glyphs.get(String.fromCodePoint(cp))?.d)) {
        throw Error('Expected 348 drawn records and glyphs; found ' + after.size + '/' + glyphs.size);
      }
      const bytes = trueType(packet, 'Fontur ' + filename);
      await new FontFace('Proof', bytes).load();
      results.push({filename, bytes: [...bytes]});
    } catch (error) {
      results.push({filename, error: error.message});
    }
  }
  return results;
}

async function main() {
  await fs.mkdir(output, {recursive: true});
  const browser = await chromium.launch();
  let errors = 0;
  try {
    const page = await browser.newPage();
    await page.goto(workshop);
    await page.waitForSelector('#glyphs button');

    async function save(results) {
      for (const {filename, bytes, error} of results) {
        if (error) {
          console.error(filename + ': ' + error);
          errors++;
          continue;
        }
        assert.ok(bytes.length);
        const file = path.join(output, filename + '.ttf');
        await fs.writeFile(file, Buffer.from(bytes));
        console.log(file);
      }
    }

    for (const [index, name] of samples.entries()) {
      if (index) await page.selectOption('#style', String(index));
      await page.waitForFunction(i => source?.url === samples[i], index);
      await save(await page.evaluate(exportLatin, {name, settings, core}));
    }
    await save(await page.evaluate(exportLatin, {name: 'Ink', settings: [['fixed']], core}));
  } finally {
    await browser.close();
  }
  process.exitCode = Number(errors > 0);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
