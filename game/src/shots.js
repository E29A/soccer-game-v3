// Deterministic screenshot scenes (?shot=cover|play|goal|end): each stages a
// readable match moment — attack with pass lane and shot charge on the cover,
// open play, a goal celebration, and the full-time panel.
import { PITCH } from './config.js';
import { resetKickoff } from './world.js';

function place(world, team, slot, x, y, face = 0) {
  const p = world.players[team * 6 + slot];
  p.x = x; p.y = y; p.face = face; p.vx = 0; p.vy = 0;
  return p;
}

export function stageShot(world, name) {
  resetKickoff(world, 0);
  world.score = [2, 1];
  world.stats = { shots: [7, 5], passes: [38, 31], possession: [96, 84] };
  const cy = PITCH.y + PITCH.h / 2;

  if (name === 'cover' || name === 'play') {
    world.clock = name === 'cover' ? 126 : 78; // 63' / 39'
    world.momentum = 0.55;
    // Ember attack down the right, striker on the ball at the box edge.
    place(world, 0, 0, PITCH.x + 40, cy);
    place(world, 0, 1, 420, 300); place(world, 0, 2, 420, 560);
    place(world, 0, 3, 640, 330, 0.2); place(world, 0, 4, 700, 540, -0.2);
    const st = place(world, 0, 5, 905, 430, 0.1);
    place(world, 1, 0, PITCH.x + PITCH.w - 42, cy - 18, Math.PI);
    place(world, 1, 1, 1010, 330, Math.PI); place(world, 1, 2, 1010, 540, Math.PI);
    place(world, 1, 3, 830, 300, Math.PI); place(world, 1, 4, 800, 560, Math.PI);
    place(world, 1, 5, 560, cy, Math.PI);
    world.ball.owner = st; world.ball.x = st.x + 24; world.ball.y = st.y + 8;
    world.controlled = 5;
    world.passLane = { x1: 700, y1: 540, x2: 905, y2: 430, t: 99, team: 0 };
    if (name === 'cover') { world.charging = true; world.charge = 0.62; }
    world.message = name === 'cover' ? 'Striker through!' : 'Ember pressing';
  } else if (name === 'goal') {
    world.clock = 150; world.score = [3, 1]; world.momentum = 0.85;
    place(world, 0, 5, 980, cy - 40); place(world, 0, 4, 900, cy + 90);
    place(world, 0, 3, 760, cy - 130);
    place(world, 1, 0, PITCH.x + PITCH.w - 60, cy + 55, Math.PI);
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w + 18; world.ball.y = cy - 30;
    world.phase = 'goal'; world.banner = 'GOAL!';
    world.bannerSub = 'EMBER 3 – 1 LAGOON · 75\'';
    const colors = ['#ff7847', '#ffe14d', '#19c2b8', '#ffffff'];
    for (let i = 0; i < 130; i++)
      world.confetti.push({
        x: 180 + (i * 37) % 920, y: 140 + (i * 53) % 420,
        vx: 0, vy: 40, color: colors[i % 4],
      });
  } else if (name === 'end') {
    world.clock = 180; world.score = [3, 1];
    world.phase = 'end'; world.banner = 'EMBER WIN';
    world.bannerSub = 'Full time · EMBER 3 – 1 LAGOON';
  }
  return world;
}
