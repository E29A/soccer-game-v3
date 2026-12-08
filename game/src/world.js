// Match state: players, ball, clock, score, stats, restarts.
import { PITCH, FORMATION, MATCH_SECONDS } from './config.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function homePos(team, slot) {
  const f = FORMATION[slot];
  const fx = team === 0 ? f.hx : 1 - f.hx;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + f.hy * PITCH.h };
}

export function makeWorld() {
  const players = [];
  for (let team = 0; team < 2; team++)
    for (let slot = 0; slot < 6; slot++) {
      const h = homePos(team, slot);
      players.push({
        team, slot, role: FORMATION[slot].role, num: FORMATION[slot].num,
        x: h.x, y: h.y, vx: 0, vy: 0, face: team === 0 ? 0 : Math.PI,
        stamina: 1, tackleCd: 0, kickCd: 0, runPhase: slot * 1.7,
      });
    }
  return {
    players,
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, owner: null, lastTouch: 0, spin: 0 },
    score: [0, 0], clock: 0, phase: 'play', phaseT: 0,
    controlled: 5, charge: 0, charging: false,
    stats: { shots: [0, 0], passes: [0, 0], possession: [0, 0] },
    banner: '', bannerSub: '', confetti: [], message: 'Kick off!',
    passLane: null, momentum: 0,
  };
}

export function resetKickoff(world, concedingTeam) {
  for (const p of world.players) {
    const h = homePos(p.team, p.slot);
    p.x = h.x; p.y = h.y; p.vx = 0; p.vy = 0;
  }
  const st = world.players[concedingTeam * 6 + 5];
  st.x = PITCH.x + PITCH.w / 2 - (concedingTeam === 0 ? 26 : -26);
  st.y = PITCH.y + PITCH.h / 2;
  world.ball.x = PITCH.x + PITCH.w / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.ball.vx = 0; world.ball.vy = 0;
  world.ball.owner = st; world.ball.lastTouch = concedingTeam;
  world.controlled = 5; world.charge = 0; world.charging = false;
}

export function matchMinute(world) {
  return Math.min(90, Math.floor((world.clock / MATCH_SECONDS) * 90));
}
