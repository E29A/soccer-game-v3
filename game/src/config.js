// Canyon Cup tuning: pitch geometry, team kits, match length, physics feel.
export const W = 1280, H = 800;
export const PITCH = { x: 90, y: 118, w: 1100, h: 560 };
export const GOAL_HALF = 62;               // half the goal mouth, px
export const MATCH_SECONDS = 180;          // 3 real minutes = 90 match minutes
export const PLAYER_R = 17, BALL_R = 9;
export const TEAMS = [
  { name: 'EMBER', short: 'EMB', kit: '#ff7847', trim: '#fff3e2', dark: '#8f2d12', dir: 1 },
  { name: 'LAGOON', short: 'LAG', kit: '#19c2b8', trim: '#062a33', dark: '#075e63', dir: -1 },
];
// 6v6 shape: goalkeeper, two defenders, two midfielders, one striker.
// homeX is measured from own goal (0) toward halfway (0.5).
export const FORMATION = [
  { role: 'GK', hx: 0.035, hy: 0.50, num: 1 },
  { role: 'DF', hx: 0.20, hy: 0.26, num: 4 },
  { role: 'DF', hx: 0.20, hy: 0.74, num: 5 },
  { role: 'MF', hx: 0.36, hy: 0.34, num: 8 },
  { role: 'MF', hx: 0.36, hy: 0.66, num: 10 },
  { role: 'ST', hx: 0.47, hy: 0.50, num: 9 },
];
export const CONTROLS_LINE =
  'WASD move · mouse aim · click pass · E through ball · hold Space shoot · Shift sprint · F tackle · Q switch · P pause';
