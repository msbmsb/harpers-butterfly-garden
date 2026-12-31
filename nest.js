/* ============================================================
   Harper's Butterfly Garden — The Big Sister Nest
   Two cocoons appear in her garden. They grow as she finishes words,
   then hatch into two baby butterflies that follow hers.

   Once on, it stays on:
     - The date in content.js ships with the game, so clearing the
       tablet's saved data cannot turn it off.
     - The first time it turns on, that is also saved on the tablet, so
       a wrong clock cannot turn it off.

   Add ?preview=nest to the address to try it early. Previewing never
   turns it on for real.

   Loaded before game.js, and only uses it once the game is running.
   ============================================================ */

'use strict';

const NEST_SAVE_KEY = 'harpers-garden-nest-v1';
const NEST_PREVIEW = new URLSearchParams(location.search).get('preview') === 'nest';

let nestState = { active: false, words: 0, explained: false, celebrated: false };

function loadNest() {
  if (NEST_PREVIEW) return; // a preview starts from the beginning every time
  try {
    const saved = JSON.parse(localStorage.getItem(NEST_SAVE_KEY));
    if (saved) {
      nestState.active = saved.active === true;
      nestState.words = Number.isFinite(saved.words) ? saved.words : 0;
      nestState.explained = saved.explained === true;
      nestState.celebrated = saved.celebrated === true;
    }
  } catch (_) { /* corrupted save — the date still turns it on */ }
}

function saveNest() {
  if (NEST_PREVIEW) return;
  try { localStorage.setItem(NEST_SAVE_KEY, JSON.stringify(nestState)); } catch (_) {}
}

function todayString() {
  const d = new Date();
  const two = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

function nestActive() {
  if (NEST_PREVIEW || nestState.active) return true;

  const on = CONTENT.bigSister.activateOn;
  if (on === 'now' || (/^\d{4}-\d{2}-\d{2}$/.test(on) && todayString() >= on)) {
    nestState.active = true;
    saveNest();
    return true;
  }
  return false;
}

function nestHatched() {
  return nestActive() && nestState.words >= CONTENT.bigSister.wordsToHatch;
}

// Called once for every finished word. Returns the line for the win card.
function growNest() {
  if (!nestActive()) return '';
  const wasHatched = nestHatched();
  nestState.words += 1;
  saveNest();

  if (wasHatched) return '';
  if (nestHatched()) return '🦋 🦋 The cocoons hatched! Two babies are here!';
  const left = CONTENT.bigSister.wordsToHatch - nestState.words;
  return left === 1
    ? 'The cocoons are wiggling! One more word!'
    : `The cocoons are growing! ${left} more words.`;
}

// The babies take after their big sister: same wings and decorations.
function babyPalette(i) {
  const color = CONTENT.bigSister.babyColors[i];
  return designPalette(cleanDesign({ ...myDesign, top: color, bottom: color }));
}

// ── Following her butterfly ──────────────────────────────────
let babies = [null, null];

function drawBabyFollowers(x, y, rotation, wingPhase, dt) {
  if (!nestHatched()) return;

  babies = babies.map((baby, i) => {
    const side = i ? 1 : -1;
    const tx = x + side * 46 * sizeScale;
    const ty = y + 38 * sizeScale;
    const b = baby || { x: tx, y: ty };
    const ease = 1 - Math.pow(i ? 0.09 : 0.05, dt); // one dawdles more
    b.x += (tx - b.x) * ease;
    b.y += (ty - b.y) * ease;
    drawButterfly(b.x, b.y, rotation * 0.6, 1, wingPhase * 1.3 + i * 2, 0.55 * sizeScale, babyPalette(i));
    return b;
  });
}

// ── In the garden ────────────────────────────────────────────
let nestWiggle = 0;

function nestSpot() {
  return { x: W * 0.5, y: H * 0.7, size: clamp(Math.min(W, H) * 0.11, 58, 100) };
}

function drawCocoon(g, x, y, s, lean, color) {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  // a stalk, then a soft pod that narrows to a point at the top
  g.strokeStyle = '#5d7d2e';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -s * 0.7);
  g.quadraticCurveTo(s * 0.02, -s * 0.8, s * 0.1, -s * 0.82);
  g.stroke();
  g.beginPath();
  g.moveTo(0, -s * 0.72);
  g.bezierCurveTo(s * 0.08, -s * 0.56, s * 0.27, -s * 0.44, s * 0.2, -s * 0.22);
  g.bezierCurveTo(s * 0.16, -s * 0.06, s * 0.07, s * 0.04, 0, s * 0.06);
  g.bezierCurveTo(-s * 0.07, s * 0.04, -s * 0.16, -s * 0.06, -s * 0.2, -s * 0.22);
  g.bezierCurveTo(-s * 0.27, -s * 0.44, -s * 0.08, -s * 0.56, 0, -s * 0.72);
  g.fillStyle = '#dcedaa';
  g.fill();
  g.strokeStyle = '#7f9c43';
  g.lineWidth = 2;
  g.stroke();
  // wraps, plus a hint of the wing color inside
  g.strokeStyle = color;
  g.lineWidth = 4;
  for (const k of [-0.46, -0.3, -0.14]) {
    g.beginPath();
    g.moveTo(-s * 0.17, s * k);
    g.quadraticCurveTo(0, s * (k + 0.08), s * 0.17, s * k);
    g.stroke();
  }
  g.restore();
}

function drawNest(t, dt) {
  if (!nestActive()) return;
  const { x, y, size: s } = nestSpot();
  nestWiggle = Math.max(0, nestWiggle - dt * 1.4);

  // twigs
  ctx.save();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.72, s * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c4934f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(i * 2.1) * s * 0.08, y + Math.cos(i * 1.7) * s * 0.06,
      s * 0.62, s * 0.2, Math.sin(i) * 0.18, i * 0.7, i * 0.7 + 2.4);
    ctx.stroke();
  }
  ctx.restore();

  if (nestHatched()) {
    [0, 1].forEach(i => {
      const a = t * 0.8 + i * Math.PI;
      drawButterfly(
        x + Math.cos(a) * s * 0.8,
        y - s * 0.7 + Math.sin(a * 2) * s * 0.18 - Math.sin(nestWiggle * Math.PI) * 24,
        Math.sin(a) * 0.25, 1, t * 9 + i * 2, s / 90, babyPalette(i));
    });
    return;
  }

  // The closer to hatching, the more they wiggle on their own.
  const nearly = nestState.words / CONTENT.bigSister.wordsToHatch;
  [0, 1].forEach(i => {
    const idle = Math.sin(t * (2 + nearly * 6) + i * 2) * (0.04 + nearly * 0.14);
    const tapped = Math.sin(t * 22 + i) * 0.35 * nestWiggle;
    const color = WING_COLORS[CONTENT.bigSister.babyColors[i]]?.[0] || '#dc64f0';
    drawCocoon(ctx, x + (i ? 1 : -1) * s * 0.24, y + s * 0.04, s * (0.85 + nearly * 0.3), idle + tapped, color);
  });
}

// Returns true when the tap was on the nest.
function tapNest(pos) {
  if (!nestActive()) return false;
  const { x, y, size: s } = nestSpot();
  if (Math.hypot(pos.x - x, pos.y - (y - s * 0.3)) > s * 0.9) return false;

  nestWiggle = 1;
  spawnBurst(x, y - s * 0.3, 22);
  playLetterPopSound();
  showToast(nestHatched() ? '💛 Hello, big sister!' : 'Spell words to help them grow!');
  return true;
}

// ── Explaining it ────────────────────────────────────────────
const nestIntro = document.getElementById('nest-intro-overlay');

function nestHelpText() {
  if (nestHatched()) return 'Your two baby butterflies fly along with you! 🦋🦋';
  const n = CONTENT.bigSister.wordsToHatch;
  return `Two little cocoons are in your garden! Spell ${n} words to help them hatch. Tap 🌸 to visit them.`;
}

// The How to Play box only mentions the nest once it is there.
function refreshNestHelp() {
  const help = document.getElementById('tutorial-nest');
  help.classList.toggle('hidden', !nestActive());
  if (nestActive()) help.textContent = nestHelpText();
}

// Pops up once, the first time she meets the cocoons.
function maybeExplainNest() {
  if (!nestActive() || nestState.explained || nestHatched()) return;

  const g = document.getElementById('nest-intro-picture').getContext('2d');
  g.clearRect(0, 0, 320, 220);
  g.fillStyle = '#8a5a2b';
  g.beginPath();
  g.ellipse(160, 180, 110, 32, 0, 0, Math.PI * 2);
  g.fill();
  CONTENT.bigSister.babyColors.forEach((name, i) => {
    drawCocoon(g, i ? 195 : 125, 182, 170, i ? 0.08 : -0.08, WING_COLORS[name]?.[0] || '#dc64f0');
  });

  document.getElementById('nest-intro-text').textContent = nestHelpText();
  nestIntro.classList.remove('hidden');
}

document.getElementById('nest-intro-btn').addEventListener('click', () => {
  nestIntro.classList.add('hidden');
  nestState.explained = true;
  saveNest();
});

// ── Progress while she plays ─────────────────────────────────
// Two cocoons and one dot per word, so the goal is always in view.
function drawNestProgress(g, x, y, t) {
  const need = CONTENT.bigSister.wordsToHatch;
  const done = Math.min(nestState.words, need);
  const w = Math.max(132, need * 22 + 22);
  const h = 92;

  g.save();
  g.fillStyle = 'rgba(70, 20, 110, 0.78)';
  g.strokeStyle = '#ffd700';
  g.lineWidth = 2.5;
  g.beginPath();
  g.roundRect(x, y, w, h, 20);
  g.fill();
  g.stroke();

  CONTENT.bigSister.babyColors.forEach((name, i) => {
    // every so often they give a wiggle, more as they get closer
    const wiggle = Math.sin(t * 3) > 0.7 ? Math.sin(t * 24 + i) * (0.08 + done / need * 0.22) : 0;
    drawCocoon(g, x + w / 2 + (i ? 20 : -20), y + 60, 60, wiggle, WING_COLORS[name]?.[0] || '#dc64f0');
  });

  for (let i = 0; i < need; i++) {
    g.beginPath();
    g.arc(x + w / 2 + (i - (need - 1) / 2) * 22, y + 76, 7.5, 0, Math.PI * 2);
    g.fillStyle = i < done ? '#ffd700' : 'rgba(255, 255, 255, 0.35)';
    g.fill();
  }
  g.restore();
}

// Bottom-left, below where letters are ever placed.
function drawNestBadge(t) {
  if (!nestActive() || nestHatched()) return;
  drawNestProgress(ctx, 12, H - 104, t);
}

function showWinProgress() {
  const picture = document.getElementById('nest-progress');
  const show = nestActive() && !nestHatched();
  picture.classList.toggle('hidden', !show);
  if (!show) return;
  const g = picture.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 160, 100);
  drawNestProgress(g, (160 - Math.max(132, CONTENT.bigSister.wordsToHatch * 22 + 22)) / 2, 4, 0);
}

// ── The hatching ─────────────────────────────────────────────
const hatchOverlay = document.getElementById('hatch-overlay');
const hatchCanvas  = document.getElementById('hatch-picture');
const BURST_AT = 2.2;  // seconds into the animation
const WORDS_AT = 4.2;

let hatchFrame = null;
let hatchDone = null;

function hatchPending() {
  return nestHatched() && !nestState.celebrated;
}

function drawHatch(g, t) {
  g.clearRect(0, 0, 360, 300);

  g.fillStyle = '#8a5a2b';
  g.beginPath();
  g.ellipse(180, 250, 120, 34, 0, 0, Math.PI * 2);
  g.fill();

  [0, 1].forEach(i => {
    const side = i ? 1 : -1;
    const x = 180 + side * 45;
    const color = WING_COLORS[CONTENT.bigSister.babyColors[i]]?.[0] || '#dc64f0';

    if (t < BURST_AT) {
      const shake = Math.sin(t * (14 + t * 8) + i * 2) * (0.05 + t / BURST_AT * 0.25);
      drawCocoon(g, x, 250, 170, shake, color);
      // cracks of light just before they open
      if (t > BURST_AT * 0.6) {
        g.strokeStyle = '#fff7a8';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x - 4, 150);
        g.lineTo(x + 8, 175);
        g.lineTo(x - 6, 195);
        g.lineTo(x + 5, 218);
        g.stroke();
      }
      return;
    }

    const since = t - BURST_AT;
    // sparks
    if (since < 1.2) {
      g.fillStyle = `rgba(255, 230, 120, ${1 - since / 1.2})`;
      for (let k = 0; k < 14; k++) {
        const a = k / 14 * Math.PI * 2;
        g.beginPath();
        g.arc(x + Math.cos(a) * since * 120, 190 + Math.sin(a) * since * 120, 5, 0, Math.PI * 2);
        g.fill();
      }
    }
    const grow = Math.min(1, since / 1.4);
    const bx = x + side * grow * 40 + Math.sin(since * 1.7 + i * 3) * 18;
    const by = 205 - grow * 105 + Math.sin(since * 2.4 + i * 2) * 14;
    drawButterflyOn(g, bx, by, Math.sin(since * 1.7) * 0.2 * side, 1, since * 11 + i, 0.5 + grow * 1.2, babyPalette(i));
  });
}

// done() runs after she taps the button.
function showHatching(done) {
  hatchDone = done || null;
  hatchOverlay.classList.remove('hidden', 'burst', 'ready');
  playSurpriseSound();

  const g = hatchCanvas.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  const start = performance.now();
  cancelAnimationFrame(hatchFrame);
  const step = now => {
    const t = Math.max(0, (now - start) / 1000);
    drawHatch(g, t);
    if (t >= BURST_AT && !hatchOverlay.classList.contains('burst')) {
      hatchOverlay.classList.add('burst');
      playSuccessSound();
    }
    if (t >= WORDS_AT) hatchOverlay.classList.add('ready');
    hatchFrame = requestAnimationFrame(step);
  };
  hatchFrame = requestAnimationFrame(step);
}

document.getElementById('hatch-btn').addEventListener('click', () => {
  hatchOverlay.classList.add('hidden');
  cancelAnimationFrame(hatchFrame);
  nestState.celebrated = true;
  saveNest();
  hatchDone?.();
});
