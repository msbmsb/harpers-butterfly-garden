/* ============================================================
   Harper's Butterfly Garden — Design Your Butterfly
   Tap-only: every choice shows right away and saves by itself.
   Loaded before game.js, and only uses it once the game is running.
   ============================================================ */

'use strict';

const DESIGN_SAVE_KEY = 'harpers-garden-butterfly-v1';

const WING_COLORS = {
  purple:  ['#dc64f0', '#9632c8'],
  pink:    ['#ff7eb6', '#d13f7f'],
  red:     ['#ff5a5f', '#b81f35'],
  orange:  ['#ff9f2e', '#b85a08'],
  yellow:  ['#ffe04a', '#c79a00'],
  green:   ['#5fd97a', '#1f8a45'],
  blue:    ['#4aa8ff', '#1b5fc0'],
  white:   ['#f7f5ff', '#9d8fd0'],
  rainbow: null,
};

const WING_SHAPES = ['round', 'pointy', 'heart'];
const WING_PATTERNS = ['dots', 'hearts', 'stars', 'stripes'];

// The purple butterfly she has always had.
const DEFAULT_DESIGN = { shape: 'round', top: 'purple', bottom: 'purple', pattern: 'dots' };

let myDesign = { ...DEFAULT_DESIGN };
let myPaletteCache = null;

// Anything unrecognised in a save falls back to the default.
function cleanDesign(d) {
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  const colors = Object.keys(WING_COLORS);
  return {
    shape:   pick(d?.shape, WING_SHAPES, DEFAULT_DESIGN.shape),
    top:     pick(d?.top, colors, DEFAULT_DESIGN.top),
    bottom:  pick(d?.bottom, colors, DEFAULT_DESIGN.bottom),
    pattern: pick(d?.pattern, WING_PATTERNS, DEFAULT_DESIGN.pattern),
  };
}

function loadDesign() {
  try {
    const raw = localStorage.getItem(DESIGN_SAVE_KEY);
    if (raw) myDesign = cleanDesign(JSON.parse(raw));
  } catch (_) { /* corrupted save — keep the default */ }
  myPaletteCache = null;
}

function saveDesign() {
  try { localStorage.setItem(DESIGN_SAVE_KEY, JSON.stringify(myDesign)); } catch (_) {}
}

// Turns a design into the colors drawButterflyOn() understands.
function designPalette(d) {
  const top = WING_COLORS[d.top];
  const bottom = WING_COLORS[d.bottom];
  const pale = d.top === 'white' || d.top === 'yellow';
  return {
    shape: d.shape,
    pattern: d.pattern,
    top: top ? top[0] : 'rainbow',
    topLine: top ? top[1] : 'rgba(255,255,255,0.75)',
    bottom: bottom ? bottom[0] : 'rainbow',
    bottomLine: bottom ? bottom[1] : 'rgba(255,255,255,0.65)',
    spot: pale ? 'rgba(122,60,170,0.85)' : 'rgba(255,255,255,0.88)',
  };
}

function myPalette() {
  if (!myPaletteCache) myPaletteCache = designPalette(myDesign);
  return myPaletteCache;
}

// ── The design screen ────────────────────────────────────────
const studioOverlay = document.getElementById('studio-overlay');
const studioPreview = document.getElementById('studio-preview');
const studioRows    = document.getElementById('studio-rows');

const STUDIO_ROWS = [
  { key: 'shape',   label: 'Wings',       values: WING_SHAPES },
  { key: 'top',     label: 'Top color',   values: Object.keys(WING_COLORS) },
  { key: 'bottom',  label: 'Bottom color', values: Object.keys(WING_COLORS) },
  { key: 'pattern', label: 'Decorations', values: WING_PATTERNS },
];

let studioFrame = null;

function drawChoice(button, key, value) {
  if (key === 'top' || key === 'bottom') {
    const c = WING_COLORS[value];
    button.style.background = c
      ? c[0]
      : 'conic-gradient(#ff5d7a, #ffa23a, #ffe45e, #5ddc7a, #4aaeff, #a67bff, #ff5d7a)';
    return;
  }

  const size = 112;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const sample = { ...myDesign, [key]: value };
  drawButterflyOn(c.getContext('2d'), size / 2, size * 0.58, 0, 1, Math.PI / 2, size / 70, designPalette(sample));
  button.textContent = '';
  const img = document.createElement('img');
  img.alt = '';
  img.src = c.toDataURL('image/png');
  button.appendChild(img);
}

function refreshStudioChoices() {
  for (const button of studioRows.querySelectorAll('.choice')) {
    const { key, value } = button.dataset;
    const chosen = myDesign[key] === value;
    button.classList.toggle('chosen', chosen);
    button.setAttribute('aria-pressed', String(chosen));
    drawChoice(button, key, value);
  }
}

function buildStudio() {
  for (const row of STUDIO_ROWS) {
    const wrap = document.createElement('div');
    wrap.className = 'studio-row';

    const label = document.createElement('div');
    label.className = 'studio-label';
    label.textContent = row.label;
    wrap.appendChild(label);

    const choices = document.createElement('div');
    choices.className = 'studio-choices';
    for (const value of row.values) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `choice choice-${row.key}`;
      button.dataset.key = row.key;
      button.dataset.value = value;
      button.setAttribute('aria-label', `${row.label}: ${value}`);
      button.addEventListener('click', () => setDesign({ [row.key]: value }));
      choices.appendChild(button);
    }
    wrap.appendChild(choices);
    studioRows.appendChild(wrap);
  }
}

function setDesign(change) {
  myDesign = cleanDesign({ ...myDesign, ...change });
  myPaletteCache = null;
  saveDesign();
  refreshStudioChoices();
  studioPreview.classList.remove('bounce');
  void studioPreview.offsetWidth; // restart the animation
  studioPreview.classList.add('bounce');
}

function surpriseDesign() {
  const any = list => list[Math.floor(Math.random() * list.length)];
  const colors = Object.keys(WING_COLORS);
  setDesign({ shape: any(WING_SHAPES), top: any(colors), bottom: any(colors), pattern: any(WING_PATTERNS) });
}

function animateStudio(time) {
  const g = studioPreview.getContext('2d');
  const size = studioPreview.width;
  g.clearRect(0, 0, size, size);
  drawButterflyOn(g, size / 2, size * 0.57, 0, 1, time / 220, size / 84, myPalette());
  studioFrame = requestAnimationFrame(animateStudio);
}

function openStudio() {
  if (!studioRows.childElementCount) buildStudio();
  refreshStudioChoices();
  studioOverlay.classList.remove('hidden');
  if (!studioFrame) studioFrame = requestAnimationFrame(animateStudio);
}

function closeStudio() {
  studioOverlay.classList.add('hidden');
  cancelAnimationFrame(studioFrame);
  studioFrame = null;
}

document.getElementById('studio-open-btn').addEventListener('click', openStudio);
document.getElementById('studio-done-btn').addEventListener('click', closeStudio);
document.getElementById('studio-surprise-btn').addEventListener('click', surpriseDesign);
