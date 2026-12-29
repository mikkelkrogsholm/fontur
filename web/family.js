function familyZip(files) {
  if (!Array.isArray(files) || files.length !== 5) {
    throw new TypeError('Expected five files');
  }

  const seen = new Set();
  let localSize = 0;
  let centralSize = 0;
  const entries = [];
  for (const file of files) {
    const { name, bytes } = file || {};
    if (typeof name !== 'string' || !name.length || name.length > 0xffff ||
        /[^\x20-\x7e]|[<>:"/\\|?*]|[. ]$/.test(name) ||
        /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9]) *(?:\.|$)/i.test(name)) {
      throw new TypeError('Unsafe ZIP filename');
    }
    const key = name.toLowerCase();
    if (seen.has(key)) throw new TypeError('Duplicate ZIP filename');
    seen.add(key);
    if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected Uint8Array data');

    const size = bytes.length;
    entries.push({ name, bytes, size, offset: localSize });
    localSize += 30 + name.length + size;
    centralSize += 46 + name.length;
    if (localSize + centralSize + 22 >= 0xffffffff) {
      throw new RangeError('Archive exceeds classic ZIP limits');
    }
  }

  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  const u16 = (p, value) => view.setUint16(p, value, true);
  const u32 = (p, value) => view.setUint32(p, value, true);
  const table = new Uint32Array(256);
  for (let i = 0; i < table.length; i++) {
    let c = i;
    for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
    table[i] = c;
  }

  const date = 0x0021; // January 1, 1980, at midnight.
  let central = localSize;
  for (const { name, bytes, size, offset } of entries) {
    const start = offset + 30;
    const data = start + name.length;
    for (let i = 0; i < name.length; i++) out[start + i] = name.charCodeAt(i);
    out.set(bytes, data);
    let crc = 0xffffffff;
    for (let i = data; i < data + size; i++) crc = (crc >>> 8) ^ table[(crc ^ out[i]) & 255];
    crc = (crc ^ 0xffffffff) >>> 0;

    // Unused fields, including flags and the stored method, stay zero.
    u32(offset, 0x04034b50);
    u16(offset + 4, 10);
    u16(offset + 12, date);
    u32(offset + 14, crc);
    u32(offset + 18, size);
    u32(offset + 22, size);
    u16(offset + 26, name.length);

    u32(central, 0x02014b50);
    u16(central + 4, 10);
    u16(central + 6, 10);
    u16(central + 14, date);
    u32(central + 16, crc);
    u32(central + 20, size);
    u32(central + 24, size);
    u16(central + 28, name.length);
    u32(central + 42, offset);
    out.copyWithin(central + 46, start, data);
    central += 46 + name.length;
  }

  u32(central, 0x06054b50);
  u16(central + 8, entries.length);
  u16(central + 10, entries.length);
  u32(central + 12, centralSize);
  u32(central + 16, localSize);
  return out;
}
