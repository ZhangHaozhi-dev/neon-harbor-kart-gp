// The Neon Harbor circuit: a closed spline through the docks, sampled once at boot.
// Every rule that asks "where is the road" reads these samples, so physics, AI,
// lap counting and painting can never disagree about the track.
const CONTROL = [
  [420, 1180], [360, 760], [520, 430], [940, 300], [1420, 330], [1760, 520],
  [2050, 430], [2240, 700], [2050, 1030], [1620, 1120], [1380, 1400],
  [950, 1480], [640, 1360],
];
export const WORLD = { width: 2600, height: 1800 };
export const ROAD_HALF = 105;
export const TOTAL_LAPS = 3;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map((i) => 0.5 * (
    2 * p1[i] + (-p0[i] + p2[i]) * t +
    (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
    (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
}

export const SAMPLES = (() => {
  const pts = [];
  const n = CONTROL.length, per = 48;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < per; j++) {
      pts.push(catmull(CONTROL[(i - 1 + n) % n], CONTROL[i], CONTROL[(i + 1) % n], CONTROL[(i + 2) % n], j / per));
    }
  }
  return pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    const dx = nx - px, dy = ny - py, len = Math.hypot(dx, dy) || 1;
    return { x, y, tx: dx / len, ty: dy / len, angle: Math.atan2(dy, dx) };
  });
})();
export const LAP_SAMPLES = SAMPLES.length;

/** Point at a fractional sample position, offset sideways from the centre line. */
export function pointAt(pos, side = 0) {
  const n = LAP_SAMPLES;
  const i = ((Math.floor(pos) % n) + n) % n;
  const f = pos - Math.floor(pos);
  const a = SAMPLES[i], b = SAMPLES[(i + 1) % n];
  const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
  return { x: x - a.ty * side, y: y + a.tx * side, angle: a.angle, tx: a.tx, ty: a.ty };
}

/** Nearest sample to (x,y), searched around a hint so a kart never teleports across the loop. */
export function nearestSample(x, y, hint = 0) {
  const n = LAP_SAMPLES;
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = (((hint + k) % n) + n) % n;
    const dx = SAMPLES[i].x - x, dy = SAMPLES[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

/** Item crate rows: three rows of four crates across the road, respawning after use. */
export const CRATE_ROWS = [0.16, 0.47, 0.78].map((f) => Math.floor(f * LAP_SAMPLES));
export function crateSpots() {
  const spots = [];
  for (const row of CRATE_ROWS) {
    for (const side of [-62, -21, 21, 62]) {
      const p = pointAt(row, side);
      spots.push({ x: p.x, y: p.y, angle: p.angle, taken: 0 });
    }
  }
  return spots;
}
