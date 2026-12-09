// NEON ABYSS pinball — game state, rules, input, modes, screenshot states.
// Rules: light A-B-Y-S-S for multiplier, both ramps open the lock, clear the
// DEEP bank for 3-ball multiball, ramps then pay a 500,000 jackpot.
import { BUMPERS, DROP_TARGETS, STANDUPS, ROLLOVERS, RAMPS, SCORE, SHOOTER_X, FLIPPERS, fmt } from './config.js';
import { buildWalls, makeBall, stepBall, stepFlipper, collideCircle, collideBalls, rampPoint } from './physics.js';
import { draw } from './render.js';
import { unlockAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const walls = buildWalls();
const params = new URLSearchParams(location.search);
const frozen = params.has('freeze');

const s = {
  mode: 'attract', paused: false, frozen, time: 0,
  score: 0, hi: Number(localStorage.getItem('neon-abyss-hi') || 0),
  ballNum: 1, multiplier: 1, bestMultiplier: 1, missionIdx: 0,
  balls: [], flippers: FLIPPERS.map((f) => ({ ...f, angle: f.rest, angVel: 0, pressed: false })),
  litLetters: [false, false, false, false, false],
  drops: [false, false, false], standupsLit: [false, false, false],
  rampsLit: [true, true], rampShots: [0, 0], banks: 0, jackpots: 0,
  laneLit: [false, false], multiball: false, jackpotLit: false, lockOpen: false,
  bumperFlash: [0, 0, 0], slingFlash: [0, 0], spinnerAngle: 0, spinnerCd: 0,
  particles: [], popups: [], flashes: [],
  plunger: 0, charging: false, ballSaveT: 0, extraAwarded: false,
  message: '', messageT: 0, banner: '', bannerSub: '', bannerT: 0,
  orbitCd: 0, skillArmed: false, nudgeCd: 0, drainT: 0,
};
function say(msg) { statusEl.textContent = msg; }
function banner(main, sub = '') { s.banner = main; s.bannerSub = sub; s.bannerT = 2.2; say(main + ' ' + sub); }
function message(m) { s.message = m; s.messageT = 3; }
function popup(x, y, text, color = '#fbbf24', size = 22) { s.popups.push({ x, y, text, color, size, life: 1.25 }); }
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 260;
    s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 2 + Math.random() * 3, color, life: 0.55 + Math.random() * 0.4 });
  }
  s.flashes.push({ x, y, r: 18, color, life: 0.5 });
}
function addScore(base, x, y, label) {
  const pts = base * s.multiplier;
  s.score += pts;
  if (x !== undefined) popup(x, y, (label ? label + ' ' : '+') + fmt(pts), pts >= 100000 ? '#fbbf24' : '#e8f6ff', pts >= 100000 ? 28 : 20);
  if (!s.extraAwarded && s.score >= 2000000) {
    s.extraAwarded = true; s.ballNum = Math.max(1, s.ballNum - 1);
    banner('EXTRA BALL', '2,000,000 reached'); sfx.jackpot();
  }
  return pts;
}
function resetTableLights() {
  s.litLetters = [false, false, false, false, false];
  s.drops = [false, false, false]; s.standupsLit = [false, false, false];
  s.rampsLit = [true, true]; s.laneLit = [false, false];
}
function newGame() {
  s.score = 0; s.ballNum = 1; s.multiplier = 1; s.bestMultiplier = 1; s.missionIdx = 0;
  s.rampShots = [0, 0]; s.banks = 0; s.jackpots = 0; s.extraAwarded = false;
  s.multiball = false; s.jackpotLit = false; s.lockOpen = false;
  resetTableLights(); serveBall();
  banner('BALL 1', 'Hold Space — release to launch');
}
function serveBall() {
  s.balls = [makeBall(SHOOTER_X, 724)];
  s.mode = 'ready'; s.plunger = 0; s.charging = false; s.skillArmed = true;
  s.ballSaveT = 15;
  say('Ball ' + s.ballNum + ' ready. Hold Space to launch.');
}
function launch() {
  const b = s.balls[0]; if (!b || s.mode !== 'ready') return;
  const power = 0.35 + s.plunger * 0.65;
  b.vy = -(980 + power * 780); b.vx = 0;
  s.mode = 'play'; s.charging = false; sfx.launch();
  message('Skill shot: light a lane on the plunge!');
}
function startMultiball() {
  if (s.multiball) return;
  s.multiball = true; s.jackpotLit = true; s.missionIdx = 3;
  s.balls.push(makeBall(SHOOTER_X, 724, 0, -1500));
  s.balls.push(makeBall(448, 640, 60, -520));
  banner('MULTIBALL!', 'Ramps pay the 500,000 jackpot');
  sfx.multiball(); burst(640, 400, '#f472b6', 42);
}
function onDrain(ball) {
  burst(ball.x, 760, '#f472b6', 14);
  if (s.balls.length >= 1) { message(s.balls.length + (s.balls.length === 1 ? ' ball left' : ' balls left in multiball')); return; }
  if (s.ballSaveT > 0 && s.mode === 'play') {
    banner('BALL SAVED', 'Shoot again'); sfx.rollover();
    setTimeout(() => { if (s.mode === 'play' && s.balls.length === 0) serveBall(); }, 500);
    return;
  }
  s.multiball = false; s.jackpotLit = false;
  sfx.drain();
  if (s.ballNum >= 3) {
    s.mode = 'gameover';
    if (s.score > s.hi) { s.hi = s.score; localStorage.setItem('neon-abyss-hi', String(s.hi)); }
    say('Game over. Final score ' + fmt(s.score));
  } else {
    s.ballNum++;
    s.multiplier = 1;
    banner('BALL ' + s.ballNum, 'Multiplier reset — light ABYSS');
    setTimeout(() => { if (s.balls.length === 0 && s.mode === 'play') serveBall(); }, 700);
  }
}
function checkMission() {
  if (s.missionIdx === 0 && s.multiplier > 1) s.missionIdx = 1;
  if (s.missionIdx === 1 && s.rampShots[0] > 0 && s.rampShots[1] > 0) { s.missionIdx = 2; s.lockOpen = true; message('Lock open — clear the DEEP bank!'); }
}
function hitRollover(i, ball) {
  if (s.litLetters[i]) return;
  s.litLetters[i] = true; sfx.rollover();
  addScore(SCORE.rollover, ROLLOVERS[i].x, ROLLOVERS[i].y + 44);
  burst(ROLLOVERS[i].x, ROLLOVERS[i].y, '#22d3ee', 10);
  if (s.skillArmed && s.ballSaveT > 12) { addScore(SCORE.skill, 640, 170, 'SKILL SHOT'); banner('SKILL SHOT', '+100,000 × multiplier'); s.skillArmed = false; }
  if (s.litLetters.every(Boolean)) {
    s.litLetters = [false, false, false, false, false];
    s.multiplier = Math.min(10, s.multiplier + 1);
    s.bestMultiplier = Math.max(s.bestMultiplier, s.multiplier);
    addScore(SCORE.abyss, 640, 170, 'ABYSS');
    banner('ABYSS COMPLETE', 'Multiplier ×' + s.multiplier);
    sfx.jackpot(); checkMission();
  }
}
function hitDrop(i) {
  if (s.drops[i]) return;
  s.drops[i] = true; sfx.target();
  addScore(SCORE.drop, DROP_TARGETS[i].x + 54, DROP_TARGETS[i].y);
  burst(DROP_TARGETS[i].x, DROP_TARGETS[i].y, '#a78bfa', 12);
  if (s.drops.every(Boolean)) {
    s.banks++;
    setTimeout(() => { s.drops = [false, false, false]; }, 1400); // bank resets after a beat
    addScore(SCORE.bank, 470, 404, 'BANK');
    banner('DEEP BANK CLEARED', s.lockOpen || s.banks >= 2 ? 'Multiball starting!' : 'Clear it again for multiball');
    if (s.lockOpen || s.banks >= 2) startMultiball();
  }
}
function hitStandup(i) {
  sfx.target();
  addScore(SCORE.standup, STANDUPS[i].x - 58, STANDUPS[i].y);
  burst(STANDUPS[i].x, STANDUPS[i].y, '#fbbf24', 12);
  s.standupsLit[i] = true;
  if (s.standupsLit.every(Boolean)) {
    s.standupsLit = [false, false, false];
    s.laneLit = [true, true];
    banner('TIDE COMPLETE', 'Outlanes lit — 50,000 each');
  }
}
function enterRamp(ball, i) {
  const ramp = RAMPS[i];
  ball.ramp = ramp; ball.rampT = 0; ball.vx = 0; ball.vy = 0;
  s.rampShots[i]++; sfx.ramp();
  if (s.jackpotLit) {
    s.jackpots++;
    addScore(SCORE.jackpot, 640, 300, 'JACKPOT');
    banner('JACKPOT!', ramp.name + ' pays 500,000 ×' + s.multiplier);
    sfx.jackpot(); burst(ramp.entry.x, ramp.entry.y, '#fbbf24', 36);
    s.jackpotLit = false; // one jackpot per multiball — earn the next one
  } else {
    addScore(SCORE.ramp, ramp.entry.x, ramp.entry.y - 66, ramp.name);
    burst(ramp.entry.x, ramp.entry.y, ramp.hue, 18);
  }
  checkMission();
}
function sensors(ball, dt) {
  if (ball.ramp) return;
  // top rollover lanes
  ROLLOVERS.forEach((r, i) => { if (Math.hypot(ball.x - r.x, ball.y - r.y) < 30) hitRollover(i, ball); });
  // drop + standup targets
  DROP_TARGETS.forEach((d, i) => { if (!s.drops[i] && ball.x > d.x + 6 && Math.hypot(ball.x - d.x, ball.y - d.y) < 27) { hitDrop(i); ball.vx = Math.abs(ball.vx) * 0.5 + 330; ball.vy -= 90; } });
  STANDUPS.forEach((d, i) => { if (ball.x < d.x - 6 && Math.hypot(ball.x - d.x, ball.y - d.y) < 27 && !ball['st' + i]) { ball['st' + i] = 1; setTimeout(() => ball['st' + i] = 0, 600); hitStandup(i); ball.vx = -Math.abs(ball.vx) * 0.6 - 190; } });
  // ramp entries: ball arriving upward into the arch is captured onto the track
  RAMPS.forEach((r, i) => {
    if (Math.hypot(ball.x - r.entry.x, ball.y - r.entry.y) < 30 && ball.vy < -30) enterRamp(ball, i);
  });
  // orbit: fast ball across the top
  if (ball.y < 96 && Math.abs(ball.vx) > 260 && s.orbitCd <= 0) {
    s.orbitCd = 2.5; addScore(SCORE.orbit, 640, 140, 'ORBIT'); sfx.rollover(); burst(ball.x, ball.y, '#22d3ee', 12);
  }
  // spinner in the left orbit lane
  if (Math.abs(ball.x - 374) < 22 && Math.abs(ball.y - 300) < 34 && s.spinnerCd <= 0) {
    s.spinnerCd = 0.12; s.spinnerAngle += 1.4;
    addScore(SCORE.spinner, 420, 300); sfx.target();
  }
  // lit outlanes
  if (ball.y > 620 && ball.x < 410 && s.laneLit[0]) { s.laneLit[0] = false; addScore(50000, 392, 600, 'OUTLANE'); }
  if (ball.y > 620 && ball.x > 838 && ball.x < 890 && s.laneLit[1]) { s.laneLit[1] = false; addScore(50000, 868, 600, 'OUTLANE'); }
}
function handleEvents(events) {
  for (const e of events) {
    if (e.kind === 'slingL' || e.kind === 'slingR') {
      s.slingFlash[e.kind === 'slingL' ? 0 : 1] = 0.18;
      addScore(SCORE.sling, e.x, e.y - 30); sfx.sling(); burst(e.x, e.y, '#f472b6', 8);
    } else if (e.kind === 'wall') sfx.wall();
    else if (e.kind === 'flipperHit') sfx.flipper();
  }
}
function update(dt) {
  s.time += dt;
  for (const k of ['messageT', 'bannerT', 'orbitCd', 'spinnerCd', 'nudgeCd']) s[k] = Math.max(0, s[k] - dt);
  if (s.mode === 'play' && s.ballSaveT > 0) s.ballSaveT -= dt;
  s.bumperFlash = s.bumperFlash.map((v) => Math.max(0, v - dt));
  s.slingFlash = s.slingFlash.map((v) => Math.max(0, v - dt));
  s.particles = s.particles.filter((p) => (p.life -= dt) > 0).map((p) => (p.x += p.vx * dt, p.y += p.vy * dt, p.vy += 420 * dt, p));
  s.popups = s.popups.filter((p) => (p.life -= dt) > 0).map((p) => (p.y -= 42 * dt, p));
  s.flashes = s.flashes.filter((f) => (f.life -= dt) > 0);
  if (s.charging && s.mode === 'ready') s.plunger = Math.min(1, s.plunger + dt * 0.85);
  for (const f of s.flippers) stepFlipper(f, dt);
  if (s.mode !== 'play' && s.mode !== 'ready') return;
  const sub = 5, sdt = dt / sub;
  for (let k = 0; k < sub; k++) {
    const events = [];
    for (const ball of s.balls) {
      if (ball.ramp) {
        ball.rampT += sdt / 0.95;
        const p = rampPoint(ball.ramp.points, ball.rampT);
        ball.x = p.x; ball.y = p.y;
        if (ball.rampT >= 1) { const ex = ball.ramp.exit; ball.ramp = null; ball.x = ex.x; ball.y = ex.y; ball.vx = 0; ball.vy = 260; }
        continue;
      }
      if (s.mode === 'ready') continue; // ball rests on the plunger
      stepBall(ball, sdt, walls, s.flippers, events);
      BUMPERS.forEach((b, i) => {
        if (collideCircle(ball, { ...b, r: b.r }, 0.9, 640, events, 'bumper')) {
          if (!ball['bp' + i]) {
            ball['bp' + i] = 1; setTimeout(() => ball['bp' + i] = 0, 180);
            s.bumperFlash[i] = 0.22; addScore(SCORE.bumper, b.x, b.y - 52); sfx.bumper(); burst(b.x, b.y, b.hue, 14);
          }
        }
      });
      sensors(ball, sdt);
    }
    for (let i = 0; i < s.balls.length; i++) for (let j = i + 1; j < s.balls.length; j++) collideBalls(s.balls[i], s.balls[j]);
    handleEvents(events);
  }
  for (const ball of s.balls) {
    // ball search: a ball that settles somewhere dead gets freed toward the flippers
    if (s.mode === 'play' && !ball.ramp && Math.hypot(ball.vx, ball.vy) < 26 && ball.x < 890) {
      ball.stillT = (ball.stillT || 0) + dt;
      if (ball.stillT > 2.2) { ball.stillT = 0; ball.vx += ball.x < 640 ? 190 : -190; ball.vy = -240; message('Ball search!'); }
    } else ball.stillT = 0;
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 7) ball.trail.shift();
  }
  const drained = s.balls.filter((b) => b.dead);
  if (drained.length) {
    s.balls = s.balls.filter((b) => !b.dead);
    drained.forEach(onDrain);
    if (s.balls.length === 1) { s.multiball = false; s.jackpotLit = false; }
  }
  // a weak plunge that falls back into the shooter lane can be relaunched
  if (s.mode === 'play' && s.balls.length === 1 && s.balls[0].x > 896 && s.balls[0].y > 690 && Math.abs(s.balls[0].vy) < 60) {
    s.balls[0].x = SHOOTER_X; s.balls[0].y = 724; s.balls[0].vx = 0; s.balls[0].vy = 0; s.mode = 'ready'; s.plunger = 0;
  }
}
// ---- input: keyboard + mouse ----
const LEFT_KEYS = ['KeyZ', 'ArrowLeft', 'ShiftLeft', 'KeyA'];
const RIGHT_KEYS = ['Slash', 'ArrowRight', 'ShiftRight', 'KeyD'];
function setFlipper(i, down) {
  const f = s.flippers[i];
  if (down && !f.pressed) { unlockAudio(); sfx.flipper(); }
  f.pressed = down;
}
addEventListener('keydown', (e) => {
  unlockAudio();
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (LEFT_KEYS.includes(e.code)) setFlipper(0, true);
  if (RIGHT_KEYS.includes(e.code)) setFlipper(1, true);
  if (e.code === 'Space' || e.code === 'ArrowDown') {
    if (s.mode === 'attract' || s.mode === 'gameover') newGame();
    else if (s.mode === 'ready') s.charging = true;
  }
  if (e.code === 'Enter' && (s.mode === 'attract' || s.mode === 'gameover')) newGame();
  if (e.code === 'KeyR') newGame();
  if (e.code === 'KeyP') s.paused = !s.paused;
  if (e.code === 'KeyM') message(toggleMute() ? 'Sound off' : 'Sound on');
  if (e.code === 'KeyX' && s.nudgeCd <= 0 && s.mode === 'play') {
    s.nudgeCd = 1.2;
    for (const b of s.balls) if (!b.ramp) b.vx += (Math.random() < 0.5 ? -1 : 1) * 130;
    message('Nudge!');
  }
});
addEventListener('keyup', (e) => {
  if (LEFT_KEYS.includes(e.code)) setFlipper(0, false);
  if (RIGHT_KEYS.includes(e.code)) setFlipper(1, false);
  if ((e.code === 'Space' || e.code === 'ArrowDown') && s.mode === 'ready' && s.charging) launch();
});
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1280;
  if (s.mode === 'attract' || s.mode === 'gameover') { newGame(); return; }
  if (s.mode === 'ready' && x > 820) { s.charging = true; return; }
  setFlipper(x < 640 ? 0 : 1, true);
});
addEventListener('pointerup', () => {
  setFlipper(0, false); setFlipper(1, false);
  if (s.mode === 'ready' && s.charging) launch();
});
// ---- screenshot states: real game state, posed for the camera (?shot=...&freeze) ----
function applyShot(name) {
  newGame();
  if (name === 'launch') {
    s.mode = 'ready'; s.plunger = 0.82; s.score = 0; s.bannerT = 0;
    s.litLetters = [true, true, false, false, false];
    message('Skill shot on the plunge!');
  } else if (name === 'ramp') {
    s.mode = 'play'; s.score = 1845000; s.multiplier = 5; s.bestMultiplier = 5; s.missionIdx = 2; s.ballNum = 2;
    s.litLetters = [true, true, true, true, false]; s.drops = [true, true, false];
    s.standupsLit = [true, true, false]; s.rampShots = [2, 1]; s.banks = 1;
    const b = makeBall(0, 0); b.ramp = RAMPS[1]; b.rampT = 0.5;
    const p = rampPoint(RAMPS[1].points, 0.5); b.x = p.x; b.y = p.y;
    s.balls = [b, makeBall(596, 640, 240, -420)];
    s.flippers[0].pressed = true; s.flippers[0].angle = s.flippers[0].up;
    s.bumperFlash = [0.2, 0, 0.15]; s.ballSaveT = 0;
    popup(640, 386, 'TIDE RAMP +375,000', '#fbbf24', 26);
    burst(740, 248, '#a78bfa', 18); burst(540, 248, '#22d3ee', 14);
    s.bannerT = 0; message('Tide ramp — 75,000 ×5');
  } else if (name === 'gameover') {
    s.mode = 'gameover'; s.score = 7425000; s.hi = 7425000; s.multiplier = 6; s.bestMultiplier = 8;
    s.rampShots = [5, 4]; s.banks = 3; s.jackpots = 2; s.ballNum = 3;
    s.litLetters = [true, true, true, false, true]; s.drops = [true, false, true];
    s.balls = [makeBall(640, 690, 0, 300)];
    s.bannerT = 0;
  } else { // cover: multiball jackpot moment
    s.mode = 'play'; s.score = 4820000; s.multiplier = 4; s.bestMultiplier = 4; s.missionIdx = 3; s.ballNum = 2;
    s.multiball = true; s.jackpotLit = true; s.lockOpen = true;
    s.litLetters = [true, true, true, true, true]; s.drops = [true, true, true];
    s.standupsLit = [true, true, true]; s.rampShots = [3, 2]; s.banks = 2; s.jackpots = 1;
    s.extraAwarded = true; s.ballSaveT = 0;
    const onRamp = makeBall(0, 0); onRamp.ramp = RAMPS[0]; onRamp.rampT = 0.5;
    const p = rampPoint(RAMPS[0].points, 0.5); onRamp.x = p.x; onRamp.y = p.y;
    s.balls = [makeBall(705, 368, 300, 260), makeBall(585, 612, -260, -380), onRamp];
    s.balls[0].trail = [{x:660,y:330},{x:682,y:348}];
    s.balls[1].trail = [{x:620,y:660},{x:604,y:638}];
    s.flippers[1].pressed = true; s.flippers[1].angle = s.flippers[1].up;
    s.bumperFlash = [0.2, 0.22, 0.18]; s.slingFlash = [0.15, 0];
    popup(640, 344, 'JACKPOT +2,000,000', '#fbbf24', 28);
    popup(540, 196, '+40,000', '#e8f6ff', 20);
    burst(640, 198, '#f472b6', 22); burst(540, 248, '#22d3ee', 16); burst(448, 478, '#34d399', 16);
    s.bannerT = 0; message('Jackpot lit on both ramps!');
  }
  s.messageT = Math.max(s.messageT, 2);
}
if (params.has('shot')) applyShot(params.get('shot'));
// test hook: lets a headless browser verify real play (launch, flippers, drain)
window.__pinball = { state: s, newGame, launch };
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!s.paused && !frozen) update(dt);
  else if (frozen) { s.time = 2.4; }
  draw(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
say('Neon Abyss pinball. Press Enter to play.');
