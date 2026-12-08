// Players: controlled-player movement, stamina/sprint, pressing AI and goalkeepers.
import { PITCH } from './world.js';
import { distanceBetween } from './ball.js';

const BASE_SPEED = 205;
const SPRINT_SPEED = 315;

export function controlledPlayer(state) {
  return state.players[state.controlledIndex];
}

export function nearestHomePlayerToBall(state) {
  let best = null;
  let bestDist = Infinity;
  for (const player of state.players) {
    if (player.team !== 'home') continue;
    const dist = distanceBetween(player.x, player.y, state.ball.x, state.ball.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  return best;
}

export function switchControlledPlayerToBall(state) {
  const nearest = nearestHomePlayerToBall(state);
  if (nearest) state.controlledIndex = state.players.indexOf(nearest);
}

export function moveControlledPlayer(state, input, dt) {
  const player = controlledPlayer(state);
  if (!player) return;
  let dx = 0;
  let dy = 0;
  if (input.moveLeft) dx -= 1;
  if (input.moveRight) dx += 1;
  if (input.moveUp) dy -= 1;
  if (input.moveDown) dy += 1;
  if (input.moveTarget) {
    const dist = distanceBetween(player.x, player.y, input.moveTarget.x, input.moveTarget.y);
    if (dist > 12) {
      dx = (input.moveTarget.x - player.x) / dist;
      dy = (input.moveTarget.y - player.y) / dist;
    } else {
      input.moveTarget = null;
    }
  }
  const length = Math.hypot(dx, dy);
  if (length > 0) {
    dx /= length;
    dy /= length;
    player.facing = dx !== 0 ? Math.sign(dx) : player.facing;
  }
  const wantsSprint = input.sprint && player.stamina > 1 && length > 0;
  player.sprinting = wantsSprint;
  const speed = wantsSprint ? SPRINT_SPEED : BASE_SPEED;
  player.x += dx * speed * dt;
  player.y += dy * speed * dt;
  player.x = Math.max(PITCH.left + 14, Math.min(PITCH.right - 14, player.x));
  player.y = Math.max(PITCH.top + 14, Math.min(PITCH.bottom - 14, player.y));
  // Stamina: sprint drains it, resting or jogging restores it. Empty stamina means no sprint.
  if (wantsSprint) player.stamina = Math.max(0, player.stamina - 26 * dt);
  else player.stamina = Math.min(100, player.stamina + 13 * dt);
}

export function updateGoalkeeperPosition(state, dt) {
  for (const keeper of state.players.filter((p) => p.role === 'goalkeeper')) {
    const goalX = keeper.team === 'home' ? PITCH.left + 26 : PITCH.right - 26;
    const ball = state.ball;
    // Track the ball's height, clamped to the goal mouth, and step out for close balls.
    const targetY = Math.max(PITCH.goalTop + 16, Math.min(PITCH.goalBottom - 16, ball.y));
    const closingIn = Math.abs(ball.x - goalX) < 260;
    const targetX = closingIn ? goalX + (keeper.team === 'home' ? 34 : -34) : goalX;
    keeper.x += (targetX - keeper.x) * Math.min(1, 3.2 * dt);
    keeper.y += (targetY - keeper.y) * Math.min(1, 4.5 * dt);
    keeper.facing = keeper.team === 'home' ? 1 : -1;
    // A keeper smothers a slow ball that reaches him.
    if (!ball.owner && Math.hypot(ball.x - keeper.x, ball.y - keeper.y) < 22 && Math.hypot(ball.vx, ball.vy) < 420) {
      ball.owner = keeper;
      ball.lastTouch = keeper.team;
    }
  }
}

export function updateOpponentPressing(state, dt) {
  const ball = state.ball;
  for (const player of state.players) {
    if (player.team !== 'away' || player.role === 'goalkeeper') continue;
    const distToBall = distanceBetween(player.x, player.y, ball.x, ball.y);
    let targetX = player.homeX;
    let targetY = player.homeY;
    // Pressing: the nearest outfield opponent hunts the ball carrier; the rest hold a
    // shifted shape, keeping goal-side and ready to intercept a pass.
    const isNearestChaser =
      player ===
      state.players
        .filter((p) => p.team === 'away' && p.role !== 'goalkeeper')
        .sort((a, b) => distanceBetween(a.x, a.y, ball.x, ball.y) - distanceBetween(b.x, b.y, ball.x, ball.y))[0];
    if (isNearestChaser && ball.lastTouch !== 'away') {
      targetX = ball.x;
      targetY = ball.y;
    } else {
      const shift = (ball.x - 640) * 0.28;
      targetX = player.homeX + shift;
      targetY = player.homeY + (ball.y - 391) * 0.3;
      if (ball.owner && ball.owner.team === 'away') {
        targetX = player.homeX + (ball.x - 640) * 0.45;
      }
    }
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const speed = isNearestChaser ? 228 : 168;
      player.x += (dx / dist) * Math.min(speed * dt, dist);
      player.y += (dy / dist) * Math.min(speed * dt, dist);
      player.facing = dx !== 0 ? Math.sign(dx) : player.facing;
    }
    // A pressing opponent can win a loose ball or tackle the carrier.
    if (!ball.owner && distToBall < 20 && Math.hypot(ball.vx, ball.vy) < 500) {
      ball.owner = player;
      ball.lastTouch = 'away';
    } else if (ball.owner && ball.owner.team === 'home' && distToBall < 18 && player.stamina > 20) {
      ball.owner = player;
      ball.lastTouch = 'away';
      ball.vx = 0;
      ball.vy = 0;
    }
    player.stamina = Math.min(100, player.stamina + 8 * dt);
  }
}

export function updateHomeTeammates(state, dt) {
  const ball = state.ball;
  for (const player of state.players) {
    if (player.team !== 'home' || player.role === 'goalkeeper') continue;
    if (state.players.indexOf(player) === state.controlledIndex) continue;
    // Teammates hold their shape, push up when we have the ball, drop back when we lose it.
    const hasBall = ball.owner && ball.owner.team === 'home';
    const shift = hasBall ? 55 : -30;
    const targetX = player.homeX + shift + (ball.x - 640) * 0.12;
    const targetY = player.homeY + (ball.y - 391) * 0.22;
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const speed = 150;
      player.x += (dx / dist) * Math.min(speed * dt, dist);
      player.y += (dy / dist) * Math.min(speed * dt, dist);
    }
    // A teammate can collect a loose ball.
    if (!ball.owner && distanceBetween(player.x, player.y, ball.x, ball.y) < 20 && Math.hypot(ball.vx, ball.vy) < 500) {
      ball.owner = player;
      ball.lastTouch = 'home';
    }
  }
}

export function updateCelebratingPlayers(state, dt) {
  for (const player of state.players) {
    if (player.celebrate > 0) {
      player.celebrate = Math.max(0, player.celebrate - dt * 0.35);
    }
  }
}
