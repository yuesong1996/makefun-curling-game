// Button & Broom — game flow. You skip the red stones against a rival
// skip (or a friend on the same mouse). Eight stones each per end, the
// hammer throws last, closest stone to the button scores, and the team
// that scores gives the hammer away. Aim with the mouse, choose your
// turn with A/D, hold to set the weight, release to deliver — then
// sweep like mad: brushing holds the line and carries the stone.

import { W, H, HOUSE, CENTRE_Y, HACK_X, STONES_PER_END, DEFAULT_ENDS, MIN_SPEED, MAX_SPEED, TEAMS } from './config.js';
import { makeStone, step, settle, predict, anyMoving, speed } from './physics.js';
import { chooseShot, scoreEnd, counting } from './ai.js';
import { drawSheet, drawBrushTrails, drawStone, drawBroom, drawAim, drawHud, drawFooter, drawOverlay } from './render.js';
import { unlockAudio, clack, swish, setRumble, chime } from './audio.js';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'title',           // title | aim | power | sliding | summary | over
  stones: [],
  end: 1,
  totalEnds: DEFAULT_ENDS,
  hammer: 0,
  scores: [0, 0],
  thrown: [0, 0],
  turn: 0,                  // team to throw
  twoPlayer: false,
  aimAngle: 0,
  spin: 1,
  power: 300,
  powerDir: 1,
  message: 'Welcome to the rink.',
  sweeping: false,
  brush: { x: 0, y: 0, angle: 0 },
  aiTimer: 0,
  pendingShot: null,
  lastScorer: -1,
  buttonRect: null,
  mouse: { x: HOUSE.x, y: CENTRE_Y, down: false, scrub: 0 },
  keys: new Set(),
  shotMode: new URLSearchParams(location.search).get('shot'),
};

function currentThrowerIsHuman() {
  return state.twoPlayer || state.turn === 0;
}

function startMatch() {
  state.scores = [0, 0];
  state.end = 1;
  state.hammer = Math.random() < 0.5 ? 0 : 1;
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.turn = 1 - state.hammer;   // hammer throws last
  state.phase = 'aim';
  state.message = state.hammer === 0
    ? `End ${state.end}. You hold the hammer — last stone is yours.`
    : `End ${state.end}. Rival holds the hammer. Steal if you can!`;
  maybeAiTurn();
}

function maybeAiTurn() {
  if (state.phase === 'aim' && !currentThrowerIsHuman()) {
    const left = STONES_PER_END - state.thrown[state.turn];
    state.pendingShot = chooseShot(state.stones, state.turn, left, state.hammer === state.turn);
    state.message = `Rival skip calls: “${state.pendingShot.call}”`;
    state.aiTimer = 1.15;
  }
}

function deliver(angle, launchSpeed, spin) {
  const stone = makeStone(state.turn, HACK_X, CENTRE_Y);
  stone.vx = Math.cos(angle) * launchSpeed;
  stone.vy = Math.sin(angle) * launchSpeed;
  stone.spin = spin;
  stone.thrown = true;
  state.stones.push(stone);
  state.thrown[state.turn]++;
  state.phase = 'sliding';
  state.sweeping = false;
  state.message = currentThrowerIsHuman()
    ? 'Away she goes — scrub the mouse or hold SPACE to sweep!'
    : 'Rival stone away…';
}

function afterStoneStops() {
  const removed = settle(state.stones);
  if (removed.length) {
    state.message = removed.some(s => s.x < HOUSE.x - 200)
      ? 'Short of the hog line — that stone comes off.'
      : 'Through the house and out — removed.';
  }
  const total = state.thrown[0] + state.thrown[1];
  if (total >= STONES_PER_END * 2) return finishEnd();
  state.turn = 1 - state.turn;
  state.phase = 'aim';
  state.power = 300;
  const standing = scoreEnd(state.stones);
  if (currentThrowerIsHuman() && !removed.length) {
    state.message = standing.team === -1
      ? 'House is empty. Draw one in close.'
      : standing.team === state.turn
        ? `You're shot, counting ${standing.points}. Protect it or add another.`
        : `Rival is shot, counting ${standing.points}. Take it out or out-draw it.`;
  }
  maybeAiTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.lastScorer = result.team;
  if (result.team >= 0) {
    state.scores[result.team] += result.points;
    state.hammer = 1 - result.team;   // scoring team gives up the hammer
  }
  state.phase = state.end >= state.totalEnds ? 'over' : 'summary';
  chime(result.team === 0);
  if (state.phase === 'over') {
    const [a, b] = state.scores;
    state.message = a === b ? 'Honours even — a drawn match!' : a > b ? 'You win the match!' : 'Rival takes the match.';
  }
}

function update(dt) {
  if (state.phase === 'aim' && !currentThrowerIsHuman() && state.pendingShot) {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const shot = state.pendingShot;
      state.pendingShot = null;
      deliver(shot.angle, shot.speed, shot.spin);
    }
  }
  if (state.phase === 'power') {
    state.power += state.powerDir * dt * 330;
    if (state.power > MAX_SPEED) { state.power = MAX_SPEED; state.powerDir = -1; }
    if (state.power < MIN_SPEED) { state.power = MIN_SPEED; state.powerDir = 1; }
  }
  if (state.phase === 'sliding') {
    const humanStone = currentThrowerIsHuman();
    const scrubbing = state.mouse.scrub > 900 || state.keys.has(' ') || state.mouse.down;
    state.sweeping = humanStone && scrubbing;
    if (state.sweeping && Math.random() < dt * 7) swish();
    const events = step(state.stones, dt, state.sweeping, state.turn);
    for (const e of events) if (e.type === 'hit') clack(e.strength);
    const fastest = Math.max(0, ...state.stones.filter(s => s.live).map(speed));
    setRumble(fastest / 420);
    const moving = state.stones.filter(s => s.live && speed(s) > 4)
      .sort((a, b) => speed(b) - speed(a))[0];
    if (moving) {
      state.brush.x = moving.x + moving.vx * 0.14;
      state.brush.y = moving.y + moving.vy * 0.14;
      state.brush.angle = Math.atan2(moving.vy, moving.vx);
    }
    if (!anyMoving(state.stones)) {
      setRumble(0);
      afterStoneStops();
    }
  }
  state.mouse.scrub *= Math.pow(0.02, dt);
}

function draw() {
  drawSheet(ctx);
  drawBrushTrails(ctx, state.stones);
  const shotStone = counting(state.stones)[0];
  for (const s of state.stones) if (s.live) drawStone(ctx, s, s === shotStone && state.phase !== 'sliding');
  if (shotStone && state.phase !== 'sliding' && state.phase !== 'title') {
    // Mark the shot stone and say how far it sits from the button, in
    // centimetres at sheet scale — the measure every skip asks for.
    const distCm = Math.round(Math.hypot(shotStone.x - HOUSE.x, shotStone.y - HOUSE.y) * 1.9);
    ctx.fillStyle = '#12263f';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SHOT · ${distCm} cm`, shotStone.x, shotStone.y - 34);
  }

  if (state.phase === 'aim' && currentThrowerIsHuman()) {
    const stone = makeStone(state.turn, HACK_X, CENTRE_Y);
    drawStone(ctx, stone);
    const pts = predict(HACK_X, CENTRE_Y,
      Math.cos(state.aimAngle) * state.power,
      Math.sin(state.aimAngle) * state.power, state.spin);
    drawAim(ctx, pts, state.turn);
    ctx.fillStyle = '#12263f';
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.spin > 0 ? 'turn: in-turn ↷ (A/D to change)' : 'turn: out-turn ↶ (A/D to change)', 56, CENTRE_Y - 56);
  }
  if (state.phase === 'power') {
    drawStone(ctx, makeStone(state.turn, HACK_X, CENTRE_Y));
  }
  if (state.phase === 'sliding') {
    drawBroom(ctx, state.brush.x, state.brush.y, state.brush.angle, state.sweeping);
    if (state.sweeping) {
      ctx.fillStyle = '#12263f';
      ctx.font = '700 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SWEEP! SWEEP!', state.brush.x, state.brush.y - 52);
    }
  }

  drawHud(ctx, state);
  drawFooter(ctx, state);

  if (state.phase === 'title') {
    state.buttonRect = drawOverlay(ctx, '🥌 Button & Broom', [
      'Eight stones each, eight ends, one button.',
      'Aim with the mouse · A/D chooses the turn',
      'Hold mouse or SPACE to set the weight, release to deliver',
      'Scrub the mouse (or hold SPACE) to sweep your stone home',
      'Closest stone scores. Scoring gives away the hammer.',
      'Press T for two players · 4 / 8 / 10 chooses the ends',
    ], 'Take to the ice');
  } else if (state.phase === 'summary') {
    const r = scoreEnd(state.stones);
    const who = r.team === -1 ? 'Blank end — hammer stays put.'
      : `${TEAMS[r.team].name} score${r.team === 0 ? '' : 's'} ${r.points}.`;
    state.buttonRect = drawOverlay(ctx, `End ${state.end} complete`, [
      who,
      `Score: You ${state.scores[0]} — ${state.scores[1]} Rival`,
      state.hammer === 0 ? 'You hold the hammer next end.' : 'Rival holds the hammer next end.',
    ], `Start end ${state.end + 1}`);
  } else if (state.phase === 'over') {
    const [a, b] = state.scores;
    state.buttonRect = drawOverlay(ctx, a === b ? '🤝 A drawn match' : a > b ? '🏆 You win!' : 'Rival wins', [
      `Final score: You ${a} — ${b} Rival`,
      a > b ? 'The button was yours all day. Fine curling!' : 'Good game — the ice will remember this one.',
    ], 'Play again');
  } else {
    state.buttonRect = null;
  }
}

// ---- input -------------------------------------------------------------
function toCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * W / rect.width,
    y: (e.clientY - rect.top) * H / rect.height,
  };
}

canvas.addEventListener('mousemove', (e) => {
  const p = toCanvas(e);
  state.mouse.scrub += Math.hypot(p.x - state.mouse.x, p.y - state.mouse.y) * 8;
  state.mouse.x = p.x; state.mouse.y = p.y;
  if (state.phase === 'aim' && currentThrowerIsHuman()) {
    const raw = Math.atan2(p.y - CENTRE_Y, Math.max(60, p.x - HACK_X));
    state.aimAngle = Math.max(-0.24, Math.min(0.24, raw));
  }
});

canvas.addEventListener('mousedown', (e) => {
  unlockAudio();
  const p = toCanvas(e);
  state.mouse.down = true;
  if (state.buttonRect && p.x >= state.buttonRect.x && p.x <= state.buttonRect.x + state.buttonRect.w
      && p.y >= state.buttonRect.y && p.y <= state.buttonRect.y + state.buttonRect.h) {
    if (state.phase === 'title' || state.phase === 'over') startMatch();
    else if (state.phase === 'summary') { state.end++; startEnd(); }
    return;
  }
  if (state.phase === 'aim' && currentThrowerIsHuman()) {
    state.phase = 'power';
    state.power = MIN_SPEED;
    state.powerDir = 1;
    state.message = 'Setting the weight… release to deliver!';
  }
});

window.addEventListener('mouseup', () => {
  state.mouse.down = false;
  if (state.phase === 'power') {
    deliver(state.aimAngle, state.power, state.spin);
  }
});

window.addEventListener('keydown', (e) => {
  unlockAudio();
  const key = e.key.toLowerCase();
  state.keys.add(key === ' ' ? ' ' : key);
  if (key === 'a' || key === 'arrowleft') state.spin = -1;
  if (key === 'd' || key === 'arrowright') state.spin = 1;
  if (state.phase === 'title') {
    if (key === 't') { state.twoPlayer = !state.twoPlayer; state.message = state.twoPlayer ? 'Two players, one mouse.' : 'You against the rival skip.'; }
    if (key === '4' || key === '8') state.totalEnds = Number(key);
    if (key === '0') state.totalEnds = 10;
    if (key === 'enter' || key === ' ') startMatch();
  } else if (key === ' ' && state.phase === 'aim' && currentThrowerIsHuman() && !e.repeat) {
    state.phase = 'power';
    state.power = MIN_SPEED;
    state.powerDir = 1;
  }
});

window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  state.keys.delete(key === ' ' ? ' ' : key);
  if (key === ' ' && state.phase === 'power') {
    deliver(state.aimAngle, state.power, state.spin);
  }
});

// ---- screenshot scenes ---------------------------------------------------
// ?shot=cover|play|end stages a real mid-match position with the game's
// own renderer, so screenshots show exactly what a player sees.
function stageShot(kind) {
  state.end = 6;
  state.totalEnds = 8;
  state.scores = [5, 4];
  state.hammer = 0;
  state.thrown = [6, 6];
  state.turn = 0;
  const place = (team, x, y, angle) => {
    const s = makeStone(team, x, y);
    s.thrown = true; s.touched = true; s.angle = angle;
    state.stones.push(s);
    return s;
  };
  place(1, HOUSE.x - 18, HOUSE.y + 30, 0.6);          // rival shot stone
  place(0, HOUSE.x + 44, HOUSE.y - 52, 2.4);          // red counting second
  place(0, HOUSE.x - 96, HOUSE.y - 74, 1.2);
  place(1, HOUSE.x + 96, HOUSE.y + 66, 5.1);
  place(0, HOUSE.x - 238, HOUSE.y - 18, 3.3);         // centre guard
  place(1, HOUSE.x - 196, HOUSE.y + 96, 0.2);
  place(0, HOUSE.x + 130, HOUSE.y - 96, 4.4);
  place(1, HOUSE.x - 330, HOUSE.y - 120, 2.9);
  if (kind === 'cover') {
    state.phase = 'aim';
    state.power = 330;
    state.spin = 1;
    state.aimAngle = -0.085;
    state.message = 'End 6, hammer in hand — draw around the guard to the button.';
  } else if (kind === 'play') {
    const s = place(0, 690, CENTRE_Y - 28, 1.9);
    s.vx = 240; s.vy = 26; s.spin = 1;
    // The swept ice behind the stone: a widening brushed trail along
    // the line it has travelled, freshest nearest the broom.
    for (let i = 0; i < 52; i++) {
      const back = i * 7.5;
      s.trail.push({ x: 716 - back, y: CENTRE_Y - 25 - back * 0.11 + Math.sin(i * 1.7) * 4, a: 0.5 - i * 0.007 });
    }
    state.phase = 'sliding';
    state.sweeping = true;
    state.brush = { x: 728, y: CENTRE_Y - 24, angle: 0.1 };
    state.thrown = [7, 6];
    state.message = 'Sweeping hard — hold the line, carry it to the house!';
  } else {
    // Red drew the last stone to the button and counts two: 5-4
    // becomes 7-4, and the hammer passes to the rival.
    state.stones[0].x = HOUSE.x + 74; state.stones[0].y = HOUSE.y + 58;
    state.stones[1].x = HOUSE.x - 12; state.stones[1].y = HOUSE.y + 14;
    state.stones[2].x = HOUSE.x - 58; state.stones[2].y = HOUSE.y - 40;
    state.phase = 'summary';
    state.scores = [7, 4];
    state.hammer = 1;
    state.message = 'End complete.';
  }
}

if (state.shotMode) stageShot(state.shotMode);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shotMode) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
