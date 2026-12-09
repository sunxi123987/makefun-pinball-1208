// Table geometry and scoring constants for NEON ABYSS.
// Logical canvas is 1280x800: HUD panels flank a 620px-wide playfield.
export const W = 1280, H = 800;
export const TABLE = { x: 330, y: 14, w: 620, h: 772, left: 352, right: 928, top: 34, bottom: 782 };
export const SHOOTER_X = 910;
export const BALL_R = 11;
export const GRAVITY = 980;
export const FLIPPERS = [
  { side: 'left',  pivot: { x: 502, y: 716 }, length: 84, rest: 0.50, up: -0.58 },
  { side: 'right', pivot: { x: 698, y: 716 }, length: 84, rest: Math.PI - 0.50, up: Math.PI + 0.58 },
];
export const BUMPERS = [
  { x: 540, y: 248, r: 35, label: '10000', hue: '#22d3ee' },
  { x: 640, y: 198, r: 38, label: '10000', hue: '#f472b6' },
  { x: 740, y: 248, r: 35, label: '10000', hue: '#a78bfa' },
];
export const DROP_TARGETS = [
  { x: 398, y: 352, label: 'D' }, { x: 398, y: 404, label: 'E' }, { x: 398, y: 456, label: 'P' },
];
export const STANDUPS = [
  { x: 858, y: 348, label: 'T' }, { x: 858, y: 402, label: 'I' }, { x: 858, y: 456, label: 'D' },
];
export const ROLLOVERS = ['A', 'B', 'Y', 'S', 'S'].map((label, i) => ({ label, x: 472 + i * 84, y: 118 - Math.abs(i - 2) * -14 }));
export const RAMPS = [
  { id: 'left',  name: 'KELP RAMP',  entry: { x: 448, y: 478 }, points: [[448,478],[408,392],[392,286],[430,196],[520,150],[470,300],[438,520],[448,632]], exit: { x: 448, y: 640 }, hue: '#34d399' },
  { id: 'right', name: 'TIDE RAMP',  entry: { x: 812, y: 478 }, points: [[812,478],[852,392],[868,286],[830,196],[742,150],[792,300],[824,520],[812,632]], exit: { x: 812, y: 640 }, hue: '#fbbf24' },
];
export const SCORE = { bumper: 10000, sling: 2500, drop: 15000, bank: 100000, standup: 12000, rollover: 5000, abyss: 150000, ramp: 75000, orbit: 60000, spinner: 1000, jackpot: 500000, skill: 100000 };
export const MISSIONS = [
  'LIGHT A-B-Y-S-S FOR MULTIPLIER',
  'SHOOT BOTH RAMPS TO OPEN THE LOCK',
  'DROP THE DEEP BANK FOR MULTIBALL',
  'MULTIBALL: RAMPS PAY THE JACKPOT',
  'COMPLETE ABYSS AGAIN — CHASE 10,000,000',
];
export const fmt = (n) => Math.floor(n).toLocaleString('en-US');
