// The reference font is local to the benchmark. Only KONTUR pixels and the
// frozen controls reach the generator.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

const range = (first, last) => String.fromCodePoint(
  ...Array.from({length: last - first + 1}, (_, i) => first + i));
const repertoire = range(0x20, 0x7e) + range(0xa0, 0xff) + range(0x100, 0x17f) +
  'ȘșȚțẞ–—‘’‚“”„•…‹›€−∞≠≤≥≈√™‰†‡←→';
const core = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ0123456789.,:-!?@';
const lower = [...repertoire].filter(c => /\p{Ll}/u.test(c));
const spaces = ' \u00a0';
const options = [128, 28, 90, 82, 51, 511];
const hash = data => createHash('sha256').update(data).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const dest = process.argv[2];
const manifest = process.argv[3] || 'tests/designs/five.json';
const fontRoot = process.env.FONTUR_FONTS || '/usr/share/fonts/truetype';
const baseline = 'docs/0.5/00-latin.json';

assert.equal(new Set(repertoire).size, 350);
assert.equal(repertoire.length, 350);
assert.equal(core.length, 46);
assert.ok(dest, 'Usage: node tests/latin.cjs build/05/NN [manifest]');
const designs = read(manifest);
assert.equal(designs.length, process.argv.includes('--report-rejected') ? 6 : 5);
assert.equal(new Set(designs.map(([name]) => name)).size, designs.length);
const frozen = fs.existsSync(baseline) ? read(baseline) : null;
if (frozen) {
  assert.equal(repertoire, frozen.repertoire);
  assert.deepEqual(options, frozen.options);
}
fs.mkdirSync(dest, {recursive: true});

function inspect(file, flags = []) {
  return JSON.parse(execFileSync('python3', [path.join(__dirname, 'latin-cmap.py'), file, ...flags],
    {maxBuffer: 16 * 1024 * 1024}));
}

async function generate({data, repertoire, core, options, sheetURL}) {
  const given = 'KONTUR';
  const ref = new FontFace('LatinReference', Uint8Array.from(atob(data), c => c.charCodeAt(0)));
  await ref.load();
  document.fonts.add(ref);

  // The KONTUR extraction, threshold and packing match tests/measure.cjs.
  const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d', {willReadFrequently: true});
  };
  const samples = [...given].map(c => {
    const ctx = canvas(620, 560);
    ctx.font = '360px LatinReference';
    ctx.fillText(c, 30, 340);
    const rgba = ctx.getImageData(0, 0, 620, 560).data;
    let top = 560, bottom = 0, left = 620, right = 0;
    for (let y = 0; y < 560; y++) for (let x = 0; x < 620; x++) {
      if (rgba[(y * 620 + x) * 4 + 3] < 128) continue;
      top = Math.min(y, top);
      bottom = Math.max(y + 1, bottom);
      left = Math.min(x, left);
      right = Math.max(x + 1, right);
    }
    if (top >= bottom || !top || right >= 620 || !left || bottom >= 560) throw Error('Clipped ' + c);
    return {image: ctx.canvas, x: left, y: top, w: right - left, h: bottom - top};
  });
  let base;
  if (sheetURL) {
    const {sheet} = readSheet(sheetURL);
    if (sheet.labels !== given) throw Error('Expected only KONTUR as vector input');
    base = sheetCall(sheet, given, options);
  } else {
    const width = samples.reduce((sum, g) => sum + g.w + 24, 0);
    const row = canvas(width, 440);
    let x = 0;
    for (const g of samples) {
      row.drawImage(g.image, g.x, g.y, g.w, g.h, x + 12, 30, g.w, g.h);
      x += g.w + 24;
    }
    const rgba = row.getImageData(0, 0, width, 440).data;
    const ink = Uint8Array.from({length: width * 440}, (_, i) => rgba[i * 4 + 3]);
    const boxes = segment(ink, width, options[0]);
    if (boxes.length !== 24) throw Error('Invalid KONTUR row');
    base = buildGlyphs(ink, width, boxes, given, options);
  }

  function records(packet) {
    if (!(packet instanceof Int32Array)) throw Error('Expected an Int32Array glyph packet');
    const result = new Map();
    for (let i = 0; i < packet.length;) {
      const c = String.fromCodePoint(packet[i]);
      const count = packet[i + 2];
      const end = i + 4 + count * 3;
      if (!repertoire.includes(c) || result.has(c) || !Number.isInteger(count) ||
          count < 0 || end > packet.length) throw Error('Invalid packet record: ' + c);
      result.set(c, packet.slice(i, end));
      i = end;
    }
    return result;
  }

  const original = records(base.packet);
  if (original.size !== core.length || [...core].some(c => !original.has(c))) {
    throw Error('Expected all 46 original records from buildGlyphs');
  }

  const expanded = typeof expandLatin === 'function';
  const {packet, glyphs} = expanded ? await expandLatin(base.packet) : base;
  const all = records(packet);
  if (!(glyphs instanceof Map) || glyphs.size !== all.size) throw Error('Expected a glyph Map');
  const decoded = unpack(packet);
  for (const [c, g] of decoded) {
    const supplied = glyphs.get(c);
    if (!supplied || supplied.d !== g.d || supplied.advance !== g.advance || supplied.count !== g.count) {
      throw Error('Glyph Map differs from packet for ' + c);
    }
  }
  for (const [c, words] of original) {
    const after = all.get(c);
    if (!after || after.length !== words.length || words.some((word, i) => word !== after[i])) {
      throw Error('Original record changed: ' + c);
    }
  }
  const ttf = trueType(packet, 'Fontur Test');
  const font = new FontFace('LatinBuilt', ttf);
  await font.load();
  document.fonts.add(font);
  window.latinTrial = {ref, font, glyphs: decoded, cap: samples[given.indexOf('T')].h};

  let advance = 0;
  let left = 0, right = 0, top = -190, bottom = 740;
  const paths = [];
  for (const c of repertoire) {
    const g = decoded.get(c);
    if (!g?.d) continue;
    paths.push('<path transform="translate(' + advance + ' 0)" d="' + g.d + '"/>');
    for (const p of g.points) {
      left = Math.min(left, advance + p.x);
      right = Math.max(right, advance + p.x);
      top = Math.min(top, p.y);
      bottom = Math.max(bottom, p.y);
    }
    advance += g.advance;
  }
  const widthSvg = Math.max(advance, right) - left;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
    [left, top, widthSvg, bottom - top].join(' ') + '" role="img" aria-label="Fontur Latin outlines">' +
    paths.join('') + '</svg>';
  return {packetWords: [...packet],ttf: [...ttf], svg, expanded, records: [...all.keys()],
    drawings: [...decoded].filter(([, g]) => g.d).map(([c]) => c),
    points: [...decoded.values()].reduce((sum, g) => sum + g.count, 0),
    coreWords: Array.from(core, c => [...original.get(c)])};
}

async function measureProofs({name, reference, output, repertoire, lower, caseAliases, softHyphenProof}) {
  const {ref, font, glyphs, cap} = window.latinTrial;
  let softFont;
  if (softHyphenProof) {
    softFont = new FontFace('LatinSoftProof', Uint8Array.from(atob(softHyphenProof), c => c.charCodeAt(0)));
    await softFont.load();
    document.fonts.add(softFont);
  }
  const refMap = reference.mapping;
  const builtMap = output.mapping;
  const ctx = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d', {willReadFrequently: true});
  };
  const png = c => c.canvas.toDataURL().split(',')[1];
  const a = ctx(1, 1), b = ctx(1, 1);
  function overlap(width, height) {
    const lhs = a.getImageData(0, 0, width, height).data;
    const rhs = b.getImageData(0, 0, width, height).data;
    let intersection = 0, union = 0;
    for (let i = 3; i < lhs.length; i += 4) {
      intersection += Math.min(lhs[i], rhs[i]);
      union += Math.max(lhs[i], rhs[i]);
    }
    return union ? +(100 * intersection / union).toFixed(2) : null;
  }

  // At a common cap height and baseline, include differences in x-height and
  // descenders. Center each font's advance, so uneven side bearings still matter.
  const lowerByChar = {};
  const builtSize = 1000 * 112 / 720;
  const refSize = 360 * 112 / cap;
  function foundDrawing(c) { return !!builtMap[c]?.[2] }
  for (const c of lower) {
    const referenceDrawing = !!refMap[c]?.[2];
    let visible = null;
    if (referenceDrawing && foundDrawing(c)) {
      const width = 460, height = 320;
      a.canvas.width = b.canvas.width = width;
      a.canvas.height = b.canvas.height = height;
      a.font = refSize + 'px LatinReference';
      b.font = builtSize + 'px LatinBuilt';
      a.textAlign = b.textAlign = 'center';
      a.fillText(c, width / 2, 205);
      b.fillText(c, width / 2, 205);
      visible = overlap(width, height);
      if (visible === null) throw Error('Invisible lowercase glyph: ' + c);
    }
    const alias = Object.hasOwn(caseAliases, c);
    const drawn = !!glyphs.get(c)?.d && foundDrawing(c) && !alias;
    let status = 'missing';
    if (!referenceDrawing) status = 'unsupported-reference';
    else if (alias) status = 'case-alias';
    else if (drawn) status = 'drawn';
    lowerByChar[c] = {
      status,
      score: drawn ? visible : null,
      visible,
    };
  }

  // Compare the actual export with each corresponding packet outline at a
  // 448 px cap height. Use the same origin and baseline for the two renderers.
  const overlapByChar = {};
  const scale = 448 / 720;
  for (const [c, g] of glyphs) {
    if (!g.d || !foundDrawing(c)) continue;
    const isSoft = c === '\u00ad';
    const ch = isSoft ? '\ue000' : c;
    const style = 1000 * scale + 'px ' + (isSoft ? 'LatinSoftProof' : 'LatinBuilt');
    b.font = style;
    const m = b.measureText(ch);
    const xMin = Math.min(-m.actualBoundingBoxLeft, ...g.points.map(p => p.x * scale));
    const xMax = Math.max(m.actualBoundingBoxRight, ...g.points.map(p => p.x * scale));
    const yMin = Math.min(448 - m.actualBoundingBoxAscent, ...g.points.map(p => p.y * scale));
    const yMax = Math.max(448 + m.actualBoundingBoxDescent, ...g.points.map(p => p.y * scale));
    const width = Math.ceil(xMax - xMin) + 32, height = Math.ceil(yMax - yMin) + 32;
    const left = 16 - xMin, top = 16 - yMin;
    a.canvas.width = b.canvas.width = width;
    a.canvas.height = b.canvas.height = height;
    a.translate(left, top);
    a.scale(scale, scale);
    a.fill(new Path2D(g.d));
    b.font = style;
    b.fillText(ch, left, top + 448);
    overlapByChar[c] = overlap(width, height);
  }

  function sheet(width, height) {
    const c = ctx(width, height);
    c.fillStyle = '#faf9f5';
    c.fillRect(0, 0, width, height);
    return c;
  }
  function label(c, text, x, y, color = '#51615b') {
    c.font = '13px sans-serif';
    c.fillStyle = color;
    c.fillText(text, x, y);
  }
  const coverage = sheet(1224, 850);
  label(coverage, name + '  /  Exported repertoire · Orange: case alias · Dash: unmapped · Blank: space', 12, 20);
  for (const [i, c] of [...repertoire].entries()) {
    const x = 12 + i % 25 * 48, y = 31 + Math.floor(i / 25) * 58;
    const code = c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
    label(coverage, code, x, y + 44);
    if (!builtMap[c]) {
      label(coverage, '–', x + 9, y + 25, '#a1a39f');
    } else if (foundDrawing(c)) {
      coverage.font = '29px ' + (c === '\u00ad' ? 'LatinSoftProof' : 'LatinBuilt');
      coverage.fillStyle = Object.hasOwn(caseAliases, c) ? '#b5391c' : '#17232b';
      coverage.fillText(c === '\u00ad' ? '\ue000' : c, x + 3, y + 28);
    }
  }

  const words = sheet(1576, 290);
  label(words, name + '  /  Lowercase and mixed case · Reference above, export below · Orange: case alias', 15, 20);
  const letters = 'abcdefghijklmnopqrstuvwxyzæøåß';
  for (const [i, c] of [...letters].entries()) {
    const x = 18 + i * 51;
    label(words, c, x + 5, 147);
    for (const [family, mapping, y, size] of [
      ['LatinReference', refMap, 65, 34 * 360 / cap],
      ['LatinBuilt', builtMap, 119, 34 * 1000 / 720],
    ]) {
      if (mapping[c]?.[2]) {
        words.font = size + 'px ' + family;
        words.fillStyle = family === 'LatinBuilt' && Object.hasOwn(caseAliases, c) ? '#b5391c' : '#17232b';
        words.fillText(c, x, y);
      } else {
        label(words, '–', x + 6, y, '#a1a39f');
      }
    }
  }
  // Advance by each inspected font's own hmtx. A missing scalar is marked,
  // with zero advance; no installed fallback or substitute glyph is drawn.
  const phrases = ['København', 'Blåbærgrød', 'École', 'Maße', 'Łódź', 'Țară'];
  const faces = [
    ['LatinReference', reference, 214, 27 * 360 / cap],
    ['LatinBuilt', output, 266, 27 * 1000 / 720],
  ];
  for (const [i, word] of phrases.entries()) {
    const maxAdvance = Math.max(...faces.map(([, info, , size]) =>
      [...word].reduce((width, c) => width + (info.mapping[c]?.[1] ?? 0), 0) * size / info.units));
    const fit = Math.min(1, 224 / maxAdvance);
    for (const [family, info, y, baseSize] of faces) {
      const size = baseSize * fit;
      let x = 18 + i * 256;
      for (const c of word) {
        const g = info.mapping[c];
        if (!g) {
          label(words, '×', x, y - 28, '#a1a39f');
          continue;
        }
        words.font = size + 'px ' + family;
        words.fillStyle = family === 'LatinBuilt' && Object.hasOwn(caseAliases, c) ? '#b5391c' : '#17232b';
        words.fillText(c, x, y);
        x += g[1] * size / info.units;
      }
    }
  }
  document.fonts.delete(ref);
  document.fonts.delete(font);
  if (softFont) document.fonts.delete(softFont);
  delete window.latinTrial;
  return {lowerByChar, overlapByChar, coverage: png(coverage), words: png(words)};
}

function groupBy(chars, keyOf) {
  const groups = new Map();
  for (const c of chars) {
    const key = keyOf(c);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  return [...groups.values()].filter(group => group.length > 1).map(group => group.join(''));
}

function coverageFor(output, drawings) {
  const map = output.mapping;
  const mapped = [...repertoire].filter(c => map[c]);
  const inked = mapped.filter(c => !spaces.includes(c) && map[c][2]);
  const aliases = groupBy(inked, c => map[c][0]);
  const duplicateDrawings = groupBy(inked, c => map[c][2])
    .filter(group => new Set([...group].map(c => map[c][0])).size > 1);
  const caseAliases = {};
  for (const c of lower) {
    const upper = c === 'ß' ? 'ẞ' : c.toUpperCase();
    if (upper === c || !inked.includes(c) || !inked.includes(upper)) continue;
    if (map[c][0] === map[upper][0]) caseAliases[c] = {upper, kind: 'shared-mapping'};
    else if (map[c][2] === map[upper][2]) caseAliases[c] = {upper, kind: 'duplicate-outline'};
  }
  return {
    mapped: mapped.length,
    mappedCharacters: mapped.join(''),
    missing: [...repertoire].filter(c => !map[c]).join(''),
    outsideRepertoire: Object.keys(map).filter(c => !repertoire.includes(c)).join(''),
    inked: inked.length,
    drawingRecords: drawings.length,
    distinctDrawings: new Set(inked.map(c => map[c][2])).size,
    aliases, duplicateDrawings, caseAliases,
    spaces: Object.fromEntries([...spaces].map(c => [c,
      map[c] ? {glyph: map[c][0], advance: map[c][1], blank: map[c][2] === null} : null])),
    nonSpaceBlankMappings: mapped.filter(c => !spaces.includes(c) && !map[c][2]).join(''),
    drawingsMissingInTtf: drawings.filter(c => !inked.includes(c)).join(''),
  };
}

function mean(values) {
  return values.length ? +(values.reduce((sum, n) => sum + (n ?? 0), 0) / values.length).toFixed(2) : null;
}

function lowerSummary(byChar, chars) {
  const rows = [...chars].map(c => byChar[c]).filter(r => r.status !== 'unsupported-reference');
  const aliases = rows.filter(r => r.status === 'case-alias');
  return {
    referenceCount: rows.length,
    drawnCount: rows.filter(r => r.status === 'drawn').length,
    aliasCount: aliases.length,
    mean: mean(rows.map(r => r.score)),
    visibleMean: mean(rows.map(r => r.visible)),
    aliasMean: mean(aliases.map(r => r.visible)),
  };
}

function fingerprint(records) {
  const words = records.flat();
  const bytes = Buffer.alloc(words.length * 4);
  words.forEach((value, i) => bytes.writeInt32LE(value, i * 4));
  return hash(bytes);
}

async function main() {
  const results = [];
  const wordsSheets = [];
  const outDir = path.join(dest, 'latin');
  fs.mkdirSync(outDir, {recursive: true});
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(path.resolve('Fontur.html')).href);
    await page.waitForSelector('#glyphs button');
    for (const [name, file, digest] of designs) {
      assert.match(name, /^[A-Za-z0-9_-]+$/);
      const source = path.join(fontRoot, file);
      const data = fs.readFileSync(source);
      assert.equal(hash(data), digest, 'Unexpected source for ' + name);
      const sheetURL = process.env.VECTOR_SEEDS ? 'data:image/svg+xml;base64,' +
        fs.readFileSync(path.join(process.env.VECTOR_SEEDS, name + '-seed.svg'), 'base64') : null;
      let candidate;
      try {
        candidate = await page.evaluate(generate, {data: data.toString('base64'), repertoire, core, options, sheetURL});
      } catch (error) {
        if (process.argv.includes('--report-rejected') && sheetURL &&
            error.message.includes('Close contours, separate touching edges and check the winding of holes.')) {
          results.push({name, sourceHash: digest, rejected: error.message.split('\n')[0]});
          console.log(name, 'rejected source contour');
          continue;
        }
        if (!process.argv.includes('--report-incomplete') ||
            !error.message.includes('Expected all 46 original records')) throw error;
        results.push({name, sourceHash: digest, incomplete: true});
        console.log(name, 'incomplete core, no Full Latin export');
        continue;
      }
      const {expanded, ttf, svg, coreWords, records, drawings, points} = candidate;
      const coreHash = fingerprint(coreWords);
      // The 0.5 hashes apply to traced raster drawings only.
      const original = !sheetURL && frozen?.designs.find(row => row.sourceHash === digest);
      if (original) assert.equal(coreHash, original.coreHash, 'Original 46 records changed versus 00: ' + name);
      if (process.argv.includes("--packets")) fs.writeFileSync(path.join(dest,name+".packet"),Buffer.from(Int32Array.from(candidate.packetWords).buffer));
      const outputFile = path.join(outDir, name + '.ttf');
      fs.writeFileSync(outputFile, Buffer.from(ttf));
      fs.writeFileSync(path.join(outDir, name + '.svg'), svg);
      const reference = inspect(source);
      const {softHyphenProof, ...output} = inspect(outputFile, ['--soft-hyphen-proof']);
      assert.equal(output.units, 1000, name + ' units per em');
      const exportCore = [...core].map(c => {
        const glyph = output.mapping[c];
        assert.ok(glyph?.[2], name + ' missing original export drawing: ' + c);
        return [c, glyph[1], glyph[2]];
      });
      const exportCoreHash = hash(JSON.stringify(exportCore));
      if (original) {
        assert.equal(exportCoreHash, original.exportCoreHash, 'Original 46 export drawings or advances changed: ' + name);
      }
      const coverage = coverageFor(output, drawings);
      const {lowerByChar, overlapByChar, coverage: proof, words} = await page.evaluate(measureProofs, {
        name, reference, output, repertoire, lower, caseAliases: coverage.caseAliases, softHyphenProof,
      });
      fs.writeFileSync(path.join(outDir, name + '-coverage.png'), Buffer.from(proof, 'base64'));
      fs.writeFileSync(path.join(outDir, name + '-words.png'), Buffer.from(words, 'base64'));
      wordsSheets.push(words);
      const overlapScores = Object.values(overlapByChar);
      const row = {
        name, sourceHash: digest, expanded, coreHash, exportCoreHash, recordCount: records.length,
        recordCharacters: records.join(''),
        coverage, referenceMissing: [...repertoire].filter(c => !reference.mapping[c]).join(''),
        points, ttfBytes: ttf.length, svgBytes: Buffer.byteLength(svg),
        lowercase: {
          all: lowerSummary(lowerByChar, lower),
          ascii: lowerSummary(lowerByChar, 'abcdefghijklmnopqrstuvwxyz'),
          danish: lowerSummary(lowerByChar, 'æøå'),
          byChar: lowerByChar,
        },
        exportOverlap448: {
          checked: overlapScores.length, mean: mean(overlapScores),
          min: overlapScores.length ? Math.min(...overlapScores.map(n => n ?? 0)) : null,
          byChar: overlapByChar,
        },
      };
      results.push(row);
      console.log(name, expanded ? 'expanded' : 'all caps', 'cmap', coverage.mapped + '/350',
        'drawings', coverage.distinctDrawings, 'points', points, 'TTF/SVG bytes', row.ttfBytes,
        row.svgBytes, 'lowercase', row.lowercase.all.mean, 'visible', row.lowercase.all.visibleMean,
        'export overlap', row.exportOverlap448.mean);
    }
    const combinedWords = await page.evaluate(async sheets => {
      const images = await Promise.all(sheets.map(async data => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + data;
        await img.decode();
        return img;
      }));
      const c = document.createElement('canvas');
      c.width = images[0].width;
      c.height = images[0].height * images.length;
      const ctx = c.getContext('2d');
      images.forEach((img, i) => ctx.drawImage(img, 0, img.height * i));
      return c.toDataURL().split(',')[1];
    }, wordsSheets);
    fs.writeFileSync(path.join(dest, 'latin-words.png'), Buffer.from(combinedWords, 'base64'));
    const report = {repertoire, options, designs: results};
    fs.writeFileSync(path.join(dest, 'latin.json'), JSON.stringify(report, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
