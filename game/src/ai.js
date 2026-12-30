// The rival skip: reads the house and picks a shot the way a club
// curler would — draw to the button when the house is empty or lost,
// take out the shot stone when it is counting, guard a stone that is
// already shot, and peel guards late in the end with the hammer.

import { HOUSE, HACK_X, CENTRE_Y, FRICTION, STONE_R } from './config.js';

function distToTee(s) { return Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y); }

// Stones in the house, closest first.
export function counting(stones) {
  return stones
    .filter(s => s.live && s.thrown && distToTee(s) < HOUSE.rings[0] + STONE_R)
    .sort((a, b) => distToTee(a) - distToTee(b));
}

// Score of the end as it stands: { team, points } or a blank.
export function scoreEnd(stones) {
  const inHouse = counting(stones);
  if (!inHouse.length) return { team: -1, points: 0 };
  const team = inHouse[0].team;
  const bestOther = inHouse.find(s => s.team !== team);
  const limit = bestOther ? distToTee(bestOther) : Infinity;
  const points = inHouse.filter(s => s.team === team && distToTee(s) < limit).length;
  return { team, points };
}

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// Choose a delivery for `team`. skill 0..1 shrinks the execution error.
// Returns { angle, speed, spin, call } — call is the skip's shout.
export function chooseShot(stones, team, stonesLeft, hasHammer, skill = 0.72) {
  const inHouse = counting(stones);
  const shot = inHouse[0];
  const mine = inHouse.filter(s => s.team === team);
  const theirs = inHouse.filter(s => s.team !== team);
  const guards = stones.filter(s => s.live && s.thrown && s.x > 640 && s.x < HOUSE.x - HOUSE.rings[0] && Math.abs(s.y - CENTRE_Y) < 120);
  const err = 1 - skill;
  let targetX, targetY, weight, call;

  if (shot && shot.team !== team && distToTee(shot) < 120) {
    // Takeout: hit the shot stone nose-on, firm weight.
    targetX = shot.x; targetY = shot.y;
    weight = 1.28; call = 'Take it out!';
  } else if (shot && shot.team === team && stonesLeft <= 3 && guards.length === 0) {
    // Guard our shot stone.
    targetX = HOUSE.x - 235; targetY = shot.y + (shot.y > CENTRE_Y ? 26 : -26);
    weight = 1.0; call = 'Guard it!';
  } else if (theirs.length && mine.length === 0 && stonesLeft <= 2 && !hasHammer) {
    // Last stones, losing the end: draw to the button and pray.
    targetX = HOUSE.x; targetY = HOUSE.y; weight = 1.0; call = 'Draw to the button!';
  } else if (mine.length >= 2 && stonesLeft === 1 && hasHammer) {
    // Sitting two with hammer: draw for three.
    targetX = HOUSE.x + 34; targetY = HOUSE.y + (mine[0].y > CENTRE_Y ? -44 : 44);
    weight = 1.0; call = 'Draw for three!';
  } else {
    // Open draw, slightly off centre to leave room for the next one.
    targetX = HOUSE.x - 12 + gauss() * 30;
    targetY = HOUSE.y + (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 40);
    weight = 1.0; call = 'Draw weight!';
  }

  // Aim off for the curl: pick a turn and start the stone wide of the
  // target by roughly what the rotation will bring it back.
  const spin = Math.random() < 0.5 ? -1 : 1;
  const dx = targetX - HACK_X;
  const curlAllowance = 52 * weight;
  const aimY = targetY - spin * curlAllowance;
  const angle = Math.atan2(aimY - CENTRE_Y, dx) + gauss() * 0.011 * (1 + err * 2.2);
  const dist = Math.hypot(dx, targetY - CENTRE_Y);
  const speed = Math.sqrt(2 * FRICTION * dist) * weight * (1 + gauss() * 0.035 * (1 + err * 2));
  return { angle, speed, spin, call };
}
