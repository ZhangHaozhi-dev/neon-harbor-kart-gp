import assert from 'node:assert/strict';
import test from 'node:test';
import { ITEMS, makeRace, ordinal, standings, stepRace } from '../game/src/karts.js';
import { LAP_SAMPLES, SAMPLES, crateSpots, pointAt } from '../game/src/track.js';

const autopilot = (race) => {
  const p = race.karts[0];
  const target = pointAt(p.sample + 30, 0);
  let diff = Math.atan2(target.y - p.y, target.x - p.x) - p.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const stuck = Math.abs(p.speed) < 25 && Math.abs(diff) > 1.2;
  return { up: Math.abs(diff) < 1.2, down: stuck, left: diff < -0.06, right: diff > 0.06, item: !!p.item };
};

test('track spline is closed and crates sit on the road', () => {
  assert.equal(SAMPLES.length, LAP_SAMPLES);
  assert.equal(crateSpots().length, 12);
  const a = pointAt(0, 0), b = pointAt(LAP_SAMPLES, 0);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1);
});

test('grid has 8 karts behind the finish, countdown reaches GO', () => {
  const race = makeRace(7);
  assert.equal(race.karts.length, 8);
  assert.ok(race.karts.every((k) => k.progress < 0 && k.lap === 1));
  for (let t = 0; t < 5; t += 1 / 60) stepRace(race, {}, 1 / 60);
  assert.equal(race.phase, 'race');
});

test('a full autopilot race finishes 3 laps with a winner', () => {
  const race = makeRace(7);
  race.phase = 'race'; race.countdown = 0;
  for (let t = 0; t < 600 && race.phase !== 'done'; t += 1 / 60) stepRace(race, autopilot(race), 1 / 60);
  assert.ok(race.karts[0].finished >= 1, `player finished: ${race.karts[0].finished}`);
  assert.ok(race.karts[0].progress >= LAP_SAMPLES * 3 - 5);
  assert.equal(standings(race).length, 8);
});

test('items: crate pickup, turbo boost, slick spin, shield block', () => {
  const race = makeRace(3);
  race.phase = 'race'; race.countdown = 0;
  const p = race.karts[0];
  const crate = race.crates[0];
  p.x = crate.x; p.y = crate.y; p.speed = 200;
  stepRace(race, { up: true }, 1 / 60);
  assert.ok(p.item, 'picked up an item');
  p.item = ITEMS[0];
  stepRace(race, { up: true, item: true }, 1 / 60);
  assert.ok(p.boost > 0 && !p.item, 'turbo fired');
  p.item = ITEMS[2];
  stepRace(race, { up: true, item: true }, 1 / 60);
  assert.equal(race.slicks.length, 1, 'slick dropped');
  const rival = race.karts[1];
  rival.x = race.slicks[0].x; rival.y = race.slicks[0].y; rival.speed = 300;
  race.slicks[0].arm = 0;
  stepRace(race, { up: true }, 1 / 60);
  assert.ok(rival.spin > 0, 'rival spun on slick');
  rival.spin = 0; rival.shield = 5;
  stepRace(race, { up: true }, 1 / 60);
  assert.equal(rival.spin, 0, 'shield blocked the spin');
});

test('ordinal labels', () => {
  assert.deepEqual([1, 2, 3, 4, 8].map(ordinal), ['1st', '2nd', '3rd', '4th', '8th']);
});
