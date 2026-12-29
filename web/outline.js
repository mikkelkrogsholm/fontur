function fitOutline(text,base){
  const invalid=()=>{throw Error('Choose a plain SVG with one filled path. For other artwork use Import alternate.')};
  if(text.length>240000||/<!|<\?(?!xml\s)/i.test(text))invalid();
  const root=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
  const path=root.firstElementChild, ns='http://www.w3.org/2000/svg';
  if(root.localName!=='svg'||root.namespaceURI!==ns||root.children.length!==1||
     path.namespaceURI!==ns||path.localName!=='path'||path.children.length||root.textContent.trim())invalid();
  for(const [el,names] of [[root,['xmlns','width','height','viewBox']],[path,['d','fill','fill-rule']]]){
    for(const a of el.attributes)if(!names.includes(a.name))invalid();
  }
  if(path.hasAttribute('fill-rule')&&path.getAttribute('fill-rule')!=='nonzero')invalid();
  if(path.hasAttribute('fill')&&!/^(?:#[\da-f]{3}|#[\da-f]{6}|black)$/i.test(path.getAttribute('fill')))invalid();
  const src=new Float64Array(readOutlinePath(path.getAttribute('d')||''));
  const {e,buffer}=runtime(),out=buffer(new Int32Array(6148));
  const len=e.ft_outline(...buffer(src),...buffer(new Int32Array(base)),...out);
  if(!len)throw Error('Check for touching or collapsed contours, excessive width or more than 2,048 fitted points.');
  return new Int32Array(e.memory.buffer,out[0],len).slice();
}
function readOutlinePath(d) {
  if (typeof d !== 'string') throw new Error('Path data must be a string');
  if (d.length > 200000) throw new Error('Path data is too long');

  const out = [];
  const number = /[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
  const space = /[ \t\r\n]*/y;
  let i = 0, command = '', start = -1;
  let x = 0, y = 0, sx = 0, sy = 0, cubic = false;

  function skipSpace() {
    space.lastIndex = i;
    space.exec(d);
    i = space.lastIndex;
  }

  function readNumber(allowComma) {
    skipSpace();
    if (allowComma && d[i] === ',') {
      i++;
      skipSpace();
    }
    number.lastIndex = i;
    const match = number.exec(d);
    if (!match) throw new Error('Expected a number at offset ' + i);
    i = number.lastIndex;
    const value = Number(match[0]);
    if (!Number.isFinite(value)) throw new Error('Non-finite path number');
    return value;
  }

  function addPoint(px, py, flags) {
    if (!Number.isFinite(px) || !Number.isFinite(py) ||
        Math.abs(px) > 1e6 || Math.abs(py) > 1e6) {
      throw new Error('Path coordinate out of range');
    }
    if (out.length >= 48000) throw new Error('Path exceeds 16000 points');
    out.push(px, py, flags);
  }

  while (true) {
    skipSpace();
    if (i === d.length) break;
    const explicit = /[A-Za-z]/.test(d[i]);
    if (explicit) command = d[i++];
    if (!command) throw new Error('Expected a path command at offset ' + i);
    const kind = command.toUpperCase();
    if (!'MLHVQCSZ'.includes(kind)) throw new Error('Unsupported path command: ' + command);
    if (!out.length && kind !== 'M') throw new Error('Path must start with a move command');

    const reflect = cubic;
    cubic = kind === 'C' || kind === 'S';
    if (kind === 'Z') {
      if (start < 0 || out.length - start < 9) {
        throw new Error('A closed contour needs at least three points');
      }
      out[out.length - 1] |= 2;
      x = sx;
      y = sy;
      start = -1;
      command = '';
      continue;
    }

    const relative = command !== kind;
    const ox = relative ? x : 0;
    const oy = relative ? y : 0;
    const a = readNumber(!explicit);

    if (kind === 'M') {
      if (start >= 0) throw new Error('Contour must be closed before another move');
      x = sx = a + ox;
      y = sy = readNumber(true) + oy;
      start = out.length;
      addPoint(x, y, 1);
      command = relative ? 'l' : 'L';
      continue;
    }

    // Drawing after a close starts at the previous contour's start point.
    if (start < 0) {
      start = out.length;
      sx = x;
      sy = y;
      addPoint(x, y, 1);
    }

    if (kind === 'H') {
      x = a + ox;
    } else if (kind === 'V') {
      y = a + oy;
    } else if (cubic) {
      if (kind === 'C') {
        addPoint(a + ox, readNumber(true) + oy, 4);
        addPoint(readNumber(true) + ox, readNumber(true) + oy, 4);
      } else {
        const last = out.length - 6;
        addPoint(reflect ? 2*x-out[last] : x, reflect ? 2*y-out[last+1] : y, 4);
        addPoint(a + ox, readNumber(true) + oy, 4);
      }
      x = readNumber(true) + ox;
      y = readNumber(true) + oy;
    } else if (kind === 'Q') {
      addPoint(a + ox, readNumber(true) + oy, 0);
      x = readNumber(true) + ox;
      y = readNumber(true) + oy;
    } else {
      x = a + ox;
      y = readNumber(true) + oy;
    }
    addPoint(x, y, 1);
  }

  if (!out.length) throw new Error('Path is missing a move command');
  if (start >= 0) throw new Error('Contour must end with a close command');
  return out;
}
