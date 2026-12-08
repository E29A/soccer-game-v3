// Team AI: formation shift with the ball, two-man press, support runs,
// goalkeeper angle play, and simple on-ball decisions for the opponents.
import { PITCH, TEAMS } from './config.js';
import { clamp, dist, homePos } from './world.js';
import { passBall, shootBall, tryTackle, goalMouth } from './actions.js';

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const s = Math.min(speed, d * 4);
  p.vx = (dx / d) * s; p.vy = (dy / d) * s;
  p.face = Math.atan2(dy, dx);
}

export function updateAI(world, dt, humanTeam = 0) {
  const b = world.ball;
  const ownerTeam = b.owner ? b.owner.team : -1;
  if (ownerTeam >= 0) world.stats.possession[ownerTeam] += dt;

  // Pressers: two nearest outfielders of the defending team hunt the ball.
  const pressers = new Set();
  if (b.owner) {
    const defs = world.players
      .filter(p => p.team !== ownerTeam && p.role !== 'GK')
      .sort((a, c) => dist(a, b) - dist(c, b));
    if (defs[0]) pressers.add(defs[0]);
    if (defs[1]) pressers.add(defs[1]);
  }

  for (const p of world.players) {
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.kickCd = Math.max(0, p.kickCd - dt);
    const isHuman = p.team === humanTeam && p.slot === world.controlled;
    if (isHuman) continue;
    const staminaSpeed = 0.72 + p.stamina * 0.28;

    if (p.role === 'GK') {
      const gx = p.team === 0 ? PITCH.x + 34 : PITCH.x + PITCH.w - 34;
      const gy = clamp(PITCH.y + PITCH.h / 2 + (b.y - (PITCH.y + PITCH.h / 2)) * 0.45,
        PITCH.y + PITCH.h / 2 - 95, PITCH.y + PITCH.h / 2 + 95);
      const comeOut = Math.abs(b.x - gx) < 190 && (!b.owner || b.owner.team !== p.team);
      moveToward(p, comeOut ? gx + (b.x - gx) * 0.35 : gx, gy, 240 * staminaSpeed, dt);
      if (b.owner === p) {
        p.kickCd -= dt;
        if (p.kickCd <= -0.8) passBall(world, p, { x: PITCH.x + PITCH.w / 2, y: b.y }, false);
      }
      continue;
    }

    if (b.owner === p) {
      // Opponent (or uncontrolled teammate) dribbles toward goal, passes under pressure.
      const goal = goalMouth(p.team);
      const nearestFoe = Math.min(...world.players.filter(q => q.team !== p.team).map(q => dist(q, p)));
      const goalDist = Math.abs(goal.x - p.x);
      p.decideT = (p.decideT || 0) - dt;
      if (goalDist < 300 && p.decideT <= 0) {
        shootBall(world, p, { x: goal.x, y: goal.y + (Math.random() * 70 - 35) }, 0.55 + Math.random() * 0.35);
        p.decideT = 1.2;
      } else if (nearestFoe < 85 && p.decideT <= 0) {
        passBall(world, p, { x: p.x + TEAMS[p.team].dir * 220, y: p.y + (Math.random() * 160 - 80) }, Math.random() < 0.3);
        p.decideT = 0.9;
      } else {
        moveToward(p, goal.x, goal.y + Math.sin(world.clock * 1.3 + p.slot) * 90, 215 * staminaSpeed, dt);
      }
      continue;
    }

    if (pressers.has(p)) {
      moveToward(p, b.x, b.y, 265 * staminaSpeed, dt);
      p.stamina = clamp(p.stamina - dt * 0.035, 0, 1);
      if (p.team !== humanTeam && dist(p, b) < 44) tryTackle(world, p);
      continue;
    }

    // Formation home, shifted toward the ball; attackers make support runs.
    const home = homePos(p.team, p.slot);
    const shiftX = (b.x - (PITCH.x + PITCH.w / 2)) * 0.28;
    const shiftY = (b.y - (PITCH.y + PITCH.h / 2)) * 0.18;
    let tx = home.x + shiftX, ty = home.y + shiftY;
    if (ownerTeam === p.team && p.role !== 'DF') {
      tx += TEAMS[p.team].dir * 130;
      ty += (p.slot % 2 ? 60 : -60);
    }
    moveToward(p, clamp(tx, PITCH.x + 20, PITCH.x + PITCH.w - 20),
      clamp(ty, PITCH.y + 20, PITCH.y + PITCH.h - 20), 205 * staminaSpeed, dt);
    p.stamina = clamp(p.stamina + dt * 0.012, 0, 1);
  }
}
