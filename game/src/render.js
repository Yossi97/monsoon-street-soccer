// Rendering: the whole look of the game on one canvas — wet monsoon pitch under
// floodlights, floodlit crowd stands that react to goals, the scoreboard HUD,
// the ball with its trail, and the goal / full-time banners.
import { PITCH, TEAMS, formatMatchClock, MATCH_DURATION_SECONDS } from './world.js';
import { BALL_RADIUS } from './ball.js';

const CROWD_COLOURS = ['#ffd23e', '#ff5a2a', '#19c8ff', '#ffffff', '#ff8fb0', '#7dff9a', '#ffb347'];

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawCrowdStand(ctx, state, y, height, time) {
  ctx.fillStyle = '#101c26';
  ctx.fillRect(0, y, 1280, height);
  ctx.fillStyle = '#1b2f3d';
  ctx.fillRect(0, y + height - 8, 1280, 8);
  const excitement = state.crowdExcitement;
  const rows = 2;
  for (let row = 0; row < rows; row += 1) {
    for (let i = 0; i < 96; i += 1) {
      const x = 14 + i * 13.2;
      const jump = excitement > 0.6 ? Math.abs(Math.sin(time * 9 + i * 0.7)) * 10 * excitement : 0;
      const cy = y + 14 + row * 18 - jump;
      ctx.fillStyle = CROWD_COLOURS[(i * 7 + row * 3) % CROWD_COLOURS.length];
      ctx.beginPath();
      ctx.arc(x, cy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      // Raised arms when the crowd erupts.
      if (excitement > 0.6) {
        ctx.strokeStyle = CROWD_COLOURS[(i * 7 + row * 3) % CROWD_COLOURS.length];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 4, cy + 2);
        ctx.lineTo(x - 8, cy - 8);
        ctx.moveTo(x + 4, cy + 2);
        ctx.lineTo(x + 8, cy - 8);
        ctx.stroke();
      }
    }
  }
}

function drawPitch(ctx, state) {
  // Wet asphalt: dark blue-grey with a lighter centre sheen.
  const gradient = ctx.createLinearGradient(0, PITCH.top, 0, PITCH.bottom);
  gradient.addColorStop(0, '#22333d');
  gradient.addColorStop(0.5, '#2c424e');
  gradient.addColorStop(1, '#1d2c35');
  ctx.fillStyle = gradient;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Mow stripes across the wet pitch.
  for (let i = 0; i < 8; i += 1) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fillRect(PITCH.left + i * 145, PITCH.top, 145, PITCH.bottom - PITCH.top);
  }
  // Puddles catching the floodlights.
  ctx.fillStyle = 'rgba(180,220,255,0.14)';
  const puddles = [
    [300, 250, 90, 14],
    [820, 520, 120, 16],
    [560, 180, 70, 11],
    [1020, 300, 80, 12],
    [180, 540, 95, 13],
  ];
  for (const [x, y, w, h] of puddles) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floodlight cones from the top corners.
  const glow = ctx.createRadialGradient(120, 130, 10, 120, 130, 420);
  glow.addColorStop(0, 'rgba(255,240,180,0.20)');
  glow.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(PITCH.left, PITCH.top, 500, 400);
  const glow2 = ctx.createRadialGradient(1160, 130, 10, 1160, 130, 420);
  glow2.addColorStop(0, 'rgba(255,240,180,0.20)');
  glow2.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(780, PITCH.top, 440, 400);

  // White pitch markings.
  ctx.strokeStyle = '#f2f7f7';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(640, PITCH.top);
  ctx.lineTo(640, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 391, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f2f7f7';
  ctx.beginPath();
  ctx.arc(640, 391, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(PITCH.left, 232, 150, 318);
  ctx.strokeRect(PITCH.right - 150, 232, 150, 318);
  ctx.strokeRect(PITCH.left, 300, 58, 182);
  ctx.strokeRect(PITCH.right - 58, 300, 58, 182);
  // Corner arcs.
  ctx.beginPath();
  ctx.arc(PITCH.left, PITCH.top, 22, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.right, PITCH.top, 22, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.left, PITCH.bottom, 22, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.right, PITCH.bottom, 22, Math.PI, Math.PI * 1.5);
  ctx.stroke();
}

function drawGoals(ctx) {
  // Left goal (PETIR defends) and right goal (API defends): white frames, net mesh.
  for (const side of ['left', 'right']) {
    const x = side === 'left' ? PITCH.left - PITCH.goalDepth : PITCH.right;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x, PITCH.goalTop, PITCH.goalDepth, PITCH.goalBottom - PITCH.goalTop);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, PITCH.goalTop, PITCH.goalDepth, PITCH.goalBottom - PITCH.goalTop);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let gy = PITCH.goalTop + 15; gy < PITCH.goalBottom; gy += 15) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + PITCH.goalDepth, gy);
      ctx.stroke();
    }
    for (let gx = x + 10; gx < x + PITCH.goalDepth; gx += 10) {
      ctx.beginPath();
      ctx.moveTo(gx, PITCH.goalTop);
      ctx.lineTo(gx, PITCH.goalBottom);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, state, player, time) {
  const team = TEAMS[player.team];
  const jumping = player.celebrate > 0 ? Math.abs(Math.sin(time * 8 + player.number)) * 10 : 0;
  const x = player.x;
  const y = player.y - jumping;
  // Wet shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 12, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring and arrow.
  const isControlled = state.players[state.controlledIndex] === player && state.phase !== 'fulltime';
  if (isControlled) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(x, y - 32);
    ctx.lineTo(x - 7, y - 22);
    ctx.lineTo(x + 7, y - 22);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit-coloured circle with trim ring, number, and head.
  ctx.fillStyle = team.colour;
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#10202a';
  ctx.beginPath();
  ctx.arc(x, y - 5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), x, y + 6);
  // Celebrating arms.
  if (player.celebrate > 0) {
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 4);
    ctx.lineTo(x - 20, y - 18);
    ctx.moveTo(x + 12, y - 4);
    ctx.lineTo(x + 20, y - 18);
    ctx.stroke();
  }
  // Stamina bar above the controlled player.
  if (isControlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 20, y - 48, 40, 6);
    ctx.fillStyle = player.stamina > 30 ? '#7dff9a' : '#ff5a2a';
    ctx.fillRect(x - 19, y - 47, 38 * (player.stamina / 100), 4);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('STAMINA', x, y - 54);
  }
}

function drawBall(ctx, state) {
  const ball = state.ball;
  // Trail: fading white dashes behind a fast ball, so speed reads at a glance.
  for (let i = 0; i < ball.trail.length; i += 1) {
    const point = ball.trail[i];
    const alpha = Math.max(0, 0.5 * (1 - point.age / 0.45));
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 5 + i * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  const lift = ball.z * 0.55;
  const x = ball.x;
  const y = ball.y - lift;
  // Shadow shrinks as the ball rises.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 8, Math.max(4, 11 - ball.z * 0.08), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // White ball with black patches, outlined so it reads against the dark pitch.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(x - 3, y - 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 4, y + 3, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawRain(ctx, state, dt) {
  ctx.strokeStyle = 'rgba(200,225,255,0.35)';
  ctx.lineWidth = 1.5;
  for (const drop of state.rainDrops) {
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + drop.length);
    ctx.stroke();
  }
  // Advance the rain for the next frame (visual only).
  for (const drop of state.rainDrops) {
    drop.y += drop.speed * dt;
    drop.x -= drop.speed * dt * 0.08;
    if (drop.y > 720) {
      drop.y = -20;
      drop.x = Math.random() * 1280;
    }
  }
}

function drawScoreboardHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = '#0b1620';
  ctx.fillRect(0, 0, 1280, 72);
  ctx.fillStyle = '#ff5a2a';
  ctx.fillRect(0, 68, 1280, 4);
  // Title, left.
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('MONSOON STREET SOCCER', 24, 30);
  ctx.fillStyle = '#9fc3d8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('HUJAN MONSUN  •  LAPANGAN BASAH  •  5 v 5', 24, 54);
  // Scoreboard, centre: big, high contrast.
  ctx.fillStyle = '#13222e';
  drawRoundedRect(ctx, 470, 8, 340, 56, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = TEAMS.home.colour;
  ctx.fillText('API', 530, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${state.scoreHome}  -  ${state.scoreAway}`, 640, 36);
  ctx.fillStyle = TEAMS.away.colour;
  ctx.fillText('PET', 750, 36);
  // Clock, right: big digits plus match length.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(formatMatchClock(state.timeSeconds), 1256, 30);
  ctx.fillStyle = '#9fc3d8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL-TIME' : `MATCH  ${formatMatchClock(MATCH_DURATION_SECONDS)}`, 1256, 54);
  // Phase label under the scoreboard, on a dark pill so it stays readable
  // over the jumping crowd behind it.
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  const phaseLabel =
    state.phase === 'kickoff'
      ? 'KICK-OFF'
      : state.phase === 'goal'
        ? state.goalMessage
        : state.phase === 'fulltime'
          ? 'FULL-TIME'
          : 'LIVE';
  const labelWidth = ctx.measureText(phaseLabel).width + 28;
  ctx.fillStyle = 'rgba(5,12,18,0.85)';
  drawRoundedRect(ctx, 640 - labelWidth / 2, 76, labelWidth, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(phaseLabel, 640, 89);
}

function drawGoalBanner(ctx, state) {
  ctx.fillStyle = 'rgba(5,12,18,0.55)';
  ctx.fillRect(0, 250, 1280, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('GOOOL!', 640, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${state.goalMessage}   ${state.scoreHome} - ${state.scoreAway}`, 640, 368);
}

function drawFullTimePanel(ctx, state) {
  ctx.fillStyle = 'rgba(5,12,18,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#0b1620';
  drawRoundedRect(ctx, 340, 170, 600, 360, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('FULL-TIME', 640, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  const winner = state.scoreHome > state.scoreAway ? 'API WINS!' : state.scoreAway > state.scoreHome ? 'PETIR WINS!' : 'DRAW!';
  ctx.fillText(`API  ${state.scoreHome} - ${state.scoreAway}  PETIR`, 640, 330);
  ctx.fillStyle = TEAMS.home.colour;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(winner, 640, 392);
  ctx.fillStyle = '#cfe6f2';
  ctx.font = '18px sans-serif';
  ctx.fillText('3-minute match  •  rain  •  floodlights  •  full crowd', 640, 440);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R or click to play again', 640, 492);
}

function drawKickoffHint(ctx, state) {
  ctx.fillStyle = 'rgba(5,12,18,0.45)';
  ctx.fillRect(0, 620, 1280, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, 640, 640);
}

export function renderGame(ctx, state, time, dt) {
  ctx.clearRect(0, 0, 1280, 720);
  ctx.fillStyle = '#0a1218';
  ctx.fillRect(0, 0, 1280, 720);
  drawCrowdStand(ctx, state, 72, 50, time);
  drawPitch(ctx, state);
  drawGoals(ctx);
  drawBall(ctx, state);
  const sortedPlayers = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sortedPlayers) drawPlayer(ctx, state, player, time);
  drawCrowdStand(ctx, state, 664, 56, time);
  drawRain(ctx, state, dt);
  drawScoreboardHud(ctx, state);
  if (state.phase === 'goal') drawGoalBanner(ctx, state);
  if (state.phase === 'kickoff') drawKickoffHint(ctx, state);
  if (state.phase === 'fulltime') drawFullTimePanel(ctx, state);
  // Bottom controls line, on a dark strip so it stays readable over the crowd.
  if (state.phase !== 'fulltime') {
    ctx.fillStyle = 'rgba(5,12,18,0.8)';
    ctx.fillRect(0, 694, 1280, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / ARROWS move   •   X pass   •   SPACE shoot   •   SHIFT sprint   •   R restart', 640, 706);
  }
}
