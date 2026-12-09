// Canvas rendering: deep-sea neon table, lit inserts, ramps, HUD panels, effects.
import { W, H, TABLE, BUMPERS, DROP_TARGETS, STANDUPS, ROLLOVERS, RAMPS, MISSIONS, fmt } from './config.js';
import { flipperTip, rampPoint } from './physics.js';

const INK = '#e8f6ff', DIM = '#8fb8d8', CYAN = '#22d3ee', PINK = '#f472b6', GOLD = '#fbbf24', GREEN = '#34d399', VIOLET = '#a78bfa';
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, size, color = INK, align = 'left', weight = 700, font = 'system-ui, sans-serif') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function glowText(ctx, s, x, y, size, color, align = 'center') {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 16;
  text(ctx, s, x, y, size, color, align, 900); ctx.restore();
}

function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#041a33'); g.addColorStop(0.55, '#03101f'); g.addColorStop(1, '#01040c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // light rays + bubbles + plankton
  ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = CYAN;
  for (let i = 0; i < 5; i++) { const x = 120 + i * 260 + Math.sin(t * 0.3 + i) * 18; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0); ctx.lineTo(x + 210, H); ctx.lineTo(x - 40, H); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  for (let i = 0; i < 70; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7 + t * (6 + (i % 5) * 3)) % H;
    ctx.fillStyle = i % 4 ? 'rgba(125,211,252,0.35)' : 'rgba(244,114,182,0.4)';
    ctx.beginPath(); ctx.arc(x, H - y, 1 + (i % 3), 0, 7); ctx.fill();
  }
  // seabed silhouettes
  ctx.fillStyle = '#02101f';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 26 - Math.abs(Math.sin(x * 0.011)) * 46);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
}

function panel(ctx, x, y, w, h, title, color = CYAN) {
  rr(ctx, x, y, w, h, 16);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(8,47,73,0.92)'); g.addColorStop(1, 'rgba(2,16,32,0.94)');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = color; ctx.globalAlpha = 0.75; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
  if (title) text(ctx, title, x + 18, y + 24, 15, color, 'left', 900);
}
function lamp(ctx, x, y, r, lit, color, label, labelSize = 15) {
  ctx.save();
  if (lit) { ctx.shadowColor = color; ctx.shadowBlur = 18; }
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
  g.addColorStop(0, lit ? '#ffffff' : '#33506b'); g.addColorStop(0.45, lit ? color : '#17334d'); g.addColorStop(1, lit ? color : '#0b2138');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = lit ? '#fff' : '#3d6486'; ctx.lineWidth = 2; ctx.stroke();
  if (label) text(ctx, label, x, y + 1, labelSize, lit ? '#04121f' : DIM, 'center', 900);
  ctx.restore();
}

function drawLeftHud(ctx, s) {
  panel(ctx, 22, 18, 288, 764, '', CYAN);
  glowText(ctx, 'NEON', 166, 58, 44, CYAN);
  glowText(ctx, 'ABYSS', 166, 102, 44, PINK);
  text(ctx, '★ PINBALL ★', 166, 134, 16, GOLD, 'center', 900);
  text(ctx, 'SCORE', 42, 172, 15, DIM, 'left', 900);
  glowText(ctx, fmt(s.score), 290, 204, s.score >= 10000000 ? 34 : 40, '#ffffff', 'right');
  text(ctx, 'HIGH  ' + fmt(Math.max(s.hi, s.score)), 290, 238, 17, GOLD, 'right', 800, 'ui-monospace, monospace');
  // ball / multiplier / balls remaining
  const rows = [['BALL', String(Math.min(s.ballNum, 3)) + ' / 3'], ['MULTIPLIER', '×' + s.multiplier], ['BALLS IN PLAY', String(s.balls.length)], ['EXTRA BALL', s.extraAwarded ? 'AWARDED' : 'AT 2,000,000']];
  rows.forEach(([k, v], i) => {
    const y = 282 + i * 38;
    text(ctx, k, 42, y, 15, DIM, 'left', 800);
    text(ctx, v, 290, y, 19, i === 1 && s.multiplier > 1 ? GREEN : INK, 'right', 900, 'ui-monospace, monospace');
  });
  if (s.ballSaveT > 0 && s.mode === 'play') {
    rr(ctx, 42, 438, 248, 34, 9); ctx.fillStyle = 'rgba(52,211,153,0.22)'; ctx.fill();
    ctx.strokeStyle = GREEN; ctx.stroke();
    text(ctx, '● BALL SAVE ' + Math.ceil(s.ballSaveT) + 's', 166, 455, 17, GREEN, 'center', 900);
  }
  if (s.multiball) {
    rr(ctx, 42, 438, 248, 34, 9); ctx.fillStyle = 'rgba(244,114,182,0.25)'; ctx.fill();
    ctx.strokeStyle = PINK; ctx.stroke();
    text(ctx, '◆ MULTIBALL ◆', 166, 455, 19, PINK, 'center', 900);
  }
  text(ctx, 'MISSION', 42, 500, 15, GOLD, 'left', 900);
  // wrap mission to two lines
  const words = MISSIONS[s.missionIdx].split(' '); let line = '', ly = 528;
  for (const w of words) { if ((line + ' ' + w).length > 26) { text(ctx, line, 42, ly, 17, INK, 'left', 800); ly += 24; line = w; } else line = line ? line + ' ' + w : w; }
  text(ctx, line, 42, ly, 17, INK, 'left', 800);
  text(ctx, 'CONTROLS', 42, 612, 15, DIM, 'left', 900);
  const ctl = ['Z / ←        LEFT FLIPPER', '/ / →        RIGHT FLIPPER', 'HOLD SPACE   LAUNCH', 'X            NUDGE', 'P PAUSE · M SOUND · R RESTART'];
  ctl.forEach((c, i) => text(ctx, c, 42, 640 + i * 26, 15, INK, 'left', 700, 'ui-monospace, monospace'));
  text(ctx, 'Mouse: click left / right side', 42, 764, 14, DIM, 'left', 600);
}

function drawRightHud(ctx, s) {
  panel(ctx, 970, 18, 288, 764, '', PINK);
  text(ctx, 'ABYSS LANES', 990, 48, 16, CYAN, 'left', 900);
  ROLLOVERS.forEach((r, i) => lamp(ctx, 1018 + i * 52, 92, 21, s.litLetters[i], CYAN, r.label, 18));
  text(ctx, 'Complete for multiplier +150,000', 990, 130, 14, DIM);
  text(ctx, 'RAMPS', 990, 168, 16, GREEN, 'left', 900);
  RAMPS.forEach((r, i) => {
    const y = 202 + i * 44, lit = s.rampsLit[i] || s.jackpotLit;
    lamp(ctx, 1012, y, 15, lit, s.jackpotLit ? GOLD : r.hue, s.jackpotLit ? 'J' : '▲', 14);
    text(ctx, r.name, 1040, y - 8, 17, INK, 'left', 900);
    text(ctx, s.jackpotLit ? 'JACKPOT 500,000' : '75,000 · ' + s.rampShots[i] + ' SHOT' + (s.rampShots[i] === 1 ? '' : 'S'), 1040, y + 14, 14, s.jackpotLit ? GOLD : DIM, 'left', 700, 'ui-monospace, monospace');
  });
  text(ctx, 'DEEP BANK', 990, 306, 16, VIOLET, 'left', 900);
  DROP_TARGETS.forEach((d, i) => lamp(ctx, 1018 + i * 52, 344, 20, !s.drops[i], VIOLET, d.label, 17));
  text(ctx, 'Bank ×' + s.banks + ' · clear for 100,000', 990, 380, 14, DIM);
  text(ctx, 'TIDE TARGETS', 990, 416, 16, GOLD, 'left', 900);
  STANDUPS.forEach((d, i) => lamp(ctx, 1018 + i * 52, 454, 20, s.standupsLit[i], GOLD, d.label, 17));
  text(ctx, 'Orbit 60,000 · Spinner 1,000/spin', 990, 490, 14, DIM);
  text(ctx, 'AWARDS', 990, 528, 16, PINK, 'left', 900);
  const awards = [['SKILL SHOT', '100,000'], ['JACKPOT', '500,000'], ['MULTIBALL', '3 BALLS'], ['EXTRA BALL', '2,000,000']];
  awards.forEach(([k, v], i) => {
    const y = 560 + i * 34;
    text(ctx, k, 990, y, 15, DIM, 'left', 800);
    text(ctx, v, 1238, y, 16, GOLD, 'right', 900, 'ui-monospace, monospace');
  });
  rr(ctx, 990, 706, 248, 56, 12); ctx.fillStyle = 'rgba(251,191,36,0.14)'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.stroke();
  text(ctx, 'CHASE 10,000,000', 1114, 726, 18, GOLD, 'center', 900);
  text(ctx, s.messageT > 0 ? s.message : 'Shoot the lit shots!', 1114, 748, 13, INK, 'center', 700);
}

function tablePath(ctx) {
  ctx.beginPath();
  ctx.moveTo(TABLE.left, 612);
  ctx.lineTo(TABLE.left, 236);
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (i / 24) * Math.PI;
    ctx.lineTo(640 + Math.cos(a) * 288, 236 - Math.sin(a) * 202);
  }
  ctx.lineTo(TABLE.right, 782); ctx.lineTo(TABLE.left, 782); ctx.closePath();
}
function drawTable(ctx, s) {
  // cabinet
  rr(ctx, TABLE.x - 8, TABLE.y - 6, TABLE.w + 16, TABLE.h + 14, 28);
  ctx.fillStyle = '#0a2a47'; ctx.fill(); ctx.strokeStyle = CYAN; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); tablePath(ctx); ctx.clip();
  const g = ctx.createRadialGradient(640, 300, 80, 640, 430, 620);
  g.addColorStop(0, '#0b3b63'); g.addColorStop(0.5, '#062544'); g.addColorStop(1, '#031426');
  ctx.fillStyle = g; ctx.fillRect(TABLE.x, 0, TABLE.w, H);
  // caustic rings + playfield art: giant anglerfish silhouette, coral, kelp
  ctx.strokeStyle = 'rgba(34,211,238,0.13)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(640, 430, 70 + i * 52 + Math.sin(s.time * 1.4 + i) * 4, 0, 7); ctx.stroke(); }
  ctx.fillStyle = 'rgba(2,20,38,0.34)';
  ctx.beginPath(); ctx.ellipse(640, 452, 150, 86, -0.12, 0, 7); ctx.fill(); // fish body shadow
  // compass-rose centre insert
  ctx.save(); ctx.translate(640, 452); ctx.strokeStyle = 'rgba(251,191,36,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); ctx.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); ctx.stroke(); }
  ctx.restore();
  text(ctx, 'ABYSS', 640, 452, 17, 'rgba(251,191,36,0.9)', 'center', 900);
  ctx.beginPath(); ctx.moveTo(772, 430); ctx.lineTo(852, 372); ctx.lineTo(848, 492); ctx.closePath(); ctx.fill(); // tail
  lamp(ctx, 560, 428, 13, true, GOLD, '', 1); // angler eye
  ctx.strokeStyle = 'rgba(251,191,36,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(548, 392); ctx.quadraticCurveTo(520, 322, 580, 300); ctx.stroke();
  lamp(ctx, 584, 298, 15, true, GOLD, '★', 15); // lure
  // kelp strands
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const [x, c] of [[386, 'rgba(52,211,153,0.5)'], [420, 'rgba(52,211,153,0.35)'], [884, 'rgba(52,211,153,0.4)']]) {
    ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, 700);
    ctx.bezierCurveTo(x - 26, 580, x + 30, 480, x - 8, 360); ctx.stroke();
  }
  // coral dots
  for (let i = 0; i < 26; i++) {
    const x = 380 + (i * 83) % 520, y = 560 + (i * 47) % 190;
    ctx.fillStyle = i % 3 ? 'rgba(244,114,182,0.35)' : 'rgba(251,191,36,0.35)';
    ctx.beginPath(); ctx.arc(x, y, 3 + (i % 4), 0, 7); ctx.fill();
  }
  // shooter lane
  ctx.fillStyle = 'rgba(251,191,36,0.10)'; ctx.fillRect(892, 180, 36, 562);
  ctx.strokeStyle = 'rgba(251,191,36,0.65)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(892, 742); ctx.lineTo(892, 252); ctx.lineTo(852, 176); ctx.stroke();
  text(ctx, 'LAUNCH', 910, 560, 13, GOLD, 'center', 900);
  ctx.save(); ctx.translate(910, 470); ctx.rotate(-Math.PI / 2); text(ctx, 'SKILL SHOT →', 0, 0, 14, GOLD, 'center', 900); ctx.restore();
  // rollover lanes
  ROLLOVERS.forEach((r, i) => {
    lamp(ctx, r.x, r.y, 24, s.litLetters[i], CYAN, r.label, 20);
    ctx.strokeStyle = 'rgba(34,211,238,0.45)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r.x - 26, r.y + 30); ctx.lineTo(r.x - 26, r.y + 62); ctx.moveTo(r.x + 26, r.y + 30); ctx.lineTo(r.x + 26, r.y + 62); ctx.stroke();
  });
  text(ctx, 'ORBIT 60,000', 640, 62, 16, CYAN, 'center', 900);
  // inserts: arrows to ramps / jackpot
  const arrow = (x, y, ang, color, label) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(17, 12); ctx.lineTo(6, 12); ctx.lineTo(6, 26); ctx.lineTo(-6, 26); ctx.lineTo(-6, 12); ctx.lineTo(-17, 12); ctx.closePath(); ctx.fill();
    ctx.restore(); if (label) text(ctx, label, x, y + 44, 13, color, 'center', 900);
  };
  arrow(448, 540, 0, s.jackpotLit ? GOLD : GREEN, s.jackpotLit ? 'JACKPOT' : 'RAMP 75K');
  arrow(812, 540, 0, s.jackpotLit ? GOLD : GOLD, s.jackpotLit ? 'JACKPOT' : 'RAMP 75K');
  arrow(640, 586, 0, PINK, s.multiball ? 'JACKPOT LIT' : 'LOCK');
  // lane inserts
  lamp(ctx, 392, 648, 17, s.laneLit[0], GREEN, '◀', 14);
  lamp(ctx, 462, 648, 17, true, CYAN, 'IN', 11);
  lamp(ctx, 798, 648, 17, true, CYAN, 'IN', 11);
  lamp(ctx, 868, 648, 17, s.laneLit[1], GREEN, '▶', 14);
  text(ctx, 'OUT', 392, 680, 12, DIM, 'center', 900); text(ctx, 'OUT', 868, 680, 12, DIM, 'center', 900);
  ctx.restore();
  // rails
  ctx.save(); tablePath(ctx); ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 5; ctx.shadowColor = CYAN; ctx.shadowBlur = 10; ctx.stroke(); ctx.restore();
}

function drawRamp(ctx, ramp, s, i) {
  const lit = s.rampsLit[i] || s.jackpotLit;
  const color = s.jackpotLit ? GOLD : ramp.hue;
  // supports
  ctx.strokeStyle = 'rgba(148,197,255,0.5)'; ctx.lineWidth = 5;
  for (const t of [0.18, 0.42, 0.66, 0.88]) { const p = rampPoint(ramp.points, t); ctx.beginPath(); ctx.moveTo(p.x, p.y + 12); ctx.lineTo(p.x, p.y + 44); ctx.stroke(); }
  // elevated track: wide translucent ribbon with neon edges + chevrons
  for (const [w, style] of [[26, 'rgba(10,60,90,0.72)'], [19, 'rgba(34,211,238,0.18)']]) {
    ctx.strokeStyle = style; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) { const p = rampPoint(ramp.points, k / 40); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    ctx.stroke();
  }
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.shadowColor = color; ctx.shadowBlur = lit ? 14 : 5;
  for (const off of [-11, 11]) {
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const p = rampPoint(ramp.points, k / 40), q = rampPoint(ramp.points, Math.min(1, k / 40 + 0.01));
      const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
      const x = p.x - (dy / len) * off, y = p.y + (dx / len) * off;
      k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  for (let k = 1; k < 8; k++) {
    const p = rampPoint(ramp.points, k / 8);
    text(ctx, '›', p.x, p.y, 24, lit ? '#fff' : color, 'center', 900);
  }
  // entry arch
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.shadowColor = color; ctx.shadowBlur = lit ? 16 : 6;
  ctx.beginPath(); ctx.arc(ramp.entry.x, ramp.entry.y, 30, Math.PI, 0); ctx.stroke(); ctx.restore();
  text(ctx, ramp.name, ramp.entry.x, ramp.entry.y - 46, 14, color, 'center', 900);
}

function drawFeatures(ctx, s) {
  // drop targets (left bank) + standups (right)
  DROP_TARGETS.forEach((d, i) => {
    const down = s.drops[i];
    rr(ctx, d.x - 17, d.y - 22, 34, 44, 7);
    ctx.fillStyle = down ? 'rgba(30,50,75,0.9)' : VIOLET; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, down ? '—' : d.label, d.x, d.y, 19, down ? DIM : '#160a2e', 'center', 900);
  });
  rr(ctx, 356, 304, 84, 22, 8); ctx.fillStyle = 'rgba(2,18,36,0.85)'; ctx.fill(); text(ctx, 'DEEP BANK', 398, 315, 12, VIOLET, 'center', 900);
  STANDUPS.forEach((d, i) => {
    const lit = s.standupsLit[i];
    rr(ctx, d.x - 17, d.y - 22, 34, 44, 7);
    ctx.fillStyle = lit ? GOLD : 'rgba(90,64,10,0.95)'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, d.label, d.x, d.y, 19, lit ? '#2a1a00' : GOLD, 'center', 900);
  });
  rr(ctx, 824, 304, 68, 22, 8); ctx.fillStyle = 'rgba(2,18,36,0.85)'; ctx.fill(); text(ctx, 'TIDE', 858, 315, 12, GOLD, 'center', 900);
  // spinner gate (left orbit)
  ctx.save(); ctx.translate(374, 300); ctx.rotate(s.spinnerAngle);
  ctx.fillStyle = CYAN; rr(ctx, -4, -26, 8, 52, 4); ctx.fill(); ctx.restore();
  text(ctx, 'SPINNER', 374, 258, 12, CYAN, 'center', 900);
  // slingshots
  for (const [pts, flash] of [[[[438,548],[508,604],[438,626]], s.slingFlash[0]], [[[814,548],[744,604],[814,626]], s.slingFlash[1]]]) {
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
    g.addColorStop(0, flash > 0 ? '#ffffff' : PINK); g.addColorStop(1, '#7c2d5e');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '2500', (pts[0][0] + pts[1][0] + pts[2][0]) / 3, (pts[0][1] + pts[1][1] + pts[2][1]) / 3, 14, '#fff', 'center', 900);
  }
  // lane guides
  ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [[404,560,494,702],[848,560,706,702],[352,612,452,700],[892,612,800,700]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // posts
  for (const [x, y] of [[640,330],[512,420],[768,420],[640,520]]) lamp(ctx, x, y, 10, true, CYAN, '', 1);
  // bumpers
  BUMPERS.forEach((b, i) => {
    const flash = s.bumperFlash[i] > 0;
    ctx.save();
    ctx.shadowColor = b.hue; ctx.shadowBlur = flash ? 34 : 16;
    const g = ctx.createRadialGradient(b.x - 12, b.y - 14, 4, b.x, b.y, b.r + 8);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, flash ? '#ffffff' : b.hue); g.addColorStop(1, '#0b2a4a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + (flash ? 5 : 0), 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 7, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 16, 0, 7); ctx.stroke();
    text(ctx, '★', b.x, b.y - 8, 26, '#04121f', 'center', 900);
    text(ctx, b.label, b.x, b.y + 15, 13, '#04121f', 'center', 900, 'ui-monospace, monospace');
    ctx.restore();
  });
  text(ctx, 'POP BUMPERS', 640, 312, 13, DIM, 'center', 900);
}

function drawFlippersAndBalls(ctx, s) {
  for (const f of s.flippers) {
    const tip = flipperTip(f);
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(f.pivot.x, f.pivot.y + 6); ctx.lineTo(tip.x, tip.y + 6); ctx.stroke();
    const g = ctx.createLinearGradient(f.pivot.x, f.pivot.y, tip.x, tip.y);
    g.addColorStop(0, '#f8fafc'); g.addColorStop(0.6, GOLD); g.addColorStop(1, '#f97316');
    ctx.strokeStyle = g; ctx.lineWidth = 26; ctx.shadowColor = GOLD; ctx.shadowBlur = f.pressed ? 18 : 6;
    ctx.beginPath(); ctx.moveTo(f.pivot.x, f.pivot.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = '#0f2c47'; ctx.beginPath(); ctx.arc(f.pivot.x, f.pivot.y, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  // drain label between flippers
  text(ctx, '▼ DRAIN ▼', 600, 772, 14, PINK, 'center', 900);
  // plunger
  const py = 742 + s.plunger * 26;
  ctx.fillStyle = '#e2e8f0'; rr(ctx, 900, py, 20, 34, 5); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(902, py + 40 + i * 7); ctx.lineTo(918, py + 44 + i * 7); ctx.stroke(); }
  if (s.mode === 'ready') {
    rr(ctx, 896, 596, 9, 104, 4); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
    rr(ctx, 896, 700 - 104 * s.plunger, 9, 104 * s.plunger, 4); ctx.fillStyle = s.plunger > 0.75 ? PINK : GOLD; ctx.fill();
  }
  // balls (trail + chrome sphere)
  for (const b of s.balls) {
    b.trail.forEach((p, i) => {
      ctx.fillStyle = `rgba(125,211,252,${0.05 + i * 0.03})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4 + i, 0, 7); ctx.fill();
    });
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(b.x + 4, b.y + 7, 11, 6, 0, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(b.x - 4, b.y - 5, 1, b.x, b.y, 13);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#cbd5e1'); g.addColorStop(0.8, '#64748b'); g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g; ctx.shadowColor = '#bae6fd'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(b.x - 4, b.y - 5, 3, 0, 7); ctx.fill();
    ctx.restore();
  }
}

function drawEffects(ctx, s) {
  for (const f of s.flashes) {
    ctx.save(); ctx.globalAlpha = Math.max(0, f.life); ctx.strokeStyle = f.color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r + (1 - f.life) * 46, 0, 7); ctx.stroke(); ctx.restore();
  }
  for (const p of s.particles) {
    ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.restore();
  }
  for (const p of s.popups) {
    ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 1.6);
    ctx.shadowColor = p.color; ctx.shadowBlur = 12;
    text(ctx, p.text, p.x, p.y, p.size, p.color, 'center', 900, 'ui-monospace, monospace');
    ctx.restore();
  }
  if (s.bannerT > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, s.bannerT);
    rr(ctx, 400, 352, 480, 86, 18); ctx.fillStyle = 'rgba(2,18,36,0.88)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
    glowText(ctx, s.banner, 640, 384, 36, GOLD);
    if (s.bannerSub) text(ctx, s.bannerSub, 640, 416, 17, INK, 'center', 800);
    ctx.restore();
  }
}

function drawOverlay(ctx, s) {
  if (s.mode === 'attract') {
    ctx.fillStyle = 'rgba(1,8,20,0.42)'; ctx.fillRect(TABLE.x, 0, TABLE.w, H);
    rr(ctx, 400, 250, 480, 300, 22); ctx.fillStyle = 'rgba(2,22,42,0.92)'; ctx.fill();
    ctx.strokeStyle = CYAN; ctx.lineWidth = 3; ctx.stroke();
    glowText(ctx, 'NEON ABYSS', 640, 306, 46, CYAN);
    text(ctx, 'Three balls. Two ramps. One jackpot.', 640, 350, 18, INK, 'center', 700);
    text(ctx, 'Light A-B-Y-S-S · drop the DEEP bank', 640, 386, 16, DIM, 'center', 700);
    text(ctx, 'start MULTIBALL · chase 10,000,000', 640, 412, 16, DIM, 'center', 700);
    const pulse = 0.75 + Math.sin(s.time * 4) * 0.25;
    ctx.save(); ctx.globalAlpha = pulse; glowText(ctx, 'PRESS ENTER OR CLICK', 640, 470, 24, GOLD); ctx.restore();
    text(ctx, 'Z / slash flip · hold Space to launch', 640, 508, 15, DIM, 'center', 700);
  }
  if (s.mode === 'gameover') {
    ctx.fillStyle = 'rgba(1,8,20,0.45)'; ctx.fillRect(TABLE.x, 0, TABLE.w, H);
    rr(ctx, 396, 196, 488, 392, 22); ctx.fillStyle = 'rgba(2,22,42,0.94)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
    glowText(ctx, 'GAME OVER', 640, 248, 44, PINK);
    text(ctx, 'FINAL SCORE', 640, 296, 15, DIM, 'center', 900);
    glowText(ctx, fmt(s.score), 640, 336, 42, '#ffffff');
    text(ctx, s.score >= s.hi && s.score > 0 ? '★ NEW HIGH SCORE ★' : 'HIGH  ' + fmt(s.hi), 640, 378, 18, GOLD, 'center', 900);
    const stats = [['RAMPS', s.rampShots[0] + s.rampShots[1]], ['BANKS CLEARED', s.banks], ['BEST MULTIPLIER', '×' + s.bestMultiplier], ['JACKPOTS', s.jackpots]];
    stats.forEach(([k, v], i) => {
      const y = 424 + i * 34;
      text(ctx, k, 470, y, 15, DIM, 'left', 800);
      text(ctx, String(v), 810, y, 17, INK, 'right', 900, 'ui-monospace, monospace');
    });
    glowText(ctx, 'ENTER — PLAY AGAIN', 640, 566, 22, GREEN);
  }
  if (s.paused) {
    rr(ctx, 500, 352, 280, 84, 16); ctx.fillStyle = 'rgba(2,22,42,0.92)'; ctx.fill();
    ctx.strokeStyle = CYAN; ctx.lineWidth = 3; ctx.stroke();
    glowText(ctx, 'PAUSED', 640, 394, 34, CYAN);
  }
  if (s.mode === 'ready' && !s.frozen) {
    text(ctx, 'HOLD SPACE — RELEASE TO LAUNCH', 640, 742, 16, GOLD, 'center', 900);
  }
}

export function draw(ctx, s) {
  drawBackground(ctx, s.time);
  drawLeftHud(ctx, s);
  drawRightHud(ctx, s);
  drawTable(ctx, s);
  RAMPS.forEach((r, i) => drawRamp(ctx, r, s, i));
  drawFeatures(ctx, s);
  drawFlippersAndBalls(ctx, s);
  drawEffects(ctx, s);
  drawOverlay(ctx, s);
}
