// Stone physics: sliding friction, curl from rotation, and elastic
// granite-on-granite collisions. A stone curls more as it slows, which
// is why the last metres of a draw bend the most — and why sweeping
// (less friction, less curl) can hold a line or carry a stone further.

import { ICE, STONE_R, FRICTION, SWEPT_FRICTION, CURL, SWEPT_CURL, RESTITUTION, STOP_SPEED, BACK_LINE_X, HOG_FAR_X } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * Math.PI * 2, live: true, thrown: false, touched: false, trail: [] };
}

export function speed(s) { return Math.hypot(s.vx, s.vy); }
export function moving(s) { return s.live && speed(s) > STOP_SPEED; }
export function anyMoving(stones) { return stones.some(moving); }

// Advance every stone by dt seconds. `sweeping` is true while the
// thrower's team is brushing in front of the moving stone; it applies
// to the fastest stone of that team. Returns collision events for sound.
export function step(stones, dt, sweeping, sweepTeam) {
  const events = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (!s.live) continue;
      const v = speed(s);
      if (v <= STOP_SPEED) { s.vx = 0; s.vy = 0; continue; }
      const swept = sweeping && s.team === sweepTeam && v > 30;
      const mu = FRICTION * (swept ? SWEPT_FRICTION : 1);
      // Curl: lateral acceleration perpendicular to travel, growing as
      // the stone slows (rotation bites harder at low speed).
      const curlScale = Math.min(1.6, 190 / (v + 60));
      const lat = s.spin * CURL * curlScale * (swept ? SWEPT_CURL : 1);
      const px = -s.vy / v, py = s.vx / v;
      s.vx += px * lat * h;
      s.vy += py * lat * h;
      const nv = Math.max(0, v - mu * h);
      const k = nv / v;
      s.vx *= k; s.vy *= k;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.4;
      if (swept && Math.random() < 0.7) {
        s.trail.push({ x: s.x + s.vx * 0.09, y: s.y + s.vy * 0.09, a: 0.5 });
        if (s.trail.length > 220) s.trail.shift();
      }
    }
    // Collisions: equal masses, exchange the normal component.
    for (let a = 0; a < stones.length; a++) {
      for (let b = a + 1; b < stones.length; b++) {
        const A = stones[a], B = stones[b];
        if (!A.live || !B.live) continue;
        const dx = B.x - A.x, dy = B.y - A.y;
        const d2 = dx * dx + dy * dy, min = STONE_R * 2;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        A.x -= nx * overlap; A.y -= ny * overlap;
        B.x += nx * overlap; B.y += ny * overlap;
        const van = A.vx * nx + A.vy * ny;
        const vbn = B.vx * nx + B.vy * ny;
        const impulse = (vbn - van) * (1 + RESTITUTION) / 2;
        if (impulse < 0) {
          A.vx += impulse * nx; A.vy += impulse * ny;
          B.vx -= impulse * nx; B.vy -= impulse * ny;
          A.touched = B.touched = true;
          events.push({ type: 'hit', strength: Math.min(1, -impulse / 220), x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 });
        }
      }
    }
  }
  for (const s of stones) {
    for (const t of s.trail) t.a *= 0.995;
    s.trail = s.trail.filter(t => t.a > 0.03);
  }
  return events;
}

// Rules of the sheet once everything stops: a stone that never crossed
// the far hog line (and touched nothing) is removed, as is any stone
// fully past the back line or off the side of the sheet.
export function settle(stones) {
  const removed = [];
  for (const s of stones) {
    if (!s.live || !s.thrown) continue;
    const shortOfHog = s.x + STONE_R < HOG_FAR_X && !s.touched;
    const pastBack = s.x - STONE_R > BACK_LINE_X;
    const offSide = s.y - STONE_R < ICE.y || s.y + STONE_R > ICE.y + ICE.h;
    if (shortOfHog || pastBack || offSide) { s.live = false; removed.push(s); }
  }
  return removed;
}

// Predict a delivery for the aiming guide: same integrator, no stones.
export function predict(x, y, vx, vy, spin) {
  const ghost = makeStone(0, x, y);
  ghost.vx = vx; ghost.vy = vy; ghost.spin = spin; ghost.thrown = true;
  const pts = [{ x, y }];
  for (let i = 0; i < 900 && speed(ghost) > STOP_SPEED; i++) {
    step([ghost], 1 / 60, false, -1);
    if (i % 3 === 0) pts.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > ICE.x + ICE.w) break;
  }
  pts.push({ x: ghost.x, y: ghost.y });
  return pts;
}
