// Racers, items and the race rules. Pure simulation: no canvas, no DOM, so the
// same step function drives live play, the staged screenshots and the node tests.
import { LAP_SAMPLES, ROAD_HALF, TOTAL_LAPS, crateSpots, nearestSample, pointAt } from './track.js';

export const ITEMS = [
  { id: 'turbo', name: 'Turbo Berry', icon: '🍓', blurb: 'speed burst' },
  { id: 'shield', name: 'Bubble Shield', icon: '🫧', blurb: 'blocks one hit' },
  { id: 'slick', name: 'Harbor Slick', icon: '🛢️', blurb: 'drops a spin patch' },
  { id: 'star', name: 'Lantern Star', icon: '⭐', blurb: 'fast + untouchable' },
];
const RACERS = [
  { name: 'YOU', color: '#ffd23f', suit: '#1d6fb8' },
  { name: 'MIRA', color: '#ff5d8f', suit: '#7b2d8b' },
  { name: 'BOLT', color: '#37d67a', suit: '#14532d' },
  { name: 'PICO', color: '#4fc3f7', suit: '#0b3d5c' },
  { name: 'ZARA', color: '#ff8a3d', suit: '#7a2e0e' },
  { name: 'NOVA', color: '#b388ff', suit: '#3b1d6e' },
  { name: 'REX', color: '#ef5350', suit: '#5c1414' },
  { name: 'LUNA', color: '#e8eaf6', suit: '#26306b' },
];

export function makeRace(seed = 1) {
  let s = seed >>> 0 || 1;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const karts = RACERS.map((r, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const pos = -row * 17 - 6;
    const p = pointAt(pos, col ? 46 : -46);
    return {
      ...r, i, x: p.x, y: p.y, angle: p.angle, speed: 0, sample: ((Math.round(pos) % LAP_SAMPLES) + LAP_SAMPLES) % LAP_SAMPLES,
      progress: pos, lap: 1, item: null, boost: 0, shield: 0, star: 0, spin: 0,
      skill: 0.9 + rand() * 0.16, lane: (rand() - 0.5) * 110, wobble: rand() * 6.28,
      finished: 0, finishTime: 0, offroad: false,
    };
  });
  return {
    karts, crates: crateSpots(), slicks: [], particles: [], rand,
    phase: 'grid', countdown: 3.6, time: 0, message: '', messageT: 0,
  };
}

const wrapDelta = (d) => {
  const n = LAP_SAMPLES;
  return ((d % n) + n * 1.5) % n - n / 2;
};

function useItem(race, kart) {
  if (!kart.item || kart.finished) return;
  const id = kart.item.id;
  kart.item = null;
  if (id === 'turbo') kart.boost = 2.2;
  if (id === 'shield') kart.shield = 9;
  if (id === 'star') { kart.star = 5; kart.boost = Math.max(kart.boost, 5); }
  if (id === 'slick') {
    race.slicks.push({
      x: kart.x - Math.cos(kart.angle) * 46, y: kart.y - Math.sin(kart.angle) * 46,
      life: 22, owner: kart.i, arm: 1.2,
    });
  }
  if (kart.i === 0) say(race, `${ITEMS.find((it) => it.id === id).name}!`);
}

function say(race, text) { race.message = text; race.messageT = 2.4; }

function hitKart(race, kart, cause) {
  if (kart.star > 0 || kart.spin > 0 || kart.finished) return;
  if (kart.shield > 0) {
    kart.shield = 0;
    if (kart.i === 0) say(race, 'Bubble Shield saved you!');
    return;
  }
  kart.spin = 1.15;
  kart.speed *= 0.25;
  if (kart.i === 0) say(race, cause === 'slick' ? 'You spun on a Harbor Slick!' : 'Spun out!');
}

/** input: {up, down, left, right, item} for the player; AI drives itself. */
export function stepRace(race, input, dt) {
  race.time += dt;
  if (race.messageT > 0) race.messageT -= dt;
  if (race.phase === 'grid') {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.phase = 'race'; say(race, 'GO!'); }
    return race;
  }
  const player = race.karts[0];
  const order = standings(race);
  for (const kart of race.karts) {
    if (kart.finished) { kart.speed *= 0.98; moveKart(race, kart, dt); continue; }
    kart.boost = Math.max(0, kart.boost - dt);
    kart.shield = Math.max(0, kart.shield - dt);
    kart.star = Math.max(0, kart.star - dt);
    kart.spin = Math.max(0, kart.spin - dt);
    const near = nearestSample(kart.x, kart.y, kart.sample);
    kart.sample = near.index;
    kart.offroad = near.dist > ROAD_HALF - 12;
    const prevProgress = kart.progress;
    kart.progress = prevProgress + wrapDelta(near.index - mod(prevProgress));
    kart.lap = Math.min(TOTAL_LAPS, Math.max(1, Math.floor(kart.progress / LAP_SAMPLES) + 1));
    if (kart.progress >= LAP_SAMPLES * TOTAL_LAPS && !kart.finished) {
      kart.finished = race.karts.filter((k) => k.finished).length + 1;
      kart.finishTime = race.time;
      if (kart.i === 0) say(race, kart.finished === 1 ? '🏆 YOU WIN!' : `Finished ${ordinal(kart.finished)}!`);
      if (race.karts.every((k) => k.finished)) race.phase = 'done';
    }
    let steer = 0, throttle = 0;
    if (kart.i === 0) {
      steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      throttle = input.up ? 1 : input.down ? -0.55 : 0;
      if (input.item) useItem(race, kart);
    } else {
      const place = order.indexOf(kart);
      const rubber = place > 4 ? 1.06 : place === 0 ? 0.97 : 1;
      const look = kart.sample + 26 + kart.speed * 0.05;
      const target = pointAt(look, kart.lane + Math.sin(race.time * 0.7 + kart.wobble) * 26);
      const want = Math.atan2(target.y - kart.y, target.x - kart.x);
      let diff = want - kart.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, diff * 2.4));
      throttle = Math.abs(diff) > 1.15 ? 0.25 : 1;
      kart.aiTop = 372 * kart.skill * rubber;
      if (kart.item && race.rand() < dt * 0.25) useItem(race, kart);
    }
    if (kart.spin > 0) { steer = 0; throttle = 0; kart.angle += dt * 11; }
    const top = (kart.i === 0 ? 398 : kart.aiTop || 372) * (kart.boost > 0 ? 1.42 : 1) * (kart.offroad && kart.star <= 0 ? 0.52 : 1);
    const accel = throttle > 0 ? 300 : throttle < 0 ? 380 : 0;
    if (throttle !== 0) kart.speed += Math.sign(throttle) * accel * dt * (throttle > 0 ? Math.max(0.12, 1 - kart.speed / (top * 1.25)) : 1);
    kart.speed -= kart.speed * (throttle === 0 ? 0.9 : 0.22) * dt;
    kart.speed = Math.max(-120, Math.min(top, kart.speed));
    kart.angle += steer * dt * 2.55 * Math.max(0.3, Math.min(1, Math.abs(kart.speed) / 190)) * Math.sign(kart.speed || 1);
    moveKart(race, kart, dt);
    // Item crates
    if (!kart.item) {
      for (const crate of race.crates) {
        if (crate.taken > 0) continue;
        if (Math.hypot(crate.x - kart.x, crate.y - kart.y) < 40) {
          crate.taken = 6;
          const place = order.indexOf(kart);
          kart.item = ITEMS[Math.floor(race.rand() * (place >= 5 ? ITEMS.length : 3))];
          if (kart.i === 0) say(race, `Got ${kart.item.icon} ${kart.item.name} — SPACE to use`);
          break;
        }
      }
    }
    // Slick patches
    for (const slick of race.slicks) {
      if (slick.arm > 0 || slick.owner === kart.i) continue;
      if (Math.hypot(slick.x - kart.x, slick.y - kart.y) < 34) hitKart(race, kart, 'slick');
    }
    // Kart-to-kart bumps: the faster kart shoves, a star kart spins rivals.
    for (const other of race.karts) {
      if (other === kart) continue;
      const dx = kart.x - other.x, dy = kart.y - other.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 44) {
        kart.x += (dx / d) * (44 - d) * 0.5;
        kart.y += (dy / d) * (44 - d) * 0.5;
        if (other.star > 0) hitKart(race, kart, 'star');
        else kart.speed *= 0.985;
      }
    }
    if ((kart.boost > 0 || kart.offroad) && Math.abs(kart.speed) > 90 && race.rand() < 0.65) {
      race.particles.push({
        x: kart.x - Math.cos(kart.angle) * 30, y: kart.y - Math.sin(kart.angle) * 30,
        vx: (race.rand() - 0.5) * 60, vy: (race.rand() - 0.5) * 60,
        life: 0.55, color: kart.boost > 0 ? '#ffb703' : '#9ad1ff', size: 5 + race.rand() * 7,
      });
    }
  }
  for (const crate of race.crates) crate.taken = Math.max(0, crate.taken - dt);
  race.slicks = race.slicks.filter((s) => (s.life -= dt) > 0 && (s.arm = Math.max(0, s.arm - dt)) >= 0);
  race.particles = race.particles.filter((p) => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    return p.life > 0;
  });
  const p = player;
  const newLap = Math.floor(p.progress / LAP_SAMPLES) + 1;
  if (newLap > (race.playerLapSeen || 1) && newLap <= TOTAL_LAPS) {
    say(race, newLap === TOTAL_LAPS ? 'FINAL LAP!' : `Lap ${newLap} / ${TOTAL_LAPS}`);
  }
  race.playerLapSeen = Math.max(race.playerLapSeen || 1, newLap);
  return race;
}

const mod = (v) => ((v % LAP_SAMPLES) + LAP_SAMPLES) % LAP_SAMPLES;
function moveKart(race, kart, dt) {
  kart.x += Math.cos(kart.angle) * kart.speed * dt;
  kart.y += Math.sin(kart.angle) * kart.speed * dt;
}
export function standings(race) {
  return [...race.karts].sort((a, b) =>
    (b.finished ? 1e9 - b.finishTime : b.progress) - (a.finished ? 1e9 - a.finishTime : a.progress));
}
export function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th'); }
