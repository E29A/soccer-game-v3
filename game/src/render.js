// All drawing: canyon sunset stadium, striped pitch, big numbered players
// with stamina arcs, scoreboard, momentum bar, banners and the full-time panel.
import { W, H, PITCH, GOAL_HALF, TEAMS, PLAYER_R, BALL_R, CONTROLS_LINE } from './config.js';
import { clamp, matchMinute } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawStadium(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2b1030'); sky.addColorStop(0.45, '#7a2340');
  sky.addColorStop(0.72, '#c94f30'); sky.addColorStop(1, '#3a1620');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Low sun and canyon silhouettes.
  const sun = ctx.createRadialGradient(640, 108, 8, 640, 108, 190);
  sun.addColorStop(0, 'rgba(255,214,140,0.95)'); sun.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = sun; ctx.fillRect(380, 0, 520, 300);
  ctx.fillStyle = '#ffd98c'; ctx.beginPath(); ctx.arc(640, 108, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a1a2e';
  ctx.beginPath(); ctx.moveTo(0, 118); ctx.lineTo(180, 58); ctx.lineTo(360, 96);
  ctx.lineTo(520, 66); ctx.lineTo(760, 92); ctx.lineTo(960, 54); ctx.lineTo(1140, 90);
  ctx.lineTo(1280, 64); ctx.lineTo(1280, 118); ctx.closePath(); ctx.fill();
  // Crowd banks top and bottom, bouncing dots.
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 90; i++) {
      const x = 24 + i * 14 + (row % 2) * 7;
      const bounce = Math.abs(Math.sin(t * 3 + i * 0.7 + row)) * 3;
      ctx.fillStyle = ['#ffb37a', '#ff7847', '#19c2b8', '#ffe9c9', '#c94f30'][(i + row * 2) % 5];
      ctx.beginPath(); ctx.arc(x, 92 + row * 9 - bounce, 3.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x, 742 + row * 10 - bounce, 3.4, 0, 7); ctx.fill();
    }
  // Ad boards.
  ctx.fillStyle = '#160a18'; ctx.fillRect(0, 700, W, 30);
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  const boards = ['CANYON CUP', 'EMBER v LAGOON', 'SUNSET DERBY', 'CANYON CUP', 'EMBER v LAGOON'];
  boards.forEach((s, i) => {
    ctx.fillStyle = i % 2 ? '#19c2b8' : '#ffb37a';
    ctx.fillText(s, 140 + i * 250, 721);
  });
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#1e7a4a' : '#239457';
    ctx.fillRect(x + (w / 12) * i, y, w / 12 + 1, h);
  }
  // Warm sunset wash so the pitch belongs in the canyon.
  const wash = ctx.createLinearGradient(0, y, 0, y + h);
  wash.addColorStop(0, 'rgba(255,150,80,0.16)'); wash.addColorStop(1, 'rgba(60,10,40,0.14)');
  ctx.fillStyle = wash; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 78, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 4, 0, 7); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? gx : gx - 150, y + h / 2 - 150, 150, 300);   // penalty box
    ctx.strokeRect(side === 0 ? gx : gx - 62, y + h / 2 - 82, 62, 164);     // six-yard box
    ctx.beginPath(); ctx.arc(gx + dir * 108, y + h / 2, 4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + dir * 150, y + h / 2, 62,
      side === 0 ? -0.95 : Math.PI - 0.95, side === 0 ? 0.95 : Math.PI + 0.95); ctx.stroke();
    // Goal frame and net.
    const nx = side === 0 ? gx - 34 : gx;
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fillRect(nx, y + h / 2 - GOAL_HALF, 34, GOAL_HALF * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(nx, y + h / 2 - GOAL_HALF + i * (GOAL_HALF / 2));
      ctx.lineTo(nx + 34, y + h / 2 - GOAL_HALF + i * (GOAL_HALF / 2)); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(gx, y + h / 2 - GOAL_HALF);
    ctx.lineTo(gx, y + h / 2 + GOAL_HALF); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  }
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    ctx.strokeStyle = '#ffd98c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + (cy === y ? -16 : 16)); ctx.stroke();
  }
}

function drawPlayer(ctx, p, world, t) {
  const team = TEAMS[p.team];
  const speed = Math.hypot(p.vx, p.vy);
  p.runPhase += speed * 0.012;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + PLAYER_R + 5, PLAYER_R, 6, 0, 0, 7); ctx.fill();
  // Legs in stride.
  ctx.strokeStyle = team.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const swing = Math.sin(p.runPhase + (s > 0 ? 0 : Math.PI)) * clamp(speed / 22, 0, 11);
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 8);
    ctx.lineTo(p.x + Math.cos(p.face) * swing + s * 6, p.y + PLAYER_R + 7); ctx.stroke();
  }
  // Kit body with sash.
  ctx.fillStyle = team.kit;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, 7); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, 7); ctx.clip();
  ctx.strokeStyle = team.trim; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(p.x - PLAYER_R, p.y + PLAYER_R * 0.55);
  ctx.lineTo(p.x + PLAYER_R, p.y - PLAYER_R * 0.55); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, 7); ctx.stroke();
  // Head.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(p.x + Math.cos(p.face) * 3, p.y - 3, 7.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a1608';
  ctx.beginPath(); ctx.arc(p.x + Math.cos(p.face) * 3, p.y - 6, 7.5, Math.PI, 7); ctx.fill();
  // Shirt number, clear of the sash.
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
  ctx.strokeText(String(p.num), p.x, p.y + 14);
  ctx.fillText(String(p.num), p.x, p.y + 14);
  // Stamina arc under the player.
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 6, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke();
  ctx.strokeStyle = p.stamina > 0.3 ? '#8dff6a' : '#ff5252';
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R + 6, Math.PI * 0.25, Math.PI * (0.25 + 0.5 * p.stamina));
  ctx.stroke();
  // Controlled marker.
  if (p.team === 0 && p.slot === world.controlled && world.phase === 'play') {
    ctx.fillStyle = '#ffe14d';
    const bob = Math.sin(t * 6) * 3;
    ctx.beginPath();
    ctx.moveTo(p.x - 9, p.y - PLAYER_R - 20 + bob);
    ctx.lineTo(p.x + 9, p.y - PLAYER_R - 20 + bob);
    ctx.lineTo(p.x, p.y - PLAYER_R - 9 + bob);
    ctx.closePath(); ctx.fill();
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + BALL_R + 3, BALL_R, 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff7847';
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 5, b.y + Math.sin(a) * 5, 2.6, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, 7); ctx.stroke();
}

function drawHud(ctx, world) {
  // Scoreboard.
  rr(ctx, 392, 14, 496, 62, 14);
  ctx.fillStyle = 'rgba(18,8,20,0.88)'; ctx.fill();
  ctx.strokeStyle = '#ffb37a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].kit; ctx.fillText('EMBER', 478, 38);
  ctx.fillStyle = TEAMS[1].kit; ctx.fillText('LAGOON', 802, 38);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.fillText(`${world.score[0]} – ${world.score[1]}`, 640, 62);
  ctx.font = 'bold 19px system-ui, sans-serif'; ctx.fillStyle = '#ffd98c';
  ctx.fillText(`${matchMinute(world)}'`, 640, 36);
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.fillStyle = '#ffe9c9';
  ctx.fillText('CANYON CUP', 150, 40);
  ctx.fillText(world.message || '', 1130, 40);
  // Momentum bar.
  rr(ctx, 440, 84, 400, 12, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  const mid = 640, half = 196;
  ctx.fillStyle = world.momentum >= 0 ? TEAMS[0].kit : TEAMS[1].kit;
  const wbar = Math.abs(world.momentum) * half;
  if (wbar > 2) ctx.fillRect(world.momentum >= 0 ? mid : mid - wbar, 86, wbar, 8);
  ctx.fillStyle = '#fff'; ctx.fillRect(mid - 1, 84, 2, 12);
  // Shot charge.
  if (world.charging) {
    const p = world.players[world.controlled];
    rr(ctx, p.x - 34, p.y - 58, 68, 10, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fill();
    ctx.fillStyle = world.charge > 0.8 ? '#ff5252' : '#ffe14d';
    ctx.fillRect(p.x - 32, p.y - 56, 64 * world.charge, 6);
  }
  ctx.font = '14px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,233,201,0.92)';
  ctx.fillText(CONTROLS_LINE, 640, 788);
}

export function draw(ctx, world, t) {
  drawStadium(ctx, t);
  drawPitch(ctx);
  if (world.passLane && world.passLane.t > 0) {
    const l = world.passLane;
    ctx.strokeStyle = l.team === 0 ? 'rgba(255,225,77,0.9)' : 'rgba(120,240,230,0.9)';
    ctx.lineWidth = 3; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(l.x2, l.y2, 10, 0, 7); ctx.stroke();
  }
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, world, t);
  drawBall(ctx, world);
  for (const c of world.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, 6, 9);
  }
  drawHud(ctx, world);

  if (world.phase === 'goal' || world.phase === 'end') {
    ctx.fillStyle = 'rgba(16,6,18,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillStyle = '#ffe14d';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 8;
    ctx.strokeText(world.banner, 640, 360);
    ctx.fillText(world.banner, 640, 360);
    ctx.font = 'bold 30px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(world.bannerSub, 640, 412);
  }
  if (world.phase === 'end') {
    const s = world.stats;
    const poss = s.possession[0] + s.possession[1] || 1;
    rr(ctx, 390, 450, 500, 196, 18);
    ctx.fillStyle = 'rgba(18,8,20,0.92)'; ctx.fill();
    ctx.strokeStyle = '#ffb37a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = 'bold 21px system-ui, sans-serif'; ctx.fillStyle = '#ffe9c9';
    const rows = [
      ['Shots', s.shots[0], s.shots[1]],
      ['Passes', s.passes[0], s.passes[1]],
      ['Possession', Math.round((s.possession[0] / poss) * 100) + '%',
        Math.round((s.possession[1] / poss) * 100) + '%'],
    ];
    rows.forEach((r, i) => {
      const y = 500 + i * 42;
      ctx.textAlign = 'right'; ctx.fillStyle = TEAMS[0].kit; ctx.fillText(String(r[1]), 560, y);
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.fillText(r[0], 640, y);
      ctx.textAlign = 'left'; ctx.fillStyle = TEAMS[1].kit; ctx.fillText(String(r[2]), 720, y);
    });
    ctx.textAlign = 'center'; ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#ffd98c'; ctx.fillText('Press R for a rematch', 640, 628);
  }
  if (world.phase === 'paused') {
    ctx.fillStyle = 'rgba(16,6,18,0.5)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff'; ctx.fillText('PAUSED', 640, 410);
  }
}
