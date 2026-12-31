/* ============================================================
   Harper's Butterfly Garden — Game Logic
   Scenes, words, rewards and music live in content.js.
   ============================================================ */

'use strict';

// ── Canvas & Context ────────────────────────────────────────
const canvas = document.getElementById('game-canvas');
const ctx    = canvas.getContext('2d');

// Everything is drawn in CSS pixels (W x H). The canvas itself is
// bigger by the screen's pixel density (dpr) so it stays sharp on
// retina tablets and phones.
let W = 0;
let H = 0;
let dpr = 1;

// Makes the butterfly and letters a little bigger on large screens.
let sizeScale = 1;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function shuffle(arr) {
  // Fisher-Yates
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ── DOM refs ────────────────────────────────────────────────
const shell              = document.getElementById('game-shell');
const welcomeOverlay     = document.getElementById('welcome-overlay');
const winOverlay         = document.getElementById('win-overlay');
const instructionOverlay = document.getElementById('instruction-overlay');
const startBtn           = document.getElementById('start-btn');
const continueBtn        = document.getElementById('continue-btn');
const winGardenBtn       = document.getElementById('win-garden-btn');
const gardenOpenBtn      = document.getElementById('garden-open-btn');
const gardenBtn          = document.getElementById('garden-btn');
const gardenBackBtn      = document.getElementById('garden-back-btn');
const muteBtn            = document.getElementById('mute-btn');
const restartBtn         = document.getElementById('restart-btn');
const toast              = document.getElementById('toast');
const topBar             = document.getElementById('top-bar');
const sceneBanner        = document.getElementById('scene-banner');
const newRibbon          = document.getElementById('new-ribbon');
const progressTracker    = document.getElementById('progress-tracker');
const winTitle           = document.getElementById('win-title');
const tutorialBtn        = document.getElementById('tutorial-btn');
const tutorialOverlay    = document.getElementById('tutorial-overlay');
const closeTutorialBtn   = document.getElementById('close-tutorial-btn');
const backgroundLayer    = document.getElementById('background-layer');

let trackerLetters = [];

function refreshTrackerRefs() {
  trackerLetters = document.querySelectorAll('.tracker-letter');
}

// ── Scenes ──────────────────────────────────────────────────
const SCENES = CONTENT.scenes;
let currentScene = SCENES[0];
let sceneBag = [];

function sceneById(id) {
  return SCENES.find(s => s.id === id) || null;
}

function setSceneBackground(scene) {
  backgroundLayer.style.backgroundImage = `url('${scene.bg}')`;
}

let hasPickedScene = false;

function inOpeningSeason() {
  return CONTENT.opening.months.includes(new Date().getMonth() + 1);
}

// Every scene gets a turn before any repeats, and never twice in a row.
// In season, the first one after opening the game is a seasonal scene.
function pickScene() {
  if (!hasPickedScene) {
    hasPickedScene = true;
    if (inOpeningSeason()) {
      const first = shuffle(CONTENT.opening.scenes.map(sceneById).filter(Boolean))[0];
      if (first) {
        sceneBag = shuffle(SCENES.filter(s => s !== first));
        return first;
      }
    }
  }

  if (sceneBag.length === 0) {
    sceneBag = shuffle([...SCENES]);
    const last = sceneBag.length - 1;
    if (sceneBag.length > 1 && sceneBag[last] === currentScene) {
      [sceneBag[0], sceneBag[last]] = [sceneBag[last], sceneBag[0]];
    }
  }
  return sceneBag.pop();
}

let sceneBannerTimer = null;

function showSceneBanner(name) {
  sceneBanner.textContent = name;
  sceneBanner.classList.add('visible');
  if (sceneBannerTimer) clearTimeout(sceneBannerTimer);
  sceneBannerTimer = setTimeout(() => {
    sceneBanner.classList.remove('visible');
    sceneBannerTimer = null;
  }, 3200);
}

// ── Word System ────────────────────────────────────────────
const FIRST_WORD = CONTENT.nameWords[0];

let currentWord = FIRST_WORD;
let hasPlayedOnce = false;
const wordBags = {}; // one shuffled bag of words per scene

// The first game of every launch is Harper's name. After that, words
// come from the scene's own list (plus her name now and then).
function pickWord(scene) {
  if (!hasPlayedOnce) {
    hasPlayedOnce = true;
    return FIRST_WORD;
  }

  let bag = wordBags[scene.id];
  if (!bag || bag.length === 0) {
    const extra = nestActive() ? CONTENT.bigSister.words : [];
    bag = wordBags[scene.id] = shuffle([...scene.words, ...CONTENT.nameWords, ...extra]);
    const last = bag.length - 1;
    if (bag.length > 1 && bag[last] === currentWord) {
      [bag[0], bag[last]] = [bag[last], bag[0]];
    }
  }
  return bag.pop();
}

// Shrinks the letter circles so a long word always fits on the screen.
function fitTracker(count) {
  const barWidth = topBar.clientWidth || window.innerWidth;
  const controlsInline = window.innerWidth > 640;
  const reserved = 28 + 16 + (controlsInline ? 196 : 0) + (count - 1) * 5;
  const size = clamp(Math.floor((barWidth - reserved) / count), 24, 40);
  progressTracker.style.setProperty('--tk', size + 'px');
}

function buildTracker(word) {
  progressTracker.innerHTML = '';

  word.split('').forEach((char, i) => {
    const span = document.createElement('span');
    span.className = 'tracker-letter';
    span.dataset.index = i;
    span.textContent = char;
    progressTracker.appendChild(span);
  });

  fitTracker(word.length);
  refreshTrackerRefs();
}

tutorialBtn.addEventListener('click', () => {
  refreshNestHelp();
  tutorialOverlay.classList.remove('hidden');
});

closeTutorialBtn.addEventListener('click', () => {
  tutorialOverlay.classList.add('hidden');
});

// ── Grown-up reset ───────────────────────────────────────────
// Held for a few seconds, then confirmed, so little fingers don't
// erase the garden. The nest stays on; only its progress starts over.
const RESET_HOLD_MS = 3000;
const resetBtn = document.getElementById('reset-btn');
const resetOverlay = document.getElementById('reset-overlay');
let resetHoldTimer = null;

function endResetHold() {
  clearTimeout(resetHoldTimer);
  resetHoldTimer = null;
  resetBtn.classList.remove('holding');
}

resetBtn.addEventListener('pointerdown', () => {
  endResetHold();
  resetBtn.classList.add('holding');
  resetHoldTimer = setTimeout(() => {
    endResetHold();
    resetOverlay.classList.remove('hidden');
  }, RESET_HOLD_MS);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(type => resetBtn.addEventListener(type, endResetHold));
resetBtn.addEventListener('contextmenu', e => e.preventDefault()); // long-press menu

document.getElementById('reset-cancel-btn').addEventListener('click', () => {
  resetOverlay.classList.add('hidden');
});

// Sound setting and the saved offline copy are left alone.
function clearSavedGame() {
  try {
    let nestOn = false;
    try { nestOn = JSON.parse(localStorage.getItem(NEST_SAVE_KEY))?.active === true; } catch (_) {}
    [LEVEL_SAVE_KEY, OLD_SAVE_KEY, REWARD_SAVE_KEY, SEEN_KEY, DESIGN_SAVE_KEY, NEST_SAVE_KEY]
      .forEach(key => localStorage.removeItem(key));
    // once the nest is on it stays on
    if (nestOn) localStorage.setItem(NEST_SAVE_KEY, JSON.stringify({ active: true, words: 0 }));
  } catch (_) {}
}

// The one-time reset that comes with a new version (see content.js).
const RESET_DONE_KEY = 'harpers-garden-reset-v1';

function resetOnceIfNew() {
  const id = CONTENT.resetOnce;
  if (!id) return;
  try {
    if (localStorage.getItem(RESET_DONE_KEY) === id) return;
    // Remember first: if this can't be saved, nothing is erased, rather
    // than erasing on every launch.
    localStorage.setItem(RESET_DONE_KEY, id);
  } catch (_) {
    return;
  }
  clearSavedGame();
}

document.getElementById('reset-confirm-btn').addEventListener('click', () => {
  clearSavedGame();
  location.reload();
});

// ── State machine ───────────────────────────────────────────
// states: 'welcome' | 'playing' | 'won' | 'garden'
let gameState = 'welcome';

// ── Power Ups ──────────────────────────────────────────────
let powerUp = null;
let activePowerUp = null;
let powerUpTimer = null;
let activePowerUpEndsAt = 0;
const SURPRISE_DURATION_MS = 8000;

const POWER_UP_TYPES = [
  'GIANT',
  'FLOCK',
  'RAINBOW_TRAIL',
  'FLOWER_BLOOM',
  'SPARKLE_STORM',
  'NIGHT_MODE_WITH_FIREFLIES'
];

let powerUpBag = [];

function refillPowerUpBag() {
  powerUpBag = shuffle([...POWER_UP_TYPES, 'RAINBOW_TRAIL']);
}

function getNextPowerUpType() {
  if (powerUpBag.length === 0) {
    refillPowerUpBag();
  }

  return powerUpBag.pop(); // removes + returns last item
}

// ── Mute ────────────────────────────────────────────────────
let muted = false;
const MUTE_SAVE_KEY = 'harpers-garden-muted-v1';

// ── Audio ───────────────────────────────────────────────────
let audioCtx = null;
let masterGain = null;
let bgMusic = null;
let successSound = null;
let bgMusicGain = null;   // only used where audio.volume is ignored (iPhone, iPad)
let successGain = null;

const BG_MUSIC_VOLUME = 0.192;
const SUCCESS_VOLUME  = 0.2;
const BG_MUSIC_TRACKS = CONTENT.music;
let currentBgMusicIndex = Math.floor(Math.random() * BG_MUSIC_TRACKS.length);

// iPhones and iPads ignore audio.volume and always play at full blast.
// There, send the music through Web Audio so it can be turned down.
const volumeIsSettable = (() => {
  try {
    const probe = new Audio();
    probe.volume = 0.5;
    return probe.volume === 0.5;
  } catch (_) {
    return true;
  }
})();
const routeViaWebAudio = !volumeIsSettable && /^https?:$/.test(location.protocol);

function attachWebAudioGain(el, volume) {
  if (!routeViaWebAudio) return null;
  const ac = ensureAudioContext();
  if (!ac) return null;
  try {
    const source = ac.createMediaElementSource(el);
    const gain = ac.createGain();
    gain.gain.value = muted ? 0 : volume;
    source.connect(gain);
    gain.connect(ac.destination);
    return gain;
  } catch (_) {
    return null;
  }
}

function pickNextBgMusicIndex() {
  if (BG_MUSIC_TRACKS.length <= 1) return 0;

  let nextIndex = currentBgMusicIndex;
  while (nextIndex === currentBgMusicIndex) {
    nextIndex = Math.floor(Math.random() * BG_MUSIC_TRACKS.length);
  }
  return nextIndex;
}

function setBackgroundMusicTrack(index) {
  ensureMediaAudio();
  if (!bgMusic) return;

  currentBgMusicIndex = index;
  bgMusic.src = BG_MUSIC_TRACKS[currentBgMusicIndex];
  bgMusic.load();
  syncAudioMute();
}

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = muted ? 0 : 0.9;
    masterGain.connect(audioCtx.destination);
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

function ensureMediaAudio() {
  if (!bgMusic) {
    bgMusic = new Audio();
    bgMusic.preload = 'auto';
    bgMusicGain = attachWebAudioGain(bgMusic, BG_MUSIC_VOLUME);
    bgMusic.addEventListener('ended', () => {
      const nextIndex = pickNextBgMusicIndex();
      setBackgroundMusicTrack(nextIndex);

      if (!muted && gameState !== 'welcome') {
        bgMusic.play().catch(() => {});
      }
    });
    setBackgroundMusicTrack(currentBgMusicIndex);
  }

  if (!successSound) {
    successSound = new Audio(CONTENT.successSound);
    successSound.preload = 'auto';
    successGain = attachWebAudioGain(successSound, SUCCESS_VOLUME);
    successSound.addEventListener('ended', () => {
      if (!muted && bgMusic && gameState !== 'welcome') {
        bgMusic.play().catch(() => {});
      }
    });
    syncAudioMute();
  }
}

function syncAudioMute() {
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.9;

  if (bgMusic) {
    if (bgMusicGain) bgMusicGain.gain.value = muted ? 0 : BG_MUSIC_VOLUME;
    else bgMusic.volume = muted ? 0 : BG_MUSIC_VOLUME;
  }
  if (successSound) {
    if (successGain) successGain.gain.value = muted ? 0 : SUCCESS_VOLUME;
    else successSound.volume = muted ? 0 : SUCCESS_VOLUME;
  }
}

function saveMuteState() {
  try {
    localStorage.setItem(MUTE_SAVE_KEY, JSON.stringify(muted));
  } catch (_) {}
}

function loadMuteState() {
  try {
    const raw = localStorage.getItem(MUTE_SAVE_KEY);
    if (raw === null) return;
    muted = JSON.parse(raw) === true;
  } catch (_) {}
}

function syncMuteButton() {
  muteBtn.textContent = muted ? '🔇' : '🔊';
}

function primeAudio() {
  ensureAudioContext();
  ensureMediaAudio();

  if (!muted && bgMusic?.paused) {
    bgMusic.play().catch(() => {});
  }
}

// Quiet the music when the app goes to the background.
document.addEventListener('visibilitychange', () => {
  if (!bgMusic) return;

  if (document.hidden) {
    bgMusic.pause();
  } else if (!muted && gameState !== 'welcome' && successSound?.paused !== false) {
    bgMusic.play().catch(() => {});
  }
});

function playSuccessSound() {
  if (muted) return;
  ensureMediaAudio();
  if (!successSound) return;

  bgMusic?.pause();
  successSound.currentTime = 0;
  successSound.play().catch(() => {});
}

function playLetterPopSound() {
  if (muted) return;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520 + Math.random() * 120, now);
  osc.frequency.exponentialRampToValueAtTime(780 + Math.random() * 100, now + 0.06);
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.15);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1500, now);
  filter.Q.value = 0.8;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.13, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 0.18);
}

function playSurpriseSound() {
  if (muted) return;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, index) => {
    const start = now + index * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = index % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.04, start + 0.16);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(start);
    osc.stop(start + 0.28);
  });
}

// ── Idle Hint ───────────────────────────────────────────────
// After a quiet moment, one missing letter bounces in the top bar
// and rings like a bell out in the garden so it is easy to spot.
const IDLE_HINT_MS = 8000;

let idleHintTimer = null;
let hintedLetterIndex = null;

function clearIdleHint() {
  if (idleHintTimer) {
    clearTimeout(idleHintTimer);
    idleHintTimer = null;
  }

  hintedLetterIndex = null;
  trackerLetters.forEach(el => el.classList.remove('hint'));
}

function scheduleIdleHint() {
  clearIdleHint();

  if (gameState !== 'playing') return;

  idleHintTimer = setTimeout(() => {
    const uncollected = letters.filter(l => !l.collected);
    if (uncollected.length === 0 || gameState !== 'playing') return;

    const letter = uncollected[Math.floor(Math.random() * uncollected.length)];
    hintedLetterIndex = letter.index;

    trackerLetters[letter.index]?.classList.add('hint');
  }, IDLE_HINT_MS);
}

function resetIdleHintTimer() {
  clearIdleHint();
  scheduleIdleHint();
}

// ── Butterfly (player-controlled) ───────────────────────────
const butterfly = {
  x: 0, y: 0,
  targetX: 0, targetY: 0,
  vx: 0, vy: 0,      // velocity in px/s
  bobPhase: 0,
  wingPhase: 0,
  rotation: 0,
};

// Spring constants for frame-rate-independent physics
const SPRING_K    = 60;    // px/s² per px of distance
const DAMP_PER_S  = 0.001; // fraction of velocity remaining after 1 full second

// ── Demo butterfly (welcome screen animation) ────────────────
const demo = {
  phase: 0,
  wingPhase: Math.random() * Math.PI * 2,
  trailTimer: 0,
};

// ── Letters ─────────────────────────────────────────────────
// Letters are scattered so they never bunch up, then numbered in reading
// order (left to right on wide screens, top to bottom on tall ones).
// Positions are stored as fractions (0–1) so they survive a resize.
let letters = [];

const COLLECT_RADIUS = 55;  // forgiving for small fingers
const LETTER_RADIUS  = 30;

function letterX(l) { return l.fx * W; }
function letterY(l) { return l.fy * H; }

function topInset() {
  const bottom = topBar.getBoundingClientRect().bottom;
  return bottom > 0 ? bottom : 70;
}

// "Best candidate" scattering: for each point try several random spots
// and keep the one farthest from the points already placed.
function scatterPoints(count, box, sep, avoid, rand = Math.random) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    let best = null;
    let bestScore = -1;

    for (let k = 0; k < 40; k++) {
      const p = {
        x: box.minX + rand() * (box.maxX - box.minX),
        y: box.minY + rand() * (box.maxY - box.minY),
      };
      if (avoid && Math.hypot(p.x - avoid.x, p.y - avoid.y) < avoid.r) continue;

      let nearest = Infinity;
      for (const q of pts) nearest = Math.min(nearest, Math.hypot(p.x - q.x, p.y - q.y));

      // Anything already far enough apart ties, so layouts stay varied.
      const score = Math.min(nearest, sep) + rand() * 0.001;
      if (score > bestScore) { bestScore = score; best = p; }
    }

    pts.push(best || { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 });
  }
  return pts;
}

function placeLetters() {
  const padX   = Math.max(60, W * 0.07);
  const minY   = topInset() + 44;
  const maxY   = H - Math.max(120, H * 0.13);
  const box    = { minX: padX, maxX: W - padX, minY, maxY: Math.max(minY + 40, maxY) };
  const sep    = COLLECT_RADIUS * sizeScale * 2.3;
  const start  = { x: W / 2, y: H / 2, r: COLLECT_RADIUS * sizeScale * 1.8 };

  const pts = scatterPoints(letters.length, box, sep, start);
  pts.sort(W >= H ? (a, b) => a.x - b.x : (a, b) => a.y - b.y);

  letters.forEach((l, i) => {
    l.fx = pts[i].x / W;
    l.fy = pts[i].y / H;
  });
}

function initLetters(word, collectedFlags = null) {
  letters = word.split('').map((char, i) => ({
    char,
    index: i,
    fx: 0.5,
    fy: 0.5,
    collected: !!(collectedFlags && collectedFlags[i]),
    glowPhase: Math.random() * Math.PI * 2,
  }));

  // Build the tracker first: its height decides where letters may go.
  buildTracker(word);
  letters.forEach((l, i) => {
    if (l.collected) trackerLetters[i].classList.add('collected');
  });

  placeLetters();
}

// ── Saved progress ───────────────────────────────────────────
// The level save remembers the word, the scene and which letters are
// found, so closing the app mid-word picks up exactly where it left off.
const LEVEL_SAVE_KEY = 'harpers-garden-level-v2';
const OLD_SAVE_KEY   = 'harpers-garden-v1'; // from before words were saved

function saveProgress() {
  try {
    localStorage.setItem(LEVEL_SAVE_KEY, JSON.stringify({
      word: currentWord,
      sceneId: currentScene.id,
      collected: letters.map(l => l.collected),
    }));
  } catch (_) { /* storage blocked — ignore */ }
}

function readSavedLevel() {
  try {
    const raw = localStorage.getItem(LEVEL_SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved.word !== 'string' || !/^[A-Z]{2,12}$/.test(saved.word)) return null;
    if (!Array.isArray(saved.collected) || saved.collected.length !== saved.word.length) return null;
    if (saved.collected.every(Boolean)) return null; // a finished word never resumes
    return saved;
  } catch (_) {
    return null;
  }
}

function clearProgress() {
  try {
    localStorage.removeItem(LEVEL_SAVE_KEY);
    localStorage.removeItem(OLD_SAVE_KEY);
  } catch (_) {}
}

// ── Rewards ──────────────────────────────────────────────────
const REWARD_SAVE_KEY = 'harpers-garden-rewards-v1';
const REWARD_ORDER = ['butterfly', 'flower', 'animal', 'treasure'];

let rewardState = { unlockedRewardIds: [], wordsCompleted: 0 };
let justUnlockedId = null;

function rewardById(id) {
  return CONTENT.rewards.find(r => r.id === id) || null;
}

function loadRewards() {
  try {
    const raw = localStorage.getItem(REWARD_SAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    const ids = Array.isArray(saved?.unlockedRewardIds) ? saved.unlockedRewardIds : [];
    rewardState.unlockedRewardIds = [...new Set(ids)].filter(id => rewardById(id));
    rewardState.wordsCompleted = Number.isFinite(saved?.wordsCompleted) ? saved.wordsCompleted : 0;
  } catch (_) { /* corrupted save — start fresh */ }
}

function saveRewards() {
  try {
    localStorage.setItem(REWARD_SAVE_KEY, JSON.stringify(rewardState));
  } catch (_) {}
}

// One new garden item per finished word. Categories take turns so the
// garden fills out evenly, and nothing repeats until everything is found.
function unlockNextReward() {
  const locked = CONTENT.rewards.filter(r => !rewardState.unlockedRewardIds.includes(r.id));
  const turn = rewardState.wordsCompleted;
  rewardState.wordsCompleted += 1;

  if (locked.length === 0) {
    saveRewards();
    return { reward: null };
  }

  let pool = [];
  for (let i = 0; i < REWARD_ORDER.length && pool.length === 0; i++) {
    const category = REWARD_ORDER[(turn + i) % REWARD_ORDER.length];
    pool = locked.filter(r => r.category === category);
  }
  if (pool.length === 0) pool = locked;

  const reward = pool[Math.floor(Math.random() * pool.length)];
  rewardState.unlockedRewardIds.push(reward.id);
  justUnlockedId = reward.id;
  saveRewards();
  return { reward };
}

// ── Start screen picture ─────────────────────────────────────
function refreshSplash() {
  const { months, image } = CONTENT.winterSplash;
  const src = months.includes(new Date().getMonth() + 1) ? image : CONTENT.splash;
  // a full address, so it resolves the same from the stylesheet
  welcomeOverlay.style.setProperty('--splash', `url('${new URL(src, document.baseURI).href}')`);
}

// ── "New!" ribbon on the splash screen ───────────────────────
const SEEN_KEY = 'harpers-garden-seen-v1';

// The nest has its own "New!" message, which takes over once it is on.
function currentAnnouncement() {
  return nestActive() ? CONTENT.bigSister.announcement : CONTENT.announcement;
}

function refreshRibbon() {
  const note = currentAnnouncement();
  let seen = null;
  try { seen = localStorage.getItem(SEEN_KEY); } catch (_) {}

  if (note && seen !== note.id) {
    newRibbon.textContent = note.text;
    newRibbon.classList.remove('hidden');
  } else {
    newRibbon.classList.add('hidden');
  }
}

function markAnnouncementSeen() {
  const note = currentAnnouncement();
  if (!note) return;
  try { localStorage.setItem(SEEN_KEY, note.id); } catch (_) {}
  newRibbon.classList.add('hidden');
}

// ── Particles ───────────────────────────────────────────────
let particles = [];
let rainbowTrail = [];
let flowerBlooms = [];
let sparkleStorm = [];
let fireflies = [];
let spiralDash = null;

function spawnBurst(x, y, count = 20) {
  const colors = ['#ff80d5','#c77dff','#ffdb58','#80ffea','#ff9a3c','#ffffff'];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 200; // px/s
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      life: 1,
      maxLife: 0.9 + Math.random() * 0.9,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 4 + Math.random() * 6,
    });
  }
}

// dt keeps the trail the same thickness on 60 Hz and 120 Hz screens.
function spawnTrail(x, y, dt = 1 / 60) {
  if (Math.random() > Math.min(1, 0.6 * dt * 60)) return;
  particles.push({
    x: x + (Math.random() - 0.5) * 14,
    y: y + (Math.random() - 0.5) * 14,
    vx: (Math.random() - 0.5) * 30,
    vy: -30 - Math.random() * 60,
    life: 1,
    maxLife: 0.25 + Math.random() * 0.25,
    color: Math.random() > 0.5 ? '#e0b0ff' : '#ffd6f0',
    size: 2 + Math.random() * 2,
  });
}

function spawnPetalBurst() {
  const colors = ['#ffb3de','#c3b1e1','#ffd700','#b5ead7','#ff9eb5','#ffffff'];

  for (let i = 0; i < 140; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;

    particles.push({
      x: W * (0.1 + Math.random() * 0.8),
      y: -30 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 90 + side * 25,
      vy: 50 + Math.random() * 170,
      life: 1,
      maxLife: 3.0 + Math.random() * 2.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 7 + Math.random() * 11,
      petal: true,
    });
  }
}

function updateParticles(dt) {
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) {
    p.x  += p.vx * dt;
    p.y  += p.vy * dt;
    if (!p.petal) p.vy += 120 * dt; // gravity px/s²
    p.life -= dt / p.maxLife;
  }
}

const RAINBOW_COLORS = ['#ff4d6d', '#ff9f1c', '#ffe45e', '#4cd964', '#3fa7ff', '#9b5cff'];
const RAINBOW_PER_SECOND = 240;
let rainbowAcc = 0;
let rainbowColorIndex = 0;

function spawnRainbowParticle(x, y) {
  const angle = Math.random() * Math.PI * 2;
  const drift = 20 + Math.random() * 35;

  rainbowTrail.push({
    x: x + (Math.random() - 0.5) * 24,
    y: y + (Math.random() - 0.5) * 24,
    vx: Math.cos(angle) * drift,
    vy: Math.sin(angle) * drift - 12,
    life: 1,
    maxLife: 0.55 + Math.random() * 0.45,
    color: RAINBOW_COLORS[rainbowColorIndex++ % RAINBOW_COLORS.length],
    size: 6 + Math.random() * 8,
  });
}

function updateRainbowTrail(dt) {
  rainbowTrail = rainbowTrail.filter(p => p.life > 0);

  for (const p of rainbowTrail) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.2, dt);
    p.vy *= Math.pow(0.2, dt);
    p.life -= dt / p.maxLife;
  }
}

// A wide faint circle under a bright one gives the glow without the
// cost of a blur on every particle.
function drawRainbowTrail() {
  for (const p of rainbowTrail) {
    const alpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;

    ctx.globalAlpha = alpha * 0.25;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.9;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function initFlowerBloom() {
  flowerBlooms = [];
  const petalColors = ['#ff77b7', '#ffb347', '#ffd93d', '#8be28b', '#8ec5ff', '#d5a6ff'];
  const count = 18;

  for (let i = 0; i < count; i++) {
    flowerBlooms.push({
      x: W * (0.08 + Math.random() * 0.84),
      y: H * (0.18 + Math.random() * 0.68),
      size: 24 + Math.random() * 26,
      color: petalColors[Math.floor(Math.random() * petalColors.length)],
      centerColor: Math.random() > 0.5 ? '#fff3a6' : '#ffe066',
      rotation: Math.random() * Math.PI * 2,
      petals: 5 + Math.floor(Math.random() * 3),
      drift: (Math.random() - 0.5) * 16,
      twirl: (Math.random() - 0.5) * 0.8,
      delay: Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: 5.2 + Math.random() * 1.2,
    });
  }
}

function updateFlowerBloom(dt) {
  flowerBlooms = flowerBlooms.filter(f => f.life < f.maxLife + f.delay);

  for (const f of flowerBlooms) {
    f.life += dt;
    f.phase += dt * 2.2;
    f.rotation += f.twirl * dt;
    f.y += Math.sin(f.phase) * 1.8 * dt;
    f.x += f.drift * dt;
  }
}

function drawFlowerBloom() {
  for (const f of flowerBlooms) {
    const age = f.life - f.delay;
    if (age <= 0) continue;

    const appear = Math.min(1, age / 0.45);
    const disappear = Math.min(1, Math.max(0, (f.maxLife - age) / 0.8));
    const alpha = Math.min(appear, disappear);
    if (alpha <= 0) continue;

    const scale = 0.35 + Math.sin(Math.min(1, appear) * Math.PI * 0.5) * 0.75;

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rotation);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha * 0.95;

    for (let i = 0; i < f.petals; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / f.petals);
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.ellipse(0, -f.size * 0.42, f.size * 0.24, f.size * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = f.centerColor;
    ctx.shadowColor = 'rgba(255, 240, 120, 0.9)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(0, 0, f.size * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function initSparkleStorm() {
  sparkleStorm = [];

  for (let i = 0; i < 150; i++) {
    sparkleStorm.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 20,
      vy: -6 + Math.random() * 12,
      size: 5 + Math.random() * 9,
      life: Math.random() * 0.5,
      maxLife: 2.2 + Math.random() * 1.6,
      twinkle: Math.random() * Math.PI * 2,
      color: Math.random() > 0.5 ? '#ffffff' : '#fff4b0',
    });
  }
}

function updateSparkleStorm(dt) {
  sparkleStorm = sparkleStorm.filter(s => s.life < s.maxLife);

  if (activePowerUp === 'SPARKLE_STORM' && sparkleStorm.length < 110) {
    for (let i = 0; i < 8; i++) {
      sparkleStorm.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 20,
        vy: -6 + Math.random() * 12,
        size: 5 + Math.random() * 9,
        life: 0,
        maxLife: 1.4 + Math.random() * 1.8,
        twinkle: Math.random() * Math.PI * 2,
        color: Math.random() > 0.5 ? '#ffffff' : '#fff4b0',
      });
    }
  }

  for (const s of sparkleStorm) {
    s.life += dt;
    s.twinkle += dt * (6 + Math.random() * 2);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
}

function drawSparkleStorm() {
  ctx.lineWidth = 2;
  for (const s of sparkleStorm) {
    const appear = Math.min(1, s.life / 0.35);
    const disappear = Math.min(1, Math.max(0, (s.maxLife - s.life) / 0.7));
    const alpha = Math.min(appear, disappear) * (0.5 + (Math.sin(s.twinkle) + 1) * 0.25);
    if (alpha <= 0) continue;

    // soft glow, then the star on top
    ctx.fillStyle = s.color;
    ctx.globalAlpha = alpha * 0.3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(s.x - s.size, s.y);
    ctx.lineTo(s.x + s.size, s.y);
    ctx.moveTo(s.x, s.y - s.size);
    ctx.lineTo(s.x, s.y + s.size);
    ctx.moveTo(s.x - s.size * 0.6, s.y - s.size * 0.6);
    ctx.lineTo(s.x + s.size * 0.6, s.y + s.size * 0.6);
    ctx.moveTo(s.x + s.size * 0.6, s.y - s.size * 0.6);
    ctx.lineTo(s.x - s.size * 0.6, s.y + s.size * 0.6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function initFireflies() {
  fireflies = [];

  for (let i = 0; i < 34; i++) {
    fireflies.push({
      x: Math.random() * W,
      y: H * (0.15 + Math.random() * 0.75),
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.5) * 10,
      phase: Math.random() * Math.PI * 2,
      pulse: 1.5 + Math.random() * 2,
      size: 2 + Math.random() * 3,
    });
  }
}

function updateFireflies(dt) {
  for (const f of fireflies) {
    f.phase += dt * f.pulse;
    f.x += f.vx * dt + Math.sin(f.phase * 1.7) * 10 * dt;
    f.y += f.vy * dt + Math.cos(f.phase * 1.1) * 6 * dt;

    if (f.x < -20) f.x = W + 20;
    if (f.x > W + 20) f.x = -20;
    if (f.y < H * 0.08) f.y = H * 0.08;
    if (f.y > H * 0.95) f.y = H * 0.95;
  }
}

function drawFireflies(alpha) {
  ctx.fillStyle = '#ffe96b';
  for (const f of fireflies) {
    const glow = (Math.sin(f.phase * 2.2) + 1) * 0.5;
    const r = f.size + glow * 1.4;
    const a = alpha * (0.3 + glow * 0.7);

    ctx.globalAlpha = a * 0.15;
    ctx.beginPath();
    ctx.arc(f.x, f.y, r * 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = a * 0.35;
    ctx.beginPath();
    ctx.arc(f.x, f.y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function initSpiralDash() {
  spiralDash = {
    centerX: butterfly.x,
    centerY: butterfly.y,
    resumeTargetX: butterfly.targetX,
    resumeTargetY: butterfly.targetY,
    angle: Math.atan2(butterfly.targetY - butterfly.y, butterfly.targetX - butterfly.x),
    radius: Math.min(W, H) * 0.14,
    turns: Math.PI * 5,
    duration: 1.1,
    elapsed: 0,
  };
}

function updateSpiralDash(dt) {
  if (!spiralDash) return;

  spiralDash.elapsed += dt;
  const progress = Math.min(1, spiralDash.elapsed / spiralDash.duration);
  const eased = 1 - Math.pow(1 - progress, 3);
  const radius = spiralDash.radius * (1 - eased);
  const angle = spiralDash.angle + spiralDash.turns * eased;

  butterfly.targetX = spiralDash.centerX + Math.cos(angle) * radius;
  butterfly.targetY = spiralDash.centerY + Math.sin(angle) * radius;

  if (progress >= 1) {
    butterfly.targetX = spiralDash.resumeTargetX;
    butterfly.targetY = spiralDash.resumeTargetY;
    spiralDash = null;
  }
}

function surpriseOverlayAlpha() {
  if (activePowerUp !== 'NIGHT_MODE_WITH_FIREFLIES') return 0;

  const remaining = activePowerUpEndsAt - performance.now();
  const duration = SURPRISE_DURATION_MS;
  const elapsed = Math.max(0, duration - remaining);
  const fadeIn = Math.min(1, elapsed / 700);
  const fadeOut = Math.min(1, Math.max(0, remaining / 900));
  return 0.5 * Math.min(fadeIn, fadeOut);
}

function clearSurpriseEffects() {
  flock = [];
  rainbowTrail = [];
  flowerBlooms = [];
  sparkleStorm = [];
  fireflies = [];
  spiralDash = null;
  butterfly.scale = 1;
  butterfly.trailBoost = false;
  backgroundLayer.style.filter = '';
}

// ── Ambient Sparkles ─────────────────────────────────────────
let ambientSparkles = [];

function initAmbientSparkles() {
  ambientSparkles = [];
  const count = Math.floor((W * H) / 14000);
  for (let i = 0; i < count; i++) {
    ambientSparkles.push({
      x:     Math.random() * W,
      y:     Math.random() * H,
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 1.5,
      size:  1 + Math.random() * 2,
    });
  }
}

// ── Input Handling ───────────────────────────────────────────
let pointerDown = false;
let instructionDismissed = false;

function getCanvasPos(e) {
  const rect   = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  const src    = (e.touches && e.touches.length > 0) ? e.touches[0] : e;
  return {
    x: (src.clientX - rect.left) * scaleX,
    y: (src.clientY - rect.top)  * scaleY,
  };
}

function dismissInstruction() {
  if (!instructionDismissed) {
    instructionDismissed = true;
    instructionOverlay.classList.add('hidden');
  }
}

canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (gameState === 'garden') {
    primeAudio();
    gardenTap(getCanvasPos(e));
    return;
  }
  if (gameState !== 'playing') return;
  primeAudio();
  resetIdleHintTimer();
  pointerDown = true;
  const pos = getCanvasPos(e);
  butterfly.targetX = pos.x;
  butterfly.targetY = pos.y;
  dismissInstruction();
}, { passive: false });

canvas.addEventListener('pointermove', e => {
  e.preventDefault();
  if (gameState !== 'playing' || !pointerDown) return;
  primeAudio();
  resetIdleHintTimer();
  const pos = getCanvasPos(e);
  butterfly.targetX = pos.x;
  butterfly.targetY = pos.y;
}, { passive: false });

canvas.addEventListener('pointerup',     e => { e.preventDefault(); pointerDown = false; }, { passive: false });
canvas.addEventListener('pointercancel', e => { e.preventDefault(); pointerDown = false; }, { passive: false });

// ── Toast ───────────────────────────────────────────────────
let toastTimer = null;

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('visible');
    toastTimer = null;
  }, 2000);
}

function spawnPowerUp() {
  const type = getNextPowerUpType();
  let fx = 0.5;
  let fy = 0.5;

  // Not right on top of the butterfly's start, and not hiding a letter.
  for (let attempt = 0; attempt < 30; attempt++) {
    fx = 0.2 + Math.random() * 0.6;
    fy = 0.3 + Math.random() * 0.5;

    const dx = fx - 0.5;
    const dy = fy - 0.5;
    const farFromStart = dx * dx + dy * dy > 0.035;
    const clearOfLetters = letters.every(l =>
      l.collected || Math.hypot(fx * W - letterX(l), fy * H - letterY(l)) > 90 * sizeScale
    );
    if (farFromStart && clearOfLetters) break;
  }

  powerUp = {
    type,
    fx,
    fy,
    collected: false,
    phase: Math.random() * Math.PI * 2
  };
}

// ── Win Handling ─────────────────────────────────────────────
function updateWinTitle(word) {
  winTitle.textContent = `🦋 ${word} 🦋`;
}

// A small picture of a butterfly, for the reward card.
function butterflyIconURL(palette, size = 176) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  drawButterflyOn(c.getContext('2d'), size / 2, size * 0.58, 0, 1, Math.PI / 2, size / 84, palette);
  return c.toDataURL('image/png');
}

function renderRewardCard(result) {
  const caption = document.getElementById('reward-caption');
  const icon    = document.getElementById('reward-icon');
  const name    = document.getElementById('reward-name');
  const desc    = document.getElementById('reward-desc');

  icon.textContent = '';

  if (!result.reward) {
    const msgs = CONTENT.repeatMessages;
    caption.textContent = msgs[Math.floor(Math.random() * msgs.length)];
    icon.textContent = '🦋✨🌸';
    name.textContent = '';
    desc.textContent = '';
    return;
  }

  const r = result.reward;
  caption.textContent = 'You unlocked a new garden surprise!';
  name.textContent = r.name;
  desc.textContent = r.description;

  if (r.category === 'butterfly') {
    const img = document.createElement('img');
    img.alt = r.name;
    img.src = butterflyIconURL(r.palette);
    icon.appendChild(img);
  } else if (r.image) {
    const img = document.createElement('img');
    img.alt = r.name;
    img.src = r.image;
    icon.appendChild(img);
  } else {
    icon.textContent = r.emoji;
  }
}

function triggerWin() {
  gameState = 'won';
  clearIdleHint();
  clearProgress(); // a finished word must never come back as "in progress"

  renderRewardCard(unlockNextReward());
  const nestNote = document.getElementById('nest-note');
  nestNote.textContent = growNest();
  nestNote.classList.toggle('hidden', !nestNote.textContent);
  updateWinTitle(currentWord);
  butterfly.targetX = W * 0.5;
  butterfly.targetY = H * 0.5;
  spawnPetalBurst();
  playSuccessSound();
  showWinProgress();
  setTimeout(() => {
    if (gameState !== 'won') return;
    const showWin = () => winOverlay.classList.remove('hidden');
    // the fifth word gets the hatching first, then the usual win card
    if (hatchPending()) showHatching(showWin);
    else showWin();
  }, 1000);
}

// ── Reset / start a level ────────────────────────────────────
function resetGame(keepProgress = false) {
  let saved = keepProgress ? readSavedLevel() : null;

  // In season, the game opens on a seasonal scene even if a word was left
  // over from another one. Letters she already found are kept; a word with
  // none found is simply replaced.
  const outOfSeason = saved && !hasPickedScene && inOpeningSeason()
    && !CONTENT.opening.scenes.includes(saved.sceneId);
  if (outOfSeason && !saved.collected.some(Boolean)) saved = null;
  if (!saved) clearProgress();

  if (saved) {
    currentScene = (!outOfSeason && sceneById(saved.sceneId)) || pickScene();
    hasPickedScene = true;
    currentWord = saved.word;
    hasPlayedOnce = true;
  } else {
    currentScene = pickScene();
    currentWord = pickWord(currentScene);
  }

  setSceneBackground(currentScene);
  showSceneBanner(currentScene.name);
  initLetters(currentWord, saved ? saved.collected : null);
  if (saved) saveProgress(); // remembers the scene, if it changed

  if (powerUpBag.length === 0) {
    refillPowerUpBag();
  }
  spawnPowerUp();
  particles = [];
  clearSurpriseEffects();
  if (powerUpTimer) {
    clearTimeout(powerUpTimer);
    powerUpTimer = null;
  }
  activePowerUpEndsAt = 0;
  activePowerUp = null;
  butterfly.x       = W * 0.5;
  butterfly.y       = H * 0.5;
  butterfly.targetX = butterfly.x;
  butterfly.targetY = butterfly.y;
  butterfly.vx = 0;
  butterfly.vy = 0;
  butterfly.rotation = 0;
  winOverlay.classList.add('hidden');
  toast.classList.remove('visible');
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }

  gameState = 'playing';
  scheduleIdleHint();
  instructionDismissed = false;
  instructionOverlay.classList.remove('hidden');
}

// ── Home ─────────────────────────────────────────────────────
// Back to the start screen. The word in progress is saved, so
// Start Playing picks it up again.
function goHome() {
  if (gameState !== 'playing') return;
  saveProgress();
  gameState = 'welcome';
  pointerDown = false;
  clearIdleHint();
  clearSurpriseEffects();
  clearTimeout(powerUpTimer);
  powerUpTimer = null;
  activePowerUp = null;
  particles = [];
  toast.classList.remove('visible');
  sceneBanner.classList.remove('visible');
  instructionOverlay.classList.add('hidden');
  bgMusic?.pause();
  refreshRibbon();
  refreshSplash();
  welcomeOverlay.classList.remove('hidden');
}

document.getElementById('home-btn').addEventListener('click', goHome);

// ── Start / Continue / Restart ───────────────────────────────
startBtn.addEventListener('click', () => {
  primeAudio();
  markAnnouncementSeen();
  welcomeOverlay.classList.add('hidden');
  resetGame(true); // pick up a word left unfinished last time
  maybeExplainNest();
  if (hatchPending()) showHatching(); // closed before she saw it
});

continueBtn.addEventListener('click', () => {
  primeAudio();
  resetGame(false); // a fresh word
});

// Starting over throws away the current word, so it takes a deliberate
// press and hold. A quick tap just explains how.
const RESTART_HOLD_MS = 700;
let restartHoldTimer = null;

restartBtn.addEventListener('pointerdown', () => {
  if (gameState !== 'playing' && gameState !== 'won') return;
  restartBtn.classList.add('holding');
  restartHoldTimer = setTimeout(() => {
    restartHoldTimer = null;
    restartBtn.classList.remove('holding');
    primeAudio();
    resetGame(false);
  }, RESTART_HOLD_MS);
});

function endRestartHold() {
  if (restartHoldTimer) {
    clearTimeout(restartHoldTimer);
    restartHoldTimer = null;
    showToast('Hold the button to start a new word 🦋');
  }
  restartBtn.classList.remove('holding');
}

['pointerup', 'pointerleave', 'pointercancel'].forEach(type =>
  restartBtn.addEventListener(type, endRestartHold)
);
restartBtn.addEventListener('contextmenu', e => e.preventDefault());

muteBtn.addEventListener('click', () => {
  muted = !muted;
  syncMuteButton();
  saveMuteState();

  ensureMediaAudio();
  syncAudioMute();

  if (muted) {
    bgMusic?.pause();
  } else {
    primeAudio();
  }
});

function checkPowerUpCollect() {
  if (!powerUp || powerUp.collected) return;

  const x = powerUp.fx * W;
  const y = powerUp.fy * H;

  const dx = butterfly.x - x;
  const dy = butterfly.y - y;
  const reach = 60 * sizeScale;

  if (dx * dx + dy * dy < reach * reach) {
    powerUp.collected = true;

    activatePowerUp(powerUp.type);

    spawnBurst(x, y, 60);
    playSurpriseSound();
    showToast('✨ Surprise! ✨');
  }
}

function deactivatePowerUp() {
  clearSurpriseEffects();
  activePowerUp = null;
  powerUpTimer = null;
  activePowerUpEndsAt = 0;
}

function activatePowerUp(type) {
  activePowerUp = type;

  if (powerUpTimer) clearTimeout(powerUpTimer);
  clearSurpriseEffects();

  switch (type) {
    case 'GIANT':
      butterfly.scale = 3.5;
      break;

    case 'FLOCK':
      spawnFlock();
      break;

    case 'TRAIL':
      butterfly.trailBoost = true;
      break;

    case 'RAINBOW_TRAIL':
      rainbowAcc = 0;
      break;

    case 'FLOWER_BLOOM':
      initFlowerBloom();
      break;

    case 'SPIRAL_DASH':
      initSpiralDash();
      break;

    case 'SPARKLE_STORM':
      initSparkleStorm();
      break;

    case 'NIGHT_MODE_WITH_FIREFLIES':
      initFireflies();
      break;
  }

  powerUpTimer = setTimeout(() => {
    deactivatePowerUp();
  }, SURPRISE_DURATION_MS);
  activePowerUpEndsAt = performance.now() + SURPRISE_DURATION_MS;
}

// ── Collection ───────────────────────────────────────────────
const COLLECTION_MESSAGES = [
  c => `You found ${c}! ✨`,
  c => `${c}! 🌸`,
  c => `Woohoo! ${c}! 🦋`,
  c => `${c}! Keep going! 🌟`,
];

function tryCollect() {
  let anyNew = false;
  const reach = COLLECT_RADIUS * sizeScale;
  for (const l of letters) {
    if (l.collected) continue;
    const lx = letterX(l);
    const ly = letterY(l);
    const dx = butterfly.x - lx;
    const dy = butterfly.y - ly;
    if (dx * dx + dy * dy < reach * reach) {
      l.collected = true;
      anyNew = true;
      playLetterPopSound();
      trackerLetters[l.index].classList.add('collected');
      if (hintedLetterIndex === l.index) {
        clearIdleHint();
        scheduleIdleHint();
      }
      spawnBurst(lx, ly, 45);
      spawnBurst(butterfly.x, butterfly.y, 18);
      showToast(COLLECTION_MESSAGES[Math.floor(Math.random() * COLLECTION_MESSAGES.length)](l.char));
    }
  }
  if (anyNew) {
    saveProgress();
    if (letters.every(l => l.collected)) triggerWin();
  }
  checkPowerUpCollect();
}

// ── Drawing: Butterfly ───────────────────────────────────────
const DEFAULT_PALETTE = {
  top:        'rgba(220, 100, 240, 0.85)',
  topLine:    'rgba(150, 50, 200, 0.6)',
  bottom:     'rgba(180, 70, 230, 0.75)',
  bottomLine: 'rgba(130, 40, 180, 0.5)',
  spot:       'rgba(255, 200, 240, 0.6)',
  body:       '#6a0dad',
  head:       '#4a0080',
  antenna:    '#4a0080',
  tip:        '#9b30ff',
};

const paletteCache = new WeakMap();

function resolvePalette(palette) {
  if (!palette) return DEFAULT_PALETTE;
  let full = paletteCache.get(palette);
  if (!full) {
    full = { ...DEFAULT_PALETTE, ...palette };
    paletteCache.set(palette, full);
  }
  return full;
}

// One right-hand wing. 'round' is the original butterfly.
function wingPath(g, shape, part) {
  const top = part === 'top';
  g.beginPath();
  if (shape === 'pointy') {
    if (top) {
      g.moveTo(1, -6);
      g.bezierCurveTo(8, -22, 26, -30, 42, -28);
      g.bezierCurveTo(40, -12, 26, -1, 1, -2);
    } else {
      g.moveTo(1, 1);
      g.bezierCurveTo(16, -1, 30, 6, 28, 24);
      g.bezierCurveTo(16, 22, 5, 14, 1, 6);
    }
    g.closePath();
  } else if (shape === 'heart') {
    if (top) {
      g.moveTo(1, -4);
      g.bezierCurveTo(6, -26, 23, -30, 27, -19);
      g.bezierCurveTo(38, -25, 46, -8, 30, 0);
      g.bezierCurveTo(22, 4, 9, 2, 1, -1);
    } else {
      g.moveTo(1, 2);
      g.bezierCurveTo(14, -2, 32, 2, 26, 14);
      g.bezierCurveTo(27, 24, 12, 26, 1, 7);
    }
    g.closePath();
  } else if (top) {
    g.ellipse(18, -10, 20, 14, 0.3, 0, Math.PI * 2);
  } else {
    g.ellipse(15, 8, 14, 10, 0.5, 0, Math.PI * 2);
  }
}

function drawWingPattern(g, P) {
  const spots = [[17, -11, 4.6], [30, -12, 2.8], [14, 9, 3.2]];
  g.fillStyle = P.spot;
  g.strokeStyle = P.spot;

  // The plain butterfly has just one spot on each upper wing.
  if (!P.pattern) {
    g.beginPath();
    g.arc(14, -10, 4, 0, Math.PI * 2);
    g.fill();
    return;
  }

  if (P.pattern === 'stripes') {
    g.lineWidth = 2.6;
    g.lineCap = 'round';
    for (const [x1, y1, x2, y2] of [[11, -5, 19, -17], [20, -4, 28, -16], [10, 12, 18, 5]]) {
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    }
    return;
  }

  for (const [x, y, r] of spots) {
    g.beginPath();
    if (P.pattern === 'hearts') {
      const s = r * 1.35;
      g.moveTo(x, y + s);
      g.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.5, y - s * 1.3, x, y - s * 0.3);
      g.bezierCurveTo(x + s * 0.5, y - s * 1.3, x + s * 1.7, y - s * 0.2, x, y + s);
    } else if (P.pattern === 'stars') {
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        const d = i % 2 ? r * 0.65 : r * 1.55;
        g.lineTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d);
      }
    } else {
      g.arc(x, y, r, 0, Math.PI * 2);
    }
    g.fill();
  }
}

// Draws onto any 2D context so the same butterfly can be used on the
// game canvas, on reward cards and in Harper's Garden.
function drawButterflyOn(g, x, y, rotation, wingScale, wingPhase, renderScale = 1, palette = null) {
  const P = resolvePalette(palette);

  g.save();
  g.translate(x, y);
  g.scale(renderScale, renderScale);

  g.rotate(rotation);

  const ws = 0.7 + Math.sin(wingPhase) * 0.3; // wing open/close

  let topFill = P.top;
  let bottomFill = P.bottom;
  if (P.rainbow || P.top === 'rainbow' || P.bottom === 'rainbow') {
    // Spans one wing: the other is its mirror image.
    const rb = g.createLinearGradient(6, -24, 30, 16);
    ['#ff5d7a', '#ffa23a', '#ffe45e', '#5ddc7a', '#4aaeff', '#a67bff'].forEach((c, i) => rb.addColorStop(i / 5, c));
    if (P.rainbow || P.top === 'rainbow') topFill = rb;
    if (P.rainbow || P.bottom === 'rainbow') bottomFill = rb;
  }

  if (P.glow) {
    const halo = g.createRadialGradient(0, 0, 4, 0, 0, 48);
    halo.addColorStop(0, P.glow);
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, 48, 0, Math.PI * 2);
    g.fill();
  }

  // Wings are drawn as a mirrored pair, so each shape is written once.
  g.save();
  g.scale(ws * wingScale, 1);
  for (const side of [1, -1]) {
    g.save();
    g.scale(side, 1);

    wingPath(g, P.shape, 'top');
    g.fillStyle = topFill;
    g.fill();
    g.strokeStyle = P.topLine;
    g.lineWidth = 1.5;
    g.stroke();

    wingPath(g, P.shape, 'bottom');
    g.fillStyle = bottomFill;
    g.fill();
    g.strokeStyle = P.bottomLine;
    g.lineWidth = 1;
    g.stroke();

    drawWingPattern(g, P);
    g.restore();
  }
  g.restore();

  // Body
  g.beginPath();
  g.ellipse(0, 0, 3, 11, 0, 0, Math.PI * 2);
  g.fillStyle = P.body;
  g.fill();

  // Head
  g.beginPath();
  g.arc(0, -15, 4, 0, Math.PI * 2);
  g.fillStyle = P.head;
  g.fill();

  // Antennae
  g.strokeStyle = P.antenna;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, -15);
  g.quadraticCurveTo(-6, -25, -4, -31);
  g.stroke();
  g.beginPath();
  g.moveTo(0, -15);
  g.quadraticCurveTo( 6, -25,  4, -31);
  g.stroke();
  g.fillStyle = P.tip;
  g.beginPath(); g.arc(-4, -31, 2, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc( 4, -31, 2, 0, Math.PI * 2); g.fill();

  g.restore();
}

function drawButterfly(x, y, rotation, wingScale, wingPhase, renderScale = 1, palette = null) {
  drawButterflyOn(ctx, x, y, rotation, wingScale, wingPhase, renderScale, palette);
}

// ── Drawing: Letters ─────────────────────────────────────────
// Each letter sits in a solid cream bubble with a purple outline, so it
// stays easy to read on bright sky, green meadow or in night mode.
function drawLetters(dt) {
  const r = LETTER_RADIUS * sizeScale;

  for (const l of letters) {
    if (l.collected) continue;
    l.glowPhase += 2.4 * dt;
    const x    = letterX(l);
    const y    = letterY(l) + Math.sin(l.glowPhase) * 5;
    const glow = r + 14 + Math.sin(l.glowPhase * 1.3) * 5;

    // soft golden halo
    const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, glow + 16);
    halo.addColorStop(0,   'rgba(255, 225, 110, 0.75)');
    halo.addColorStop(0.6, 'rgba(255, 190, 70, 0.28)');
    halo.addColorStop(1,   'rgba(255, 190, 70, 0)');
    ctx.beginPath();
    ctx.arc(x, y, glow + 16, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();

    // hint: rings ripple outward from the letter Harper is missing
    if (hintedLetterIndex === l.index) {
      for (let k = 0; k < 2; k++) {
        const t = ((l.glowPhase * 0.35) + k * 0.5) % 1;
        ctx.beginPath();
        ctx.arc(x, y, r + t * 46 * sizeScale, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 210, 60, ${(1 - t) * 0.9})`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    // bubble
    const bubble = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    bubble.addColorStop(0, '#ffffff');
    bubble.addColorStop(1, '#ffe9a8');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = bubble;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#8a3fd1';
    ctx.stroke();

    // letter
    ctx.font = `900 ${Math.round(r * 1.15)}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4a1a7a';
    ctx.fillText(l.char, x, y + r * 0.05);
  }
}

// ── Drawing: Particles ───────────────────────────────────────
function drawParticles() {
  for (const p of particles) {
    const alpha = Math.max(0, p.life);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (p.petal) {
      ctx.ellipse(p.x, p.y, p.size * 0.5, p.size, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ── Drawing: Ambient Sparkles ────────────────────────────────
function drawAmbientSparkles(dt) {
  for (const s of ambientSparkles) {
    s.phase += s.speed * dt;
    const alpha = (Math.sin(s.phase) + 1) * 0.5 * 0.7;

    ctx.globalAlpha = alpha * 0.3;
    ctx.fillStyle = '#e0d0ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPowerUp(dt) {
  if (!powerUp || powerUp.collected) return;

  powerUp.phase += 3 * dt;

  const x = powerUp.fx * W;
  const y = powerUp.fy * H + Math.sin(powerUp.phase) * 6;

  const glow = (36 + Math.sin(powerUp.phase * 1.8) * 10) * sizeScale;

  const grad = ctx.createRadialGradient(x, y, 0, x, y, glow);
  grad.addColorStop(0, 'rgba(180,255,255,0.85)');
  grad.addColorStop(0.4, 'rgba(120,255,255,0.5)');
  grad.addColorStop(1, 'rgba(120,255,255,0)');

  ctx.beginPath();
  ctx.arc(x, y, glow, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // A white ring makes the orb easy to spot even against pale sky.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 24 * sizeScale, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 3; i++) {
    const angle = powerUp.phase + i * (Math.PI * 2 / 3);
    const radius = 18 * sizeScale;

    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // icon (simple orb)
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 190, 60, 0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

let flock = [];

function spawnFlock() {
  flock = [];

  for (let i = 0; i < 10; i++) {
    flock.push({
      x: -50 - i * 40,
      y: H * (0.3 + Math.random() * 0.4),
      vx: 120 + Math.random() * 80,
      phase: Math.random() * Math.PI * 2
    });
  }
}

function updateFlock(dt) {
  flock.forEach(b => {
    b.x += b.vx * dt;
    b.y += Math.sin(b.phase) * 10 * dt;
    b.phase += dt * 6;
  });

  flock = flock.filter(b => b.x < W + 50);

  if (activePowerUp === 'FLOCK' && flock.length < 6) {
    flock.push({
      x: -70,
      y: H * (0.28 + Math.random() * 0.44),
      vx: 140 + Math.random() * 70,
      phase: Math.random() * Math.PI * 2
    });
  }
}

function drawFlock() {
  flock.forEach(b => {
    drawButterfly(b.x, b.y, Math.PI / 2, 0.6, b.phase, sizeScale, myPalette());
  });
}

// ── Harper's Garden ──────────────────────────────────────────
// A calm screen showing everything Harper has unlocked. Tap a friend
// or flower to make it wiggle and to see its name.
const gardenUI      = document.getElementById('garden-ui');
const gardenLegend  = document.getElementById('garden-legend');
const gardenCount   = document.getElementById('garden-count');
const gardenEmpty   = document.getElementById('garden-empty');

const GARDEN_BANDS = {
  butterfly: [0.00, 0.42],  // drifting high
  animal:    [0.42, 0.80],
  treasure:  [0.38, 0.76],
  flower:    [0.62, 0.96],
};

const GARDEN_LEGEND = [
  ['flower',    '🌸', 'Flowers'],
  ['butterfly', '🦋', 'Butterflies'],
  ['animal',    '🐰', 'Friends'],
  ['treasure',  '✨', 'Treasures'],
];

let gardenItems = [];
let gardenTime = 0;
let gardenReturn = 'welcome';

// A tiny seeded random generator, so every item keeps its own spot
// each time the garden opens.
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function gardenItemSize() {
  return Math.round(clamp(Math.min(W, H) * 0.075, 40, 68));
}

// Every reward has a fixed home, worked out for all of them up front, so
// unlocking something new never shuffles what is already in the garden.
function layoutGarden() {
  const rand = mulberry32(20240607);
  const size = gardenItemSize();
  const legendBottom = gardenLegend.getBoundingClientRect().bottom;
  const top = Math.max(legendBottom + size * 0.9, H * 0.2);

  // keep rewards from landing on the nest
  const placed = nestActive() ? [nestSpot()] : [];
  gardenItems = CONTENT.rewards.map((reward, i) => {
    const [b0, b1] = GARDEN_BANDS[reward.category];
    const box = {
      minX: size,
      maxX: W - size,
      minY: Math.max(top, b0 * H),
      maxY: Math.max(top + 30, Math.min(H - size * 0.8, b1 * H)),
    };

    // choose the best of several random spots, keeping clear of what's placed
    let best = null;
    let bestScore = -1;
    for (let k = 0; k < 30; k++) {
      const p = {
        x: box.minX + rand() * (box.maxX - box.minX),
        y: box.minY + rand() * (box.maxY - box.minY),
      };
      let nearest = Infinity;
      for (const q of placed) nearest = Math.min(nearest, Math.hypot(p.x - q.x, p.y - q.y));
      const score = Math.min(nearest, size * 1.3);
      if (score > bestScore) { bestScore = score; best = p; }
    }
    placed.push(best);

    return {
      reward,
      x: best.x,
      y: best.y,
      cx: best.x,      // where it is drawn right now (butterflies wander)
      cy: best.y,
      size,
      phase: rand() * Math.PI * 2,
      flip: rand() > 0.5 ? 1 : -1,
      pop: 0,
    };
  });
}

function refreshGardenUI() {
  const total = CONTENT.rewards.length;
  const unlocked = new Set(rewardState.unlockedRewardIds);

  gardenCount.textContent = `${unlocked.size} of ${total}`;
  gardenEmpty.classList.toggle('hidden', unlocked.size > 0 || nestActive());

  gardenLegend.innerHTML = GARDEN_LEGEND.map(([category, emoji, label]) => {
    const all = CONTENT.rewards.filter(r => r.category === category);
    const have = all.filter(r => unlocked.has(r.id)).length;
    return `<span class="legend-chip">${emoji} ${label} ${have}/${all.length}</span>`;
  }).join('');
}

function openGarden() {
  if (gameState === 'garden') return;
  gardenReturn = gameState;
  gameState = 'garden';

  clearIdleHint();
  pointerDown = false;
  particles = [];
  toast.classList.remove('visible');

  shell.classList.add('garden-mode');
  welcomeOverlay.classList.add('hidden');
  winOverlay.classList.add('hidden');
  gardenUI.classList.remove('hidden');

  setSceneBackground(SCENES[0]);
  refreshGardenUI();
  layoutGarden();
}

function closeGarden() {
  if (gameState !== 'garden') return;
  gameState = gardenReturn;
  justUnlockedId = null;
  particles = [];
  toast.classList.remove('visible');

  shell.classList.remove('garden-mode');
  gardenUI.classList.add('hidden');

  if (gardenReturn === 'welcome') {
    welcomeOverlay.classList.remove('hidden');
    bgMusic?.pause();
  } else {
    setSceneBackground(currentScene);
    if (gardenReturn === 'won') winOverlay.classList.remove('hidden');
    if (gardenReturn === 'playing') scheduleIdleHint();
  }
}

function gardenTap(pos) {
  if (tapNest(pos)) return;

  const unlocked = new Set(rewardState.unlockedRewardIds);
  const visible = gardenItems
    .filter(it => unlocked.has(it.reward.id))
    .sort((a, b) => b.cy - a.cy); // front-most first

  for (const it of visible) {
    const reach = it.size * (it.reward.category === 'butterfly' ? 0.95 : 0.8);
    if (Math.hypot(pos.x - it.cx, pos.y - it.cy) < reach) {
      it.pop = 1;
      if (justUnlockedId === it.reward.id) justUnlockedId = null;
      spawnBurst(it.cx, it.cy, 22);
      playLetterPopSound();
      showToast(it.reward.image ? it.reward.name : `${it.reward.emoji} ${it.reward.name}`);
      return;
    }
  }
}

// Loaded up front so the garden can draw them straight away.
const rewardPictures = new Map(CONTENT.rewards.filter(r => r.image).map(r => {
  const img = new Image();
  img.src = r.image;
  return [r.id, img];
}));

function drawGardenItem(it, dt) {
  const r = it.reward;
  const t = gardenTime;
  const s = it.size;

  it.pop = Math.max(0, it.pop - dt * 2);
  const hop = Math.sin(it.pop * Math.PI); // 0 → 1 → 0 after a tap

  if (r.category === 'butterfly') {
    const ax = t * 0.7 + it.phase;
    const ay = t * 0.9 + it.phase * 1.3;
    it.cx = it.x + Math.sin(ax) * 34 * sizeScale;
    it.cy = it.y + Math.cos(ay) * 20 * sizeScale - hop * 20;
    const sway = Math.cos(ax) * 0.25;

    if (justUnlockedId === r.id) drawNewGlow(it.cx, it.cy, s, t);
    drawButterfly(it.cx, it.cy, sway, 1, t * (7 + hop * 8) + it.phase, (s / 46) * (1 + hop * 0.3), r.palette);
    return;
  }

  it.cx = it.x;
  it.cy = it.y - (r.category === 'animal' ? Math.abs(Math.sin(t * 1.6 + it.phase)) * 3 : 0) - hop * 18;

  if (justUnlockedId === r.id) drawNewGlow(it.cx, it.cy, s, t);

  // soft shadow on the grass
  ctx.fillStyle = 'rgba(40, 70, 20, 0.16)';
  ctx.beginPath();
  ctx.ellipse(it.x, it.y + s * 0.45, s * 0.5, s * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  // Color emoji take on the fill color's transparency, so go back to opaque.
  ctx.fillStyle = '#000';
  ctx.translate(it.cx, it.cy);
  const grow = 1 + hop * 0.25;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (r.category === 'flower') {
    // a little patch: three blooms swaying together
    const sway = Math.sin(t * 1.3 + it.phase) * 0.07;
    ctx.rotate(sway);
    ctx.scale(grow, grow);
    const clump = [[-0.46, 0.12, 0.8], [0.46, 0.1, 0.85], [0, -0.14, 1.05]];
    for (const [ox, oy, k] of clump) {
      ctx.font = `${Math.round(s * 0.82 * k)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.fillText(r.emoji, ox * s, oy * s);
    }
  } else {
    ctx.scale(it.flip * grow, grow);
    const px = Math.round(s * (r.category === 'treasure' ? 1.15 : 1));
    const picture = rewardPictures.get(r.id);
    if (picture) {
      ctx.drawImage(picture, -px / 2, -px / 2, px, px);
    } else {
      ctx.font = `${px}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.fillText(r.emoji, 0, 0);
    }
  }

  ctx.restore();
}

// A golden pulse that marks the garden surprise Harper just unlocked.
function drawNewGlow(x, y, s, t) {
  const pulse = (Math.sin(t * 4) + 1) / 2;
  const halo = ctx.createRadialGradient(x, y, s * 0.2, x, y, s * (1 + pulse * 0.3));
  halo.addColorStop(0, 'rgba(255, 230, 120, 0.7)');
  halo.addColorStop(1, 'rgba(255, 230, 120, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, s * (1 + pulse * 0.3), 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(255, 210, 60, ${0.5 + pulse * 0.4})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, s * (0.7 + pulse * 0.15), 0, Math.PI * 2);
  ctx.stroke();
}

function drawGarden(dt) {
  gardenTime += dt;
  const unlocked = new Set(rewardState.unlockedRewardIds);

  gardenItems
    .filter(it => unlocked.has(it.reward.id))
    .sort((a, b) => a.y - b.y) // things further back are drawn first
    .forEach(it => drawGardenItem(it, dt));

  drawNest(gardenTime, dt);
}

gardenBtn.addEventListener('click', () => {
  if (gameState === 'playing' || gameState === 'won') openGarden();
});

newRibbon.addEventListener('click', () => {
  const opens = currentAnnouncement()?.opens;
  primeAudio();
  markAnnouncementSeen();
  if (opens !== 'garden') return openStudio();
  openGarden();
  maybeExplainNest();
});

gardenOpenBtn.addEventListener('click', () => {
  primeAudio();
  markAnnouncementSeen();
  openGarden();
  maybeExplainNest();
});

winGardenBtn.addEventListener('click', openGarden);
gardenBackBtn.addEventListener('click', closeGarden);

// ── Game Loop ────────────────────────────────────────────────
let lastTime = null;

function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);

  const dt = lastTime ? Math.min((timestamp - lastTime) / 1000, 0.05) : 0.016;
  lastTime = timestamp;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawAmbientSparkles(dt);
  backgroundLayer.style.filter = '';

  // ── Welcome screen — butterfly drifts in the background ──
  if (gameState === 'welcome') {
    demo.phase    += dt * 0.6;
    demo.wingPhase += dt * 7;
    const demoX = W * 0.5 + Math.sin(demo.phase * 0.9) * W * 0.22;
    const demoY = H * 0.5 + Math.sin(demo.phase * 0.7) * H * 0.18
                + Math.sin(demo.phase * 1.6) * H * 0.05;
    const demoRot = Math.sin(demo.phase * 0.9) * 0.25;

    demo.trailTimer += dt;
    if (demo.trailTimer > 0.04) {
      spawnTrail(demoX, demoY);
      demo.trailTimer = 0;
    }
    updateParticles(dt);
    drawParticles();
    drawButterfly(demoX, demoY, demoRot, 0.85, demo.wingPhase, sizeScale, myPalette());
    drawBabyFollowers(demoX, demoY, demoRot, demo.wingPhase, dt);
    return;
  }

  // ── Harper's Garden ──────────────────────────────────────
  if (gameState === 'garden') {
    updateParticles(dt);
    drawGarden(dt);
    drawParticles();
    return;
  }

  // ── Frame-rate-independent spring physics ────────────────
  butterfly.bobPhase  += 2.5 * dt;
  butterfly.wingPhase += 8   * dt;
  updateSpiralDash(dt);

  const ax = (butterfly.targetX - butterfly.x) * SPRING_K;
  const ay = (butterfly.targetY - butterfly.y) * SPRING_K;
  butterfly.vx += ax * dt;
  butterfly.vy += ay * dt;

  const dampFactor = Math.pow(DAMP_PER_S, dt);
  butterfly.vx *= dampFactor;
  butterfly.vy *= dampFactor;

  butterfly.x += butterfly.vx * dt;
  butterfly.y += butterfly.vy * dt + Math.sin(butterfly.bobPhase) * 36 * dt;

  const speed = Math.sqrt(butterfly.vx * butterfly.vx + butterfly.vy * butterfly.vy);
  if (speed > 10) {
    const targetRot = Math.atan2(butterfly.vy, butterfly.vx) + Math.PI / 2;
    // Shortest-path rotation lerp
    let diff = targetRot - butterfly.rotation;
    while (diff >  Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    butterfly.rotation += diff * Math.min(1, 8 * dt);
  } else {
    butterfly.rotation *= Math.pow(0.001, dt);
  }

  if (speed > 20 || butterfly.trailBoost) {
    spawnTrail(butterfly.x, butterfly.y, dt);
  }

  if (activePowerUp === 'RAINBOW_TRAIL') {
    rainbowAcc += dt * RAINBOW_PER_SECOND;
    while (rainbowAcc >= 1) {
      spawnRainbowParticle(butterfly.x, butterfly.y);
      rainbowAcc -= 1;
    }
  }

  updateParticles(dt);
  updateRainbowTrail(dt);
  updateFlowerBloom(dt);
  updateSparkleStorm(dt);
  updateFireflies(dt);

  const nightAlpha = surpriseOverlayAlpha();
  if (nightAlpha > 0) {
    backgroundLayer.style.filter = `brightness(${1 - nightAlpha * 0.9}) saturate(${1 - nightAlpha * 0.35})`;
  }

  drawWeather(currentScene, dt); // behind the letters, so they stay clear
  drawFlowerBloom();
  drawLetters(dt);
  drawParticles();
  drawRainbowTrail();
  drawSparkleStorm();

  if (nightAlpha > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(13, 16, 46, ${nightAlpha})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    drawFireflies(0.55 + nightAlpha);
  }

  drawButterfly(
    butterfly.x,
    butterfly.y,
    butterfly.rotation,
    1,
    butterfly.wingPhase,
    (butterfly.scale || 1) * sizeScale,
    myPalette()
  );
  drawBabyFollowers(butterfly.x, butterfly.y, butterfly.rotation, butterfly.wingPhase, dt);
  drawPowerUp(dt);
  drawNestBadge(timestamp / 1000);

  updateFlock(dt);
  drawFlock();

  if (gameState === 'playing') tryCollect();
}

// ── Resize ───────────────────────────────────────────────────
// The canvas is drawn at true device resolution, and everything keeps
// its place as a fraction of the screen when the size changes.
let wasPortrait = null;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const w = Math.round(rect.width)  || window.innerWidth;
  const h = Math.round(rect.height) || window.innerHeight;
  const oldW = W;
  const oldH = H;

  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width  = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  W = w;
  H = h;
  sizeScale = clamp(Math.min(W, H) / 640, 1, 1.5);

  if (oldW > 0 && oldH > 0) {
    const kx = W / oldW;
    const ky = H / oldH;
    butterfly.x       *= kx;
    butterfly.y       *= ky;
    butterfly.targetX *= kx;
    butterfly.targetY *= ky;
  }

  initAmbientSparkles();
  fitTracker(currentWord.length);

  // Turning a tablet sideways re-spreads the letters for the new shape.
  const portrait = H > W;
  if (wasPortrait !== null && portrait !== wasPortrait && gameState === 'playing') {
    placeLetters();
  }
  wasPortrait = portrait;

  if (gameState === 'garden') layoutGarden();
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', resizeCanvas);
resizeCanvas();

// ── Boot ─────────────────────────────────────────────────────
resetOnceIfNew(); // before anything saved is read
loadMuteState();
syncMuteButton();
loadRewards();
loadDesign();
loadNest();
refreshSplash();
refreshRibbon();
// Ask the browser not to clear her saved garden when space runs low.
navigator.storage?.persist?.().catch(() => {});
try { localStorage.removeItem(OLD_SAVE_KEY); } catch (_) {}

setSceneBackground(currentScene);
initLetters(currentWord);
butterfly.x = butterfly.targetX = W * 0.5;
butterfly.y = butterfly.targetY = H * 0.5;

requestAnimationFrame(gameLoop);
