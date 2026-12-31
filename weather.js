/* ============================================================
   Harper's Butterfly Garden — Weather
   Falling snow or blowing leaves for scenes that ask for it with
   `weather` in content.js. Loaded before game.js, and only uses it
   once the game is running.
   ============================================================ */

'use strict';

const LEAF_COLORS = ['#e8590c', '#d9480f', '#c92a2a', '#f08c00', '#a0522d'];

let weather = [];
let weatherKey = '';
let weatherTime = 0;

function newFlake() {
  const depth = Math.random(); // near flakes are bigger and faster
  return {
    x: Math.random() * W,
    y: Math.random() * H,
    size: 2 + depth * 4,
    fall: 25 + depth * 45,
    phase: Math.random() * Math.PI * 2,
  };
}

function newLeaf() {
  return {
    x: Math.random() * W,
    y: Math.random() * H,
    size: (9 + Math.random() * 8) * sizeScale,
    drift: 50 + Math.random() * 70,
    fall: 20 + Math.random() * 35,
    spin: (Math.random() - 0.5) * 3,
    angle: Math.random() * Math.PI * 2,
    phase: Math.random() * Math.PI * 2,
    color: LEAF_COLORS[Math.floor(Math.random() * LEAF_COLORS.length)],
  };
}

function drawFlake(f, dt) {
  f.y += f.fall * dt;
  f.x += Math.sin(weatherTime * 1.2 + f.phase) * 18 * dt;
  if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; }

  ctx.beginPath();
  ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.fill();
  // a blue edge, so white flakes still show against snow and cloud
  ctx.strokeStyle = 'rgba(90, 140, 215, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawLeaf(l, dt) {
  // the wind comes in gusts
  const gust = 1 + Math.max(0, Math.sin(weatherTime * 0.6)) * 1.6;
  l.x += l.drift * gust * dt;
  l.y += (l.fall + Math.sin(weatherTime * 2 + l.phase) * 30) * dt;
  l.angle += l.spin * gust * dt;
  if (l.x > W + 30 || l.y > H + 30) {
    // come back in from the left or the top
    if (Math.random() < 0.5) { l.x = -30; l.y = Math.random() * H * 0.8; }
    else { l.x = Math.random() * W * 0.7; l.y = -30; }
  }

  const s = l.size;
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate(l.angle);
  ctx.scale(1, 0.35 + Math.abs(Math.cos(weatherTime * 2.2 + l.phase)) * 0.65); // tumbling
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(0, -s * 0.85, s, 0);
  ctx.quadraticCurveTo(0, s * 0.85, -s, 0);
  ctx.fillStyle = l.color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 35, 5, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-s * 1.35, 0);
  ctx.lineTo(s * 0.7, 0);
  ctx.stroke();
  ctx.restore();
}

function drawWeather(scene, dt) {
  const kind = scene.weather;
  if (!kind) return;

  // start over when the scene or the screen size changes
  const key = `${scene.id}:${W}x${H}`;
  if (key !== weatherKey) {
    weatherKey = key;
    const snow = kind === 'snow';
    const count = Math.round(clamp(W * H / (snow ? 7000 : 30000), 14, snow ? 140 : 34));
    weather = Array.from({ length: count }, snow ? newFlake : newLeaf);
  }

  weatherTime += dt;
  const draw = kind === 'snow' ? drawFlake : drawLeaf;
  for (const item of weather) draw(item, dt);
}
