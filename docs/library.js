'use strict';

const input = document.querySelector('#phrase');
const status = document.querySelector('#proof-status');
const context = document.createElement('canvas').getContext('2d');
const faces = [...document.querySelectorAll('.face')].map(face => ({
  id: face.id,
  poster: face.querySelector('.poster'),
  sample: face.querySelector('.sample'),
  link: face.querySelector('.workshop-link'),
  defaultText: face.querySelector('.sample').textContent
}));
const supported = /^[A-Za-zÆØÅæøå0-9 .,:!?@-]$/;
let phrase = '';
let frame;

function measure(text) {
  const box = context.measureText(text);
  return Math.max(box.width, box.actualBoundingBoxRight) + Math.max(0, box.actualBoundingBoxLeft);
}

function breakLines(text, limit, wrap) {
  if (measure(text) <= limit) return [text];
  if (!wrap) return [];

  const lines = [];
  let remaining = text;
  const splitWord = !text.includes(' ') && text.length > 24;
  while (remaining) {
    let end = remaining.length;
    while (end && measure(remaining.slice(0, end).trimEnd()) > limit) end--;
    if (!end) return [];
    if (end < remaining.length && remaining[end] !== ' ') {
      const space = remaining.lastIndexOf(' ', end - 1);
      if (space > 0) end = space;
      else if (!splitWord) return [];
    }
    lines.push(remaining.slice(0, end).trimEnd());
    remaining = remaining.slice(end).trimStart();
  }
  return lines;
}

function fit({ poster, sample, defaultText, id, link }) {
  const text = phrase || defaultText;
  const family = sample.dataset.family;
  const padding = Number.parseFloat(getComputedStyle(poster).paddingLeft);
  const width = Math.max(0, poster.clientWidth - 2 * padding - 2);
  const height = Math.max(0, poster.clientHeight - 2 * padding);
  context.font = `1000px "${family}"`;

  // Look for the largest size that fits with at most three lines.
  let low = 1;
  let high = height;
  let lines = [text];
  for (let step = 0; step < 15; step++) {
    const size = (low + high) / 2;
    const candidate = breakLines(text, width * 1000 / size, Boolean(phrase));
    if (candidate.length && candidate.length <= 3 && candidate.length * size * 1.14 <= height) {
      low = size;
      lines = candidate;
    } else {
      high = size;
    }
  }

  sample.textContent = lines.join('\n');
  sample.style.fontSize = `${low.toFixed(2)}px`;
  link.setAttribute('href', `Fontur.html#${id}?text=${encodeURIComponent(text)}`);
}

function queueFit() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => faces.forEach(fit));
}

function update() {
  const text = input.value.normalize('NFC');
  const unsupported = [...new Set([...text].filter(character => !supported.test(character)))];
  if (unsupported.length) {
    const examples = unsupported.slice(0, 5).map(character =>
      /[\p{C}\p{Z}\p{M}]/u.test(character)
        ? `U+${character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`
        : `“${character}”`
    ).join(', ');
    status.textContent = `Unsupported input: ${examples}${unsupported.length > 5 ? ', …' : ''}. The specimens show your last valid text.`;
    input.setAttribute('aria-invalid', 'true');
    return;
  }

  status.textContent = '';
  input.removeAttribute('aria-invalid');
  phrase = text.trim().toUpperCase();
  queueFit();
}

if (context) {
  input.addEventListener('input', update);
  document.querySelector('#reset').addEventListener('click', () => {
    input.value = '';
    update();
    input.focus();
  });
  document.querySelector('#proof-controls').hidden = false;

  const observer = new ResizeObserver(queueFit);
  faces.forEach(({ poster }) => observer.observe(poster));
  document.fonts.ready.then(queueFit);
  update();
}

const film = document.querySelector('#film-image');
const filmControl = document.querySelector('#film-control');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let playing = false;

function setFilmPlaying(play) {
  playing = play;
  film.src = play ? 'fontur.gif' : 'fontur-poster.png';
  filmControl.textContent = play ? 'Stop animation' : 'Play animation';
}

filmControl.addEventListener('click', () => setFilmPlaying(!playing));
reducedMotion.addEventListener('change', event => setFilmPlaying(!event.matches));
filmControl.hidden = false;
if (!reducedMotion.matches) setFilmPlaying(true);
