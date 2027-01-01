const controls = document.getElementById('controls');
const specimen = document.getElementById('specimen');
const phrase = document.getElementById('phrase');
const warning = document.getElementById('warning');
const weight = document.getElementById('weight');
const value = document.getElementById('value');
const stops = [...controls.querySelectorAll('.stops button')];
const supported = /[\u0020-\u007e\u00a0-\u017fȘșȚțẞ–—‘’‚“”„•…‹›€−∞≠≤≥≈√™‰†‡←→]/u;

// Reserve enough room for Black so the type size stays fixed as weight changes.
function fit() {
  const box = specimen.parentElement;
  specimen.style.fontSize = '100px';
  specimen.style.fontWeight = '900';
  const width = specimen.getBoundingClientRect().width;
  const size = Math.min((box.clientWidth - 44) * 100 / width, (box.clientHeight - 40) / 1.2);
  specimen.style.fontSize = size + 'px';
  specimen.style.fontWeight = weight.value;
}

function updateText() {
  const text = phrase.value.normalize('NFC').trim();
  const missing = [...new Set([...text].filter(c => !supported.test(c)))];
  warning.textContent = missing.length ? 'Outside this font’s character set: ' + missing.join(' ') : '';
  phrase.setAttribute('aria-invalid', String(Boolean(missing.length)));
  if (!missing.length) {
    specimen.textContent = text || phrase.defaultValue;
    fit();
  }
}

function updateWeight() {
  value.value = weight.value;
  specimen.style.fontWeight = weight.value;
  for (const stop of stops) stop.setAttribute('aria-pressed', String(stop.value === weight.value));
}

controls.hidden = false;
controls.onsubmit = event => event.preventDefault();
controls.onreset = () => requestAnimationFrame(() => { updateText(); updateWeight(); });
phrase.oninput = updateText;
weight.oninput = updateWeight;
for (const stop of stops) {
  stop.onclick = () => { weight.value = stop.value; updateWeight(); };
}
updateWeight();
updateText();
window.addEventListener('resize', fit);
document.fonts.ready.then(fit);
