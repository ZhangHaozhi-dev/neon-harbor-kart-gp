// Boot, input, the fixed-step loop and the staged screenshot scenes (?shot=...).
// Live play and screenshots run the exact same simulation and painter; a shot
// scene only fast-forwards the race to a photogenic moment before first paint.
import { ITEMS, makeRace, stepRace } from './karts.js';
import { VIEW_H, VIEW_W, drawRace } from './render.js';
import { LAP_SAMPLES, pointAt } from './track.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let race = makeRace(seed);
const input = { up: false, down: false, left: false, right: false, item: false };
let itemQueued = false;

function resize() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * devicePixelRatio);
  canvas.height = Math.round(VIEW_H * scale * devicePixelRatio);
}
addEventListener('resize', resize);
resize();

const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
addEventListener('keydown', (e) => {
  if (KEYS[e.code]) { input[KEYS[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Space' || e.code === 'ShiftLeft') { itemQueued = true; e.preventDefault(); }
  if (e.code === 'KeyP') race.paused = !race.paused;
  if (e.code === 'KeyR') restart();
});
addEventListener('keyup', (e) => { if (KEYS[e.code]) input[KEYS[e.code]] = false; });
// Mouse: hold to accelerate toward the pointer side, click uses the item.
let mouseDown = false, mouseX = VIEW_W / 2;
canvas.addEventListener('pointerdown', (e) => {
  if (race.phase === 'done') { restart(); return; }
  mouseDown = true; mouseX = e.clientX;
});
addEventListener('pointermove', (e) => { mouseX = e.clientX; });
addEventListener('pointerup', () => {
  if (mouseDown && race.karts[0].item) itemQueued = true;
  mouseDown = false;
});

function restart() {
  race = makeRace(seed + Math.floor(Math.random() * 9999));
  status.textContent = 'Neon Harbor Kart GP: on the grid, three laps, eight karts.';
}

function camera() {
  if (race.phase === 'grid') { const c = pointAt(-16, 0); return { x: c.x, y: c.y, zoom: 0.62 }; }
  const p = race.karts[0];
  const lookX = p.x + Math.cos(p.angle) * Math.min(150, p.speed * 0.32);
  const lookY = p.y + Math.sin(p.angle) * Math.min(110, p.speed * 0.24);
  return { x: lookX, y: lookY, zoom: race.phase === 'grid' ? 0.6 : 0.92 };
}

function frame(now) {
  frame.last ??= now;
  let dt = Math.min(0.05, (now - frame.last) / 1000);
  frame.last = now;
  if (!race.paused) {
    const step = 1 / 60;
    while (dt > 0) {
      const h = Math.min(step, dt);
      const live = { ...input, item: itemQueued };
      if (mouseDown) {
        live.up = true;
        live.left = mouseX < innerWidth * 0.42;
        live.right = mouseX > innerWidth * 0.58;
      }
      stepRace(race, live, h);
      itemQueued = false;
      dt -= h;
    }
  }
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  drawRace(ctx, race, camera());
  requestAnimationFrame(frame);
}

// --- Staged scenes for screenshots: real simulation, fast-forwarded. ---
function stage(shot) {
  race = makeRace(seed);
  const drive = { up: true, down: false, left: false, right: false, item: false };
  // Player autopilot for staging: steer toward a point ahead on the centre line.
  const autopilot = () => {
    const p = race.karts[0];
    const target = pointAt(p.sample + 30, 0);
    let diff = Math.atan2(target.y - p.y, target.x - p.x) - p.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const stuck = Math.abs(p.speed) < 25 && Math.abs(diff) > 1.2;
    return { ...drive, left: diff < -0.06, right: diff > 0.06, up: Math.abs(diff) < 1.2, down: stuck };
  };
  const run = (seconds, useItems = false) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      const inp = autopilot();
      if (useItems && race.karts[0].item && t > seconds - 1.4) inp.item = true;
      stepRace(race, inp, 1 / 60);
    }
  };
  if (shot === 'start') {
    race.countdown = 2.4; // grid, lights on, finish gantry in frame
  } else if (shot === 'play') {
    race.phase = 'race'; race.countdown = 0;
    run(26, true);
    race.karts[0].item = ITEMS[0];
    race.message = 'Turbo Berry ready!'; race.messageT = 3;
  } else if (shot === 'items') {
    race.phase = 'race'; race.countdown = 0;
    run(35, true);
    race.karts[0].item = ITEMS[3];
    race.karts[0].shield = 6;
    race.message = 'FINAL LAP!'; race.messageT = 3;
  } else if (shot === 'end') {
    race.phase = 'race'; race.countdown = 0;
    // Drive the whole race; if the player has not finished, place the field by progress.
    for (let t = 0; t < 420 && !race.karts[0].finished; t += 1 / 60) stepRace(race, autopilot(), 1 / 60);
    if (!race.karts[0].finished) {
      race.karts.forEach((k, i) => {
        k.progress = LAP_SAMPLES * 3 - i * 40;
        k.finished = i + 1;
        k.finishTime = 148 + i * 3.7;
        const p = pointAt(-i * 7, i % 2 ? 46 : -46);
        k.x = p.x; k.y = p.y; k.angle = p.angle; k.lap = 3;
      });
    }
    race.phase = 'done';
    race.showResults = true;
    race.message = ''; race.messageT = 0;
  }
}

const shot = params.get('shot');
if (shot) {
  stage(shot);
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  drawRace(ctx, race, camera());
  document.title = `Neon Harbor Kart GP — ${shot}`;
} else {
  status.textContent = 'Neon Harbor Kart GP: on the grid, three laps, eight karts.';
  requestAnimationFrame(frame);
}
