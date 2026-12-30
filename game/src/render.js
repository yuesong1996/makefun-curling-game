// Drawing the rink from above: pebbled ice, painted house, wooden
// boards, granite stones with coloured handles, brush trails where the
// sweepers have been, and a scoreboard in the sport's own spirit —
// end, hammer, stones remaining and the score, always on screen.

import { W, H, ICE, HOUSE, CENTRE_Y, HACK_X, HOG_FAR_X, HOG_NEAR_X, BACK_LINE_X, STONE_R, TEAMS, WEIGHTS, MIN_SPEED, MAX_SPEED } from './config.js';

// Deterministic pebble speckle so the ice looks the same every frame.
const pebbles = [];
{
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 2600; i++) {
    pebbles.push({ x: ICE.x + rnd() * ICE.w, y: ICE.y + rnd() * ICE.h, r: 0.6 + rnd() * 1.5, a: 0.04 + rnd() * 0.1 });
  }
}

export function drawSheet(ctx) {
  // Arena floor and boards.
  ctx.fillStyle = '#12263f';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#5d4028';
  roundRect(ctx, ICE.x - 16, ICE.y - 16, ICE.w + 32, ICE.h + 32, 14); ctx.fill();
  ctx.fillStyle = '#7a5636';
  roundRect(ctx, ICE.x - 10, ICE.y - 10, ICE.w + 20, ICE.h + 20, 10); ctx.fill();

  // Ice with a soft lengthwise sheen.
  const grad = ctx.createLinearGradient(ICE.x, ICE.y, ICE.x + ICE.w, ICE.y + ICE.h);
  grad.addColorStop(0, '#dceef7');
  grad.addColorStop(0.45, '#eef7fc');
  grad.addColorStop(1, '#d3e7f2');
  ctx.fillStyle = grad;
  ctx.fillRect(ICE.x, ICE.y, ICE.w, ICE.h);
  ctx.fillStyle = '#ffffff';
  for (const p of pebbles) {
    ctx.globalAlpha = p.a;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // House rings: 12-foot blue, 8-foot white, 4-foot red, button.
  const ringColours = ['#1b6ac9', '#f4f9fc', '#d7263d', '#f4f9fc'];
  HOUSE.rings.forEach((r, i) => {
    ctx.fillStyle = ringColours[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(18,38,63,.35)';
  ctx.lineWidth = 1.5;
  for (const r of HOUSE.rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2); ctx.stroke();
  }

  // Lines: centre, tee, hog lines, back line.
  ctx.strokeStyle = 'rgba(27,106,201,.55)';
  ctx.lineWidth = 3;
  line(ctx, ICE.x, CENTRE_Y, ICE.x + ICE.w, CENTRE_Y);
  line(ctx, HOUSE.x, ICE.y, HOUSE.x, ICE.y + ICE.h);
  ctx.strokeStyle = '#d7263d';
  ctx.lineWidth = 7;
  line(ctx, HOG_FAR_X, ICE.y, HOG_FAR_X, ICE.y + ICE.h);
  line(ctx, HOG_NEAR_X, ICE.y, HOG_NEAR_X, ICE.y + ICE.h);
  ctx.strokeStyle = 'rgba(18,38,63,.6)';
  ctx.lineWidth = 3;
  line(ctx, BACK_LINE_X, ICE.y, BACK_LINE_X, ICE.y + ICE.h);

  // Hack: the foothold the thrower pushes from.
  ctx.fillStyle = '#33475e';
  roundRect(ctx, HACK_X - 26, CENTRE_Y - 34, 12, 26, 4); ctx.fill();
  roundRect(ctx, HACK_X - 26, CENTRE_Y + 8, 12, 26, 4); ctx.fill();

  ctx.fillStyle = 'rgba(18,38,63,.5)';
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_FAR_X, ICE.y + 20);
  ctx.fillText('BACK LINE', BACK_LINE_X, ICE.y + 20);
  ctx.fillText('THE HOUSE', HOUSE.x, HOUSE.y + HOUSE.rings[0] + 24);
}

export function drawBrushTrails(ctx, stones) {
  for (const s of stones) {
    for (const t of s.trail) {
      ctx.globalAlpha = t.a * 0.55;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(t.x, t.y, 26, 9, Math.atan2(s.vy, s.vx), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawStone(ctx, s, highlight = false) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  // Shadow and granite body.
  ctx.fillStyle = 'rgba(18,38,63,.28)';
  ctx.beginPath(); ctx.ellipse(3, 5, STONE_R, STONE_R * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#c3cedd');
  body.addColorStop(0.55, team.granite);
  body.addColorStop(1, '#4c5a6e');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(18,38,63,.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 1, 0, Math.PI * 2); ctx.stroke();
  // Running band.
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 5, 0, Math.PI * 2); ctx.stroke();
  // Handle, rotated by the stone's spin.
  ctx.rotate(s.angle);
  ctx.fillStyle = team.dark;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.handle;
  roundRect(ctx, -11, -4.5, 22, 6, 3); ctx.fill();
  ctx.fillStyle = team.light;
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (highlight) {
    ctx.strokeStyle = 'rgba(255,196,0,.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 7, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// The broom the sweepers work with, shown at the brush point.
export function drawBroom(ctx, x, y, angle, active) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  line(ctx, 0, 0, -64, -30);
  ctx.fillStyle = active ? '#f2b705' : '#c9a227';
  roundRect(ctx, -8, -26, 16, 52, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,20,.7)';
  ctx.lineWidth = 1.4;
  for (let i = -20; i <= 20; i += 5) line(ctx, -8, i, 8, i + 3);
  ctx.restore();
}

export function drawAim(ctx, pts, team) {
  if (pts.length < 2) return;
  ctx.strokeStyle = TEAMS[team].handle;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 3;
  ctx.setLineDash([2, 9]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const end = pts[pts.length - 1];
  ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
}

// Top scoreboard: title, end, hammer, score, stones remaining.
export function drawHud(ctx, state) {
  ctx.fillStyle = '#0d1b2e';
  ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = '#f4f9fc';
  ctx.textAlign = 'left';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('Button & Broom', 36, 44);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#9fc3e0';
  ctx.fillText('a curling game of draws, takeouts and last-stone nerve', 38, 70);

  const { end, totalEnds, hammer, scores, thrown } = state;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4f9fc';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(`END ${Math.min(end, totalEnds)} / ${totalEnds}`, 640, 42);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#9fc3e0';
  ctx.fillText(hammer === 0 ? '🔨 hammer: YOU (last stone)' : '🔨 hammer: RIVAL (last stone)', 640, 68);

  TEAMS.forEach((team, i) => {
    const x = 880 + i * 190;
    ctx.fillStyle = team.handle;
    roundRect(ctx, x, 14, 168, 64, 10); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px Georgia, serif';
    ctx.fillText(team.name.toUpperCase(), x + 84, 38);
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(String(scores[i]), x + 84, 70);
    // Stones remaining as little granite dots.
    for (let k = 0; k < 8; k++) {
      ctx.globalAlpha = k < 8 - thrown[i] ? 1 : 0.25;
      ctx.fillStyle = '#e8f1f8';
      ctx.beginPath(); ctx.arc(x + 24 + k * 17, 88, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

// Bottom strip: the skip's call, instructions, and the weight meter.
export function drawFooter(ctx, state) {
  ctx.fillStyle = '#0d1b2e';
  ctx.fillRect(0, H - 62, W, 62);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4f9fc';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(state.message, 36, H - 24);

  if (state.phase === 'aim' || state.phase === 'power') {
    const x = 760, w = 440, y = H - 44;
    ctx.fillStyle = '#22384f';
    roundRect(ctx, x, y, w, 18, 9); ctx.fill();
    const frac = (state.power - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5aa2e8'); grad.addColorStop(0.55, '#f2b705'); grad.addColorStop(1, '#d7263d');
    ctx.fillStyle = grad;
    if (frac > 0.01) { roundRect(ctx, x, y, w * Math.min(1, frac), 18, 9); ctx.fill(); }
    ctx.font = '600 11px Georgia, serif';
    ctx.textAlign = 'center';
    for (const mark of WEIGHTS) {
      const mx = x + w * (mark.speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
      ctx.fillStyle = '#9fc3e0';
      ctx.fillText(mark.label, mx, y + 34);
      ctx.fillRect(mx - 1, y - 4, 2, 6);
    }
    ctx.fillStyle = '#f4f9fc';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(state.phase === 'aim' ? 'WEIGHT →' : 'RELEASE!', x - 14, y + 15);
  }
}

export function drawOverlay(ctx, title, lines, button) {
  ctx.fillStyle = 'rgba(9,20,36,.72)';
  ctx.fillRect(0, 0, W, H);
  const bw = 620, bh = 120 + lines.length * 30 + 84;
  const bx = (W - bw) / 2, by = (H - bh) / 2;
  ctx.fillStyle = '#f4f9fc';
  roundRect(ctx, bx, by, bw, bh, 16); ctx.fill();
  ctx.strokeStyle = '#1b6ac9';
  ctx.lineWidth = 4;
  roundRect(ctx, bx, by, bw, bh, 16); ctx.stroke();
  ctx.fillStyle = '#12263f';
  ctx.textAlign = 'center';
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText(title, W / 2, by + 62);
  ctx.font = '19px Georgia, serif';
  lines.forEach((text, i) => ctx.fillText(text, W / 2, by + 108 + i * 30));
  if (button) {
    ctx.fillStyle = '#d7263d';
    roundRect(ctx, W / 2 - 150, by + bh - 72, 300, 48, 24); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText(button, W / 2, by + bh - 41);
  }
  return { x: W / 2 - 150, y: by + bh - 72, w: 300, h: 48 };
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
