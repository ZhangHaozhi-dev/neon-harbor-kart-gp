// Painting: a neon harbor at dusk, seen from above with a camera that chases
// the player. Everything is drawn with canvas paths — no image assets, so the
// game folder stays small and loads offline with zero requests.
import { LAP_SAMPLES, ROAD_HALF, SAMPLES, TOTAL_LAPS, WORLD, pointAt } from './track.js';
import { ordinal, standings } from './karts.js';

const VIEW_W = 1280, VIEW_H = 720;
export { VIEW_W, VIEW_H };

function path(ctx, samples, close = true) {
  ctx.beginPath();
  samples.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y)));
  if (close) ctx.closePath();
}

function drawScenery(ctx, time) {
  const water = ctx.createLinearGradient(0, 0, WORLD.width, WORLD.height);
  water.addColorStop(0, '#07304a'); water.addColorStop(0.55, '#0a4a63'); water.addColorStop(1, '#062638');
  ctx.fillStyle = water;
  ctx.fillRect(-900, -700, WORLD.width + 1800, WORLD.height + 1400);
  // Harbor sparkle + docks + lantern buoys, all placed by a fixed hash so they never move.
  for (let i = 0; i < 260; i++) {
    const x = ((i * 733) % (WORLD.width + 600)) - 300;
    const y = ((i * 389) % (WORLD.height + 400)) - 200;
    const tw = 0.35 + 0.3 * Math.sin(time * 2 + i);
    ctx.fillStyle = `rgba(150,220,255,${tw})`;
    ctx.fillRect(x, y, 14 + (i % 5) * 5, 2.4);
  }
  const docks = [[120, 240, 300, 60], [2150, 140, 340, 64], [150, 1560, 380, 62], [2050, 1520, 360, 62], [1120, 90, 320, 54]];
  for (const [x, y, w, h] of docks) {
    ctx.fillStyle = '#5b4632'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#755c40';
    for (let px = x + 8; px < x + w; px += 34) ctx.fillRect(px, y + 5, 22, h - 10);
    ctx.fillStyle = '#ffca6a';
    for (let px = x + 16; px < x + w; px += 68) { ctx.beginPath(); ctx.arc(px, y + h / 2, 7, 0, 7); ctx.fill(); }
  }
  // Little boats bobbing in the bays.
  const boats = [[300, 330, '#ff8a3d'], [2320, 980, '#ffd23f'], [760, 1640, '#ff5d8f'], [1880, 190, '#37d67a'], [130, 980, '#4fc3f7']];
  for (const [x, y, c] of boats) {
    const bob = Math.sin(time * 1.6 + x) * 4;
    ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(x) * 0.7);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(40, -20); ctx.lineTo(58, 0); ctx.lineTo(40, 20); ctx.lineTo(-52, 0); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.fillRect(-18, -13, 34, 26);
    ctx.restore();
  }
}

function drawTrack(ctx) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Island the circuit sits on.
  path(ctx, SAMPLES);
  ctx.strokeStyle = '#0e5c46'; ctx.lineWidth = ROAD_HALF * 2 + 190; ctx.stroke();
  ctx.strokeStyle = '#12805f'; ctx.lineWidth = ROAD_HALF * 2 + 120; ctx.stroke();
  // Kerbs: alternating coral/white dashes under the asphalt edge.
  for (const [color, dash, offset] of [['#f4f1e6', [46, 46], 0], ['#e8483f', [46, 46], 46]]) {
    path(ctx, SAMPLES);
    ctx.strokeStyle = color; ctx.lineWidth = ROAD_HALF * 2 + 26;
    ctx.setLineDash(dash); ctx.lineDashOffset = offset; ctx.stroke();
  }
  ctx.setLineDash([]);
  path(ctx, SAMPLES);
  ctx.strokeStyle = '#2c3444'; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  path(ctx, SAMPLES);
  ctx.strokeStyle = '#39445a'; ctx.lineWidth = ROAD_HALF * 2 - 26; ctx.stroke();
  // Centre dashes.
  path(ctx, SAMPLES);
  ctx.strokeStyle = 'rgba(255,230,150,0.75)'; ctx.lineWidth = 6;
  ctx.setLineDash([34, 40]); ctx.stroke(); ctx.setLineDash([]);
  drawFinish(ctx);
  drawGrid(ctx);
}

function drawFinish(ctx) {
  const p = pointAt(0, 0);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  const sq = 17.5, rows = 2, cols = Math.floor((ROAD_HALF * 2) / sq);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#10141c' : '#f7f7f2';
    ctx.fillRect(-sq, -ROAD_HALF + c * sq, sq, sq);
  }
  ctx.restore();
  // Gantry banner over the finish.
  const a = pointAt(0, -ROAD_HALF - 34), b = pointAt(0, ROAD_HALF + 34);
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle + Math.PI / 2);
  ctx.fillStyle = '#12263a'; roundRect(ctx, -125, -22, 250, 44, 12); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; roundRect(ctx, -125, -22, 250, 44, 12); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 25px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ FINISH ★', 0, 2);
  ctx.restore();
}

function drawGrid(ctx) {
  for (let row = 0; row < 4; row++) for (const side of [-46, 46]) {
    const p = pointAt(-row * 17 - 6, side);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
    ctx.strokeRect(-30, -24, 60, 48);
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrate(ctx, crate, time) {
  if (crate.taken > 0) return;
  const bob = Math.sin(time * 3.2 + crate.x * 0.01) * 4;
  ctx.save(); ctx.translate(crate.x, crate.y + bob); ctx.rotate(crate.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 22 - bob, 26, 9, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(-24, -24, 24, 24);
  g.addColorStop(0, '#7df9ff'); g.addColorStop(0.5, '#2fb9ff'); g.addColorStop(1, '#7b5cff');
  ctx.fillStyle = g; roundRect(ctx, -24, -24, 48, 48, 10); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5; roundRect(ctx, -24, -24, 48, 48, 10); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 2);
  ctx.restore();
}

function drawKart(ctx, kart, time) {
  ctx.save(); ctx.translate(kart.x, kart.y); ctx.rotate(kart.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(3, 7, 36, 22, 0, 0, 7); ctx.fill();
  if (kart.boost > 0) {
    const flame = 26 + Math.sin(time * 40 + kart.i) * 9;
    const g = ctx.createLinearGradient(-30, 0, -30 - flame, 0);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffb703'); g.addColorStop(1, 'rgba(251,84,43,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-28, -11); ctx.lineTo(-30 - flame, 0); ctx.lineTo(-28, 11); ctx.closePath(); ctx.fill();
  }
  // Wheels
  ctx.fillStyle = '#14181f';
  for (const [wx, wy] of [[20, -21], [20, 21], [-20, -22], [-20, 22]]) {
    roundRect(ctx, wx - 10, wy - 7, 20, 14, 5); ctx.fill();
  }
  // Body + nose + spoiler
  ctx.fillStyle = kart.color; roundRect(ctx, -30, -19, 62, 38, 13); ctx.fill();
  ctx.beginPath(); ctx.moveTo(30, -13); ctx.lineTo(46, 0); ctx.lineTo(30, 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = kart.suit; roundRect(ctx, -36, -24, 11, 48, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; roundRect(ctx, -8, -19, 12, 38, 5); ctx.fill();
  // Driver: suit, helmet with visor
  ctx.fillStyle = kart.suit; ctx.beginPath(); ctx.arc(-4, 0, 13, 0, 7); ctx.fill();
  ctx.fillStyle = kart.color; ctx.beginPath(); ctx.arc(3, 0, 11.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#16222e'; ctx.beginPath(); ctx.arc(8, 0, 7, -1.15, 1.15); ctx.fill();
  ctx.restore();
  if (kart.shield > 0 || kart.star > 0) {
    ctx.strokeStyle = kart.star > 0 ? 'rgba(255,210,63,0.95)' : 'rgba(125,249,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 46 + Math.sin(time * 6) * 3, 0, 7); ctx.stroke();
  }
  // Name plate
  ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,24,38,0.72)';
  const w = ctx.measureText(kart.name).width + 18;
  roundRect(ctx, kart.x - w / 2, kart.y - 66, w, 24, 12); ctx.fill();
  ctx.fillStyle = kart.i === 0 ? '#ffd23f' : '#ffffff';
  ctx.fillText(kart.name, kart.x, kart.y - 48);
}

function drawHud(ctx, race) {
  const player = race.karts[0];
  const order = standings(race);
  const place = order.indexOf(player) + 1;
  ctx.textBaseline = 'alphabetic';
  // Top-left: position + lap, big and readable at thumbnail size.
  ctx.fillStyle = 'rgba(6,24,38,0.78)'; roundRect(ctx, 22, 20, 300, 118, 18); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; roundRect(ctx, 22, 20, 300, 118, 18); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(ordinal(place), 42, 84);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(`LAP ${player.lap}/${TOTAL_LAPS}`, 168, 66);
  ctx.fillStyle = '#9ad1ff'; ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(`${Math.max(0, Math.round(Math.abs(player.speed) * 0.36))} km/h`, 168, 100);
  // Item slot
  ctx.fillStyle = 'rgba(6,24,38,0.78)'; roundRect(ctx, VIEW_W - 212, 20, 190, 118, 18); ctx.fill();
  ctx.strokeStyle = player.item ? '#7df9ff' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3; roundRect(ctx, VIEW_W - 212, 20, 190, 118, 18); ctx.stroke();
  ctx.textAlign = 'center';
  if (player.item) {
    ctx.font = '52px system-ui, sans-serif';
    ctx.fillText(player.item.icon, VIEW_W - 117, 82);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(player.item.name, VIEW_W - 117, 112);
    ctx.fillStyle = '#9ad1ff'; ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText('SPACE to use', VIEW_W - 117, 132);
  } else {
    ctx.fillStyle = '#8fb8cc'; ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText('ITEM', VIEW_W - 117, 66);
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText('grab a ? crate', VIEW_W - 117, 96);
  }
  // Standings tower
  ctx.fillStyle = 'rgba(6,24,38,0.66)'; roundRect(ctx, 22, 156, 196, 8 * 27 + 18, 14); ctx.fill();
  ctx.textAlign = 'left'; ctx.font = '800 19px system-ui, sans-serif';
  order.forEach((k, idx) => {
    ctx.fillStyle = k.color; ctx.fillRect(38, 172 + idx * 27, 14, 14);
    ctx.fillStyle = k.i === 0 ? '#ffd23f' : '#eaf6ff';
    ctx.fillText(`${idx + 1}. ${k.name}${k.finished ? ' 🏁' : ''}`, 60, 186 + idx * 27);
  });
  drawMinimap(ctx, race);
  if (race.messageT > 0 && race.message) {
    ctx.textAlign = 'center';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(6,24,38,0.85)';
    ctx.strokeText(race.message, VIEW_W / 2, 108);
    ctx.fillStyle = '#ffd23f'; ctx.fillText(race.message, VIEW_W / 2, 108);
  }
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(234,246,255,0.92)';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('WASD / arrows drive · SPACE item · P pause · R restart · click = boost-ready item', VIEW_W / 2, VIEW_H - 20);
}

function drawMinimap(ctx, race) {
  const x0 = VIEW_W - 252, y0 = VIEW_H - 196, w = 224, h = 150;
  ctx.fillStyle = 'rgba(6,24,38,0.72)'; roundRect(ctx, x0 - 12, y0 - 12, w + 24, h + 24, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; roundRect(ctx, x0 - 12, y0 - 12, w + 24, h + 24, 16); ctx.stroke();
  ctx.beginPath();
  SAMPLES.forEach((s, i) => {
    const x = x0 + (s.x / WORLD.width) * w, y = y0 + (s.y / WORLD.height) * h;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.closePath();
  ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  for (const k of race.karts) {
    ctx.fillStyle = k.color;
    ctx.beginPath();
    ctx.arc(x0 + (k.x / WORLD.width) * w, y0 + (k.y / WORLD.height) * h, k.i === 0 ? 7 : 5, 0, 7);
    ctx.fill();
    if (k.i === 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); }
  }
}

export function drawRace(ctx, race, camera) {
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawScenery(ctx, race.time);
  drawTrack(ctx);
  for (const slick of race.slicks) {
    ctx.fillStyle = 'rgba(18,16,28,0.88)';
    ctx.beginPath(); ctx.ellipse(slick.x, slick.y, 30, 20, slick.x, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(150,120,255,0.5)';
    ctx.beginPath(); ctx.ellipse(slick.x - 8, slick.y - 5, 13, 7, 0.6, 0, 7); ctx.fill();
  }
  for (const crate of race.crates) drawCrate(ctx, crate, race.time);
  for (const p of race.particles) {
    ctx.globalAlpha = Math.max(0, p.life * 1.6);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const kart of [...race.karts].sort((a, b) => a.y - b.y)) drawKart(ctx, kart, race.time);
  ctx.restore();
  drawHud(ctx, race);
  if (race.phase === 'grid') drawGridOverlay(ctx, race);
  if (race.phase === 'done' || race.showResults) drawResults(ctx, race);
  if (race.paused) {
    ctx.fillStyle = 'rgba(4,18,28,0.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.font = '900 64px system-ui, sans-serif'; ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '700 24px system-ui, sans-serif'; ctx.fillText('P to resume · R to restart', VIEW_W / 2, VIEW_H / 2 + 48);
  }
}

function drawGridOverlay(ctx, race) {
  ctx.textAlign = 'center';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(6,24,38,0.9)';
  const title = 'NEON HARBOR KART GP';
  ctx.strokeText(title, VIEW_W / 2, 196);
  ctx.fillStyle = '#ffd23f'; ctx.fillText(title, VIEW_W / 2, 196);
  ctx.font = '800 24px system-ui, sans-serif'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText('8 karts · 3 laps · grab ? crates for Turbo, Shield, Slick, Star', VIEW_W / 2, 238);
  const n = Math.ceil(race.countdown);
  ctx.font = '900 130px system-ui, sans-serif';
  ctx.strokeText(String(Math.max(1, n)), 210, 600);
  ctx.fillStyle = n <= 1 ? '#37d67a' : '#ff5d5d';
  ctx.fillText(String(Math.max(1, n)), 210, 600);
  // Start lights
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(140 + i * 70, 452, 24, 0, 7);
    ctx.fillStyle = race.countdown < 3 - i ? '#ff3b30' : 'rgba(255,255,255,0.25)';
    ctx.fill(); ctx.strokeStyle = '#0a2436'; ctx.lineWidth = 5; ctx.stroke();
  }
}

function drawResults(ctx, race) {
  const order = standings(race);
  ctx.fillStyle = 'rgba(4,18,28,0.58)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(8,32,50,0.95)'; roundRect(ctx, VIEW_W / 2 - 320, 96, 640, 520, 26); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; roundRect(ctx, VIEW_W / 2 - 320, 96, 640, 520, 26); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(order[0].i === 0 ? '🏆 YOU WIN THE GP!' : '🏁 RACE RESULTS', VIEW_W / 2, 168);
  ctx.font = '800 27px system-ui, sans-serif';
  order.forEach((k, idx) => {
    const y = 226 + idx * 44;
    if (k.i === 0) { ctx.fillStyle = 'rgba(255,210,63,0.22)'; roundRect(ctx, VIEW_W / 2 - 270, y - 32, 540, 42, 12); ctx.fill(); }
    ctx.fillStyle = k.color; ctx.fillRect(VIEW_W / 2 - 240, y - 24, 22, 22);
    ctx.fillStyle = k.i === 0 ? '#ffd23f' : '#eaf6ff'; ctx.textAlign = 'left';
    ctx.fillText(`${ordinal(idx + 1)}  ${k.name}`, VIEW_W / 2 - 200, y);
    ctx.textAlign = 'right';
    ctx.fillText(k.finishTime ? `${k.finishTime.toFixed(1)}s` : `Lap ${k.lap}/${TOTAL_LAPS}`, VIEW_W / 2 + 240, y);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#9ad1ff'; ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText('Press R or click to race again', VIEW_W / 2, 588);
}
export { LAP_SAMPLES };
