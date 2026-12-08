// Ball actions: leading pass, through ball, charged shot, tackle, goalkeeper save.
import { PITCH, GOAL_HALF, TEAMS } from './config.js';
import { clamp, dist } from './world.js';
import { sfx } from './audio.js';

export function goalMouth(teamAttacking) {
  // Goal the given team attacks.
  return {
    x: teamAttacking === 0 ? PITCH.x + PITCH.w : PITCH.x,
    y: PITCH.y + PITCH.h / 2,
  };
}

export function bestReceiver(world, passer, aim, through) {
  let best = null, bestScore = -1e9;
  for (const p of world.players) {
    if (p.team !== passer.team || p === passer || p.role === 'GK') continue;
    const toAim = Math.hypot(p.x - aim.x, p.y - aim.y);
    const forward = (p.x - passer.x) * TEAMS[passer.team].dir;
    const score = -toAim + (through ? forward * 0.9 : forward * 0.25);
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

export function passBall(world, passer, aim, through = false) {
  const mate = bestReceiver(world, passer, aim, through);
  if (!mate) return;
  const lead = through ? 0.55 : 0.28;
  const tx = mate.x + mate.vx * lead + (through ? TEAMS[passer.team].dir * 90 : 0);
  const ty = mate.y + mate.vy * lead;
  const d = Math.hypot(tx - world.ball.x, ty - world.ball.y);
  const speed = clamp(300 + d * 1.15, 340, 780) * (passer.stamina < 0.25 ? 0.8 : 1);
  world.ball.vx = ((tx - world.ball.x) / (d || 1)) * speed;
  world.ball.vy = ((ty - world.ball.y) / (d || 1)) * speed;
  world.ball.owner = null; world.ball.lastTouch = passer.team;
  passer.kickCd = 0.35;
  world.stats.passes[passer.team]++;
  world.passLane = { x1: world.ball.x, y1: world.ball.y, x2: tx, y2: ty, t: 0.7, team: passer.team };
  sfx.kick(0.35);
}

export function shootBall(world, shooter, aim, charge) {
  const goal = goalMouth(shooter.team);
  const ty = clamp(aim.y, goal.y - GOAL_HALF + 8, goal.y + GOAL_HALF - 8);
  const tx = goal.x + TEAMS[shooter.team].dir * 30;
  const d = Math.hypot(tx - world.ball.x, ty - world.ball.y);
  const weak = shooter.stamina < 0.25 ? 0.75 : 1;
  const speed = (620 + charge * 620) * weak;
  world.ball.vx = ((tx - world.ball.x) / d) * speed;
  world.ball.vy = ((ty - world.ball.y) / d) * speed;
  world.ball.owner = null; world.ball.lastTouch = shooter.team;
  shooter.kickCd = 0.4;
  world.stats.shots[shooter.team]++;
  world.momentum = clamp(world.momentum + (shooter.team === 0 ? 0.25 : -0.25), -1, 1);
  sfx.kick(0.4 + charge * 0.6);
}

export function tryTackle(world, tackler) {
  if (tackler.tackleCd > 0) return false;
  tackler.tackleCd = 0.9;
  tackler.stamina = clamp(tackler.stamina - 0.05, 0, 1);
  const owner = world.ball.owner;
  sfx.tackle();
  if (owner && owner.team !== tackler.team && dist(tackler, owner) < 46) {
    world.ball.owner = tackler; world.ball.lastTouch = tackler.team;
    owner.kickCd = 0.5;
    world.message = 'Tackle won!';
    return true;
  }
  return false;
}

export function goalkeeperSave(world, gk) {
  const b = world.ball;
  if (b.owner || Math.hypot(b.vx, b.vy) < 260) return false;
  if (dist(gk, b) > 52) return false;
  // Parry wide of the post, away from goal centre.
  const side = b.y < PITCH.y + PITCH.h / 2 ? -1 : 1;
  b.vx = -b.vx * 0.35 + (gk.team === 0 ? 260 : -260);
  b.vy = side * 380;
  b.lastTouch = gk.team;
  world.message = 'Saved by the keeper!';
  sfx.kick(0.7);
  return true;
}
