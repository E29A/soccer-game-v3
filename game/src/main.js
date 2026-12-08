// Canyon Cup main loop: human control, ball physics, goals, restarts,
// out-of-bounds rules (throw-in / corner / goal kick), clock and phases.
import { PITCH, GOAL_HALF, MATCH_SECONDS, PLAYER_R, BALL_R, TEAMS } from './config.js';
import { makeWorld, resetKickoff, clamp, dist } from './world.js';
import { updateAI } from './ai.js';
import { passBall, shootBall, tryTackle, goalkeeperSave } from './actions.js';
import { installInput, keys, mouse, pressed } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
installInput(canvas);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let world = makeWorld();
resetKickoff(world, 0);
if (shot) stageShot(world, shot);

function controlled() { return world.players[world.controlled]; }

function switchPlayer() {
  let best = null, bd = 1e9;
  for (const p of world.players) {
    if (p.team !== 0 || p.role === 'GK' || p.slot === world.controlled) continue;
    const d = dist(p, world.ball);
    if (d < bd) { bd = d; best = p; }
  }
  if (best) world.controlled = best.slot;
}

function humanControl(dt) {
  const p = controlled();
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  const sprint = keys.has('shift') && p.stamina > 0.05;
  const speed = (sprint ? 330 : 245) * (0.72 + p.stamina * 0.28);
  if (dx || dy) {
    const d = Math.hypot(dx, dy);
    p.vx = (dx / d) * speed; p.vy = (dy / d) * speed;
    p.face = Math.atan2(dy, dx);
    p.stamina = clamp(p.stamina - dt * (sprint ? 0.09 : 0.015), 0, 1);
  } else {
    p.vx *= 0.75; p.vy *= 0.75;
    p.stamina = clamp(p.stamina + dt * 0.02, 0, 1);
    if (world.ball.owner === p) p.face = Math.atan2(mouse.y - p.y, mouse.x - p.x);
  }
  const aim = { x: mouse.x, y: mouse.y };
  if (world.ball.owner === p) {
    if (pressed.has('click')) passBall(world, p, aim, false);
    if (pressed.has('e')) passBall(world, p, aim, true);
    if (keys.has(' ') || mouse.rightDown) {
      world.charging = true;
      world.charge = clamp(world.charge + dt * 1.5, 0, 1);
    } else if (world.charging) {
      shootBall(world, p, aim, world.charge);
      world.charging = false; world.charge = 0;
    }
  } else {
    world.charging = false; world.charge = 0;
    if (pressed.has('f') || pressed.has('click')) tryTackle(world, p);
    if (pressed.has('q') || pressed.has('tab')) switchPlayer();
  }
}

function goalScored(team) {
  world.score[team]++;
  world.phase = 'goal'; world.phaseT = 2.6;
  world.banner = 'GOAL!';
  world.bannerSub = `${TEAMS[team].name} score · EMBER ${world.score[0]} – ${world.score[1]} LAGOON`;
  world.momentum = clamp(world.momentum + (team === 0 ? 0.4 : -0.4), -1, 1);
  const colors = ['#ff7847', '#ffe14d', '#19c2b8', '#ffffff'];
  for (let i = 0; i < 110; i++)
    world.confetti.push({
      x: 200 + Math.random() * 880, y: 120 + Math.random() * 200,
      vx: Math.random() * 60 - 30, vy: 60 + Math.random() * 90, color: colors[i % 4],
    });
  sfx.goal(); sfx.whistle();
}

function restart(kind, team) {
  // Throw-in, corner or goal kick: give the ball to the right player in place.
  const b = world.ball;
  b.vx = 0; b.vy = 0;
  let taker;
  if (kind === 'goalkick') {
    taker = world.players[team * 6];
    b.x = taker.x + TEAMS[team].dir * 30; b.y = taker.y;
  } else {
    const mates = world.players.filter(p => p.team === team && p.role !== 'GK');
    taker = mates.sort((a, c) => dist(a, b) - dist(c, b))[0];
    taker.x = clamp(b.x, PITCH.x + 24, PITCH.x + PITCH.w - 24);
    taker.y = clamp(b.y, PITCH.y + 24, PITCH.y + PITCH.h - 24);
    b.x = taker.x; b.y = taker.y;
  }
  b.owner = taker; b.lastTouch = team; taker.kickCd = 0.6;
  if (team === 0 && taker.role !== 'GK') world.controlled = taker.slot;
  world.message = kind === 'throw' ? 'Throw-in' : kind === 'corner' ? 'Corner kick!' : 'Goal kick';
}

function ballPhysics(dt) {
  const b = world.ball;
  if (b.owner) {
    const o = b.owner;
    b.x = o.x + Math.cos(o.face) * (PLAYER_R + BALL_R - 2);
    b.y = o.y + Math.sin(o.face) * (PLAYER_R + BALL_R - 2);
    b.spin += Math.hypot(o.vx, o.vy) * dt * 0.05;
    return;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  const friction = Math.pow(0.32, dt);
  b.vx *= friction; b.vy *= friction;
  b.spin += Math.hypot(b.vx, b.vy) * dt * 0.06;
  const cy = PITCH.y + PITCH.h / 2;

  // Posts.
  for (const gx of [PITCH.x, PITCH.x + PITCH.w])
    for (const py of [cy - GOAL_HALF, cy + GOAL_HALF])
      if (Math.hypot(b.x - gx, b.y - py) < BALL_R + 3) {
        b.vx = -b.vx * 0.72; b.vy += (b.y < py ? -120 : 120);
        world.message = 'Off the post!'; sfx.post();
      }

  // Goals.
  if (b.x > PITCH.x + PITCH.w + 6 && Math.abs(b.y - cy) < GOAL_HALF) return goalScored(0);
  if (b.x < PITCH.x - 6 && Math.abs(b.y - cy) < GOAL_HALF) return goalScored(1);

  // Goalkeeper saves, then pickups.
  for (const gk of [world.players[0], world.players[6]])
    if (goalkeeperSave(world, gk)) return;
  const speed = Math.hypot(b.vx, b.vy);
  for (const p of world.players) {
    if (p.kickCd > 0 || dist(p, b) > PLAYER_R + BALL_R + 4) continue;
    if (speed > 700 && p.role !== 'GK') continue; // too hot to control
    b.owner = p; b.lastTouch = p.team; b.vx = 0; b.vy = 0;
    if (p.team === 0 && p.role !== 'GK') world.controlled = p.slot;
    return;
  }

  // Out of bounds.
  if (b.y < PITCH.y - 4 || b.y > PITCH.y + PITCH.h + 4) {
    b.y = clamp(b.y, PITCH.y + 6, PITCH.y + PITCH.h - 6);
    restart('throw', 1 - b.lastTouch);
  } else if (b.x < PITCH.x - 4) {
    restart(b.lastTouch === 0 ? 'corner' : 'goalkick', b.lastTouch === 0 ? 1 : 0);
    b.x = PITCH.x + 30;
  } else if (b.x > PITCH.x + PITCH.w + 4) {
    restart(b.lastTouch === 1 ? 'corner' : 'goalkick', b.lastTouch === 1 ? 0 : 1);
    b.x = PITCH.x + PITCH.w - 30;
  }
}

function step(dt) {
  if (pressed.has('p') && world.phase !== 'end')
    world.phase = world.phase === 'paused' ? 'play' : 'paused';
  if (pressed.has('r') && world.phase === 'end') {
    world = makeWorld(); resetKickoff(world, 0); sfx.whistle();
  }
  if (world.phase === 'paused' || shot) return;

  for (const c of world.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; }
  world.confetti = world.confetti.filter(c => c.y < 760);
  if (world.passLane) world.passLane.t -= dt;

  if (world.phase === 'goal') {
    world.phaseT -= dt;
    if (world.phaseT <= 0) {
      world.phase = 'play';
      resetKickoff(world, world.ball.lastTouch === 0 ? 1 : 0);
    }
    return;
  }
  if (world.phase !== 'play') return;

  world.clock += dt;
  world.momentum *= Math.pow(0.92, dt);
  if (world.clock >= MATCH_SECONDS) {
    world.phase = 'end';
    world.banner = world.score[0] > world.score[1] ? 'EMBER WIN'
      : world.score[1] > world.score[0] ? 'LAGOON WIN' : 'DRAW';
    world.bannerSub = `Full time · EMBER ${world.score[0]} – ${world.score[1]} LAGOON`;
    sfx.whistle();
    return;
  }
  humanControl(dt);
  updateAI(world, dt);
  for (const p of world.players) {
    p.x = clamp(p.x + p.vx * dt, PITCH.x - 10, PITCH.x + PITCH.w + 10);
    p.y = clamp(p.y + p.vy * dt, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  }
  ballPhysics(dt);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  draw(ctx, world, now / 1000);
  pressed.clear();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
