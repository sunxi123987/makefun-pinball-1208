// Ball physics: gravity, capsule-segment and circle colliders, flipper surface velocity.
import { BALL_R, GRAVITY, TABLE } from './config.js';

export function makeBall(x, y, vx = 0, vy = 0) {
  return { x, y, vx, vy, r: BALL_R, trail: [], ramp: null, rampT: 0, dead: false, spin: 0 };
}
const seg = (x1, y1, x2, y2, opts = {}) => ({ x1, y1, x2, y2, r: opts.r ?? 5, rest: opts.rest ?? 0.42, kind: opts.kind ?? 'wall', kick: opts.kick ?? 0 });

// Static table colliders: outer shell, shooter divider, lane guides, slingshots, posts.
export function buildWalls() {
  const walls = [];
  // Top arch (ellipse arc) + side walls
  let prev = null;
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (i / 24) * Math.PI;
    const p = { x: 640 + Math.cos(a) * 288, y: 236 - Math.sin(a) * 202 };
    if (prev) walls.push(seg(prev.x, prev.y, p.x, p.y, { r: 6, rest: 0.5 }));
    prev = p;
  }
  walls.push(seg(352, 236, 352, 612, { r: 6 }));
  walls.push(seg(928, 236, 928, 742, { r: 6 }));
  // Shooter lane divider + one-way top guide
  walls.push(seg(892, 742, 892, 252, { r: 5 }));
  walls.push(seg(892, 252, 852, 176, { r: 5, rest: 0.35 }));
  walls.push(seg(892, 742, 928, 742, { r: 5 }));
  // Apron slopes toward the drain
  walls.push(seg(352, 612, 452, 700, { r: 6 }));
  walls.push(seg(892, 612, 800, 700, { r: 6 }));
  // Inlane guides run right to the flipper pivots so the ball feeds onto the bat
  walls.push(seg(404, 560, 494, 702, { r: 4, rest: 0.3 }));
  walls.push(seg(848, 560, 706, 702, { r: 4, rest: 0.3 }));
  // Slingshot triangles (kicking faces face the flippers)
  walls.push(seg(438, 548, 508, 604, { r: 7, kind: 'slingL', kick: 430, rest: 0.2 }));
  walls.push(seg(438, 548, 438, 626, { r: 6 }));
  walls.push(seg(438, 626, 508, 604, { r: 6 }));
  walls.push(seg(814, 548, 744, 604, { r: 7, kind: 'slingR', kick: 430, rest: 0.2 }));
  walls.push(seg(814, 548, 814, 626, { r: 6 }));
  walls.push(seg(814, 626, 744, 604, { r: 6 }));
  // Ramp entry cheeks + orbit guides
  walls.push(seg(418, 528, 418, 470, { r: 4, rest: 0.3 }));
  walls.push(seg(478, 528, 478, 470, { r: 4, rest: 0.3 }));
  walls.push(seg(782, 528, 782, 470, { r: 4, rest: 0.3 }));
  walls.push(seg(842, 528, 842, 470, { r: 4, rest: 0.3 }));
  // Mid-field posts that keep shots honest
  walls.push(seg(640, 330, 640, 330, { r: 9, rest: 0.75, kind: 'post' }));
  walls.push(seg(512, 420, 512, 420, { r: 8, rest: 0.75, kind: 'post' }));
  walls.push(seg(768, 420, 768, 420, { r: 8, rest: 0.75, kind: 'post' }));
  walls.push(seg(640, 520, 640, 520, { r: 8, rest: 0.75, kind: 'post' }));
  return walls;
}

function collideSegment(ball, s, events) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((ball.x - s.x1) * dx + (ball.y - s.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
  let nx = ball.x - cx, ny = ball.y - cy;
  const dist = Math.hypot(nx, ny), min = ball.r + s.r;
  if (dist >= min || dist === 0) return;
  nx /= dist; ny /= dist;
  ball.x = cx + nx * min; ball.y = cy + ny * min;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + s.rest) * vn * nx;
    ball.vy -= (1 + s.rest) * vn * ny;
    // tangential friction
    ball.vx *= 0.985; ball.vy *= 0.985;
    if (s.kick && vn < -40) { ball.vx += nx * s.kick; ball.vy += ny * s.kick; events.push({ kind: s.kind, x: cx, y: cy }); }
    else if (vn < -260) events.push({ kind: 'wall', x: cx, y: cy });
  }
}

export function collideCircle(ball, c, rest, kick, events, kind) {
  let nx = ball.x - c.x, ny = ball.y - c.y;
  const dist = Math.hypot(nx, ny), min = ball.r + c.r;
  if (dist >= min || dist === 0) return false;
  nx /= dist; ny /= dist;
  ball.x = c.x + nx * min; ball.y = c.y + ny * min;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
  }
  if (kick) {
    const sp = Math.hypot(ball.vx, ball.vy);
    const target = Math.max(sp, kick);
    const cur = Math.hypot(ball.vx, ball.vy) || 1;
    ball.vx = (ball.vx / cur) * target + nx * 120;
    ball.vy = (ball.vy / cur) * target + ny * 120;
    events.push({ kind, x: c.x, y: c.y, ref: c });
  }
  return true;
}

// Flippers rotate toward their target angle; contact adds surface velocity so shots have power.
export function stepFlipper(f, dt) {
  const target = f.pressed ? f.up : f.rest;
  const speed = f.pressed ? 26 : 15; // rad/s — snap up, fall back
  const d = target - f.angle;
  const step = Math.max(-speed * dt, Math.min(speed * dt, d));
  f.angVel = dt > 0 ? step / dt : 0;
  f.angle += step;
}
export function flipperTip(f) {
  return { x: f.pivot.x + Math.cos(f.angle) * f.length, y: f.pivot.y + Math.sin(f.angle) * f.length };
}
function collideFlipper(ball, f, events) {
  const tip = flipperTip(f);
  const s = { x1: f.pivot.x, y1: f.pivot.y, x2: tip.x, y2: tip.y, r: 13, rest: 0.25, kind: 'flipper', kick: 0 };
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len2 = dx * dx + dy * dy;
  let t = ((ball.x - s.x1) * dx + (ball.y - s.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
  let nx = ball.x - cx, ny = ball.y - cy;
  const dist = Math.hypot(nx, ny), min = ball.r + s.r;
  if (dist >= min || dist === 0) return;
  nx /= dist; ny /= dist;
  ball.x = cx + nx * min; ball.y = cy + ny * min;
  // surface velocity at contact: omega x r
  const rx = cx - f.pivot.x, ry = cy - f.pivot.y;
  const svx = -f.angVel * ry, svy = f.angVel * rx;
  const rvx = ball.vx - svx, rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    ball.vx -= (1 + s.rest) * vn * nx;
    ball.vy -= (1 + s.rest) * vn * ny;
    if (Math.abs(f.angVel) > 4) events.push({ kind: 'flipperHit', x: cx, y: cy });
  }
  // resting ball rolls toward the tip (trapping / aiming feel)
  if (Math.abs(f.angVel) < 1 && ny < -0.4) { ball.vx += Math.cos(f.angle) * 26 * 0.016 * 60 * 0.016; }
}

export function stepBall(ball, dt, walls, flippers, events) {
  ball.vy += GRAVITY * dt;
  const sp = Math.hypot(ball.vx, ball.vy), MAX = 1750;
  if (sp > MAX) { ball.vx *= MAX / sp; ball.vy *= MAX / sp; }
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  ball.spin += ball.vx * dt * 0.02;
  for (const w of walls) collideSegment(ball, w, events);
  for (const f of flippers) collideFlipper(ball, f, events);
  if (ball.y > TABLE.bottom + 26) ball.dead = true;
}
export function collideBalls(a, b) {
  let nx = b.x - a.x, ny = b.y - a.y;
  const dist = Math.hypot(nx, ny), min = a.r + b.r;
  if (dist >= min || dist === 0) return;
  nx /= dist; ny /= dist;
  const push = (min - dist) / 2;
  a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) { a.vx += vn * nx; a.vy += vn * ny; b.vx -= vn * nx; b.vy -= vn * ny; }
}
// Catmull-Rom point along a ramp path, t in 0..1.
export function rampPoint(points, t) {
  const n = points.length - 1, f = Math.min(0.9999, Math.max(0, t)) * n, i = Math.floor(f), u = f - i;
  const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[Math.min(n, i + 1)], p3 = points[Math.min(n, i + 2)];
  const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return { x: cr(p0[0], p1[0], p2[0], p3[0]), y: cr(p0[1], p1[1], p2[1], p3[1]) };
}
