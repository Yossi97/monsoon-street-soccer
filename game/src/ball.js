// Ball physics: dribbling, passing, shooting (with lift), goals and kickoffs.
import { PITCH, MATCH_DURATION_SECONDS, resetPlayersForKickoff } from './world.js';

export const BALL_RADIUS = 9;

export function distanceBetween(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function nearestTeammateForPass(state, passer) {
  let best = null;
  let bestScore = Infinity;
  for (const candidate of state.players) {
    if (candidate.team !== passer.team || candidate === passer) continue;
    const dist = distanceBetween(passer.x, passer.y, candidate.x, candidate.y);
    // Prefer a teammate ahead of the passer, toward the goal they attack.
    const attackDirection = passer.team === 'home' ? 1 : -1;
    const forwardBonus = (candidate.x - passer.x) * attackDirection > 0 ? -60 : 0;
    const score = dist + forwardBonus;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}

export function passBallToTeammate(state, passer) {
  const target = nearestTeammateForPass(state, passer);
  if (!target) return false;
  const ball = state.ball;
  const dx = target.x - ball.x;
  const dy = target.y - ball.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const speed = Math.min(620, 300 + dist * 0.9);
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = passer.team;
  ball.trail.push({ x: ball.x, y: ball.y, age: 0 });
  return true;
}

export function shootAtGoal(state, shooter) {
  const ball = state.ball;
  const goalX = shooter.team === 'home' ? PITCH.right : PITCH.left;
  const goalY = (PITCH.goalTop + PITCH.goalBottom) / 2 + (shooter.y - (PITCH.goalTop + PITCH.goalBottom) / 2) * 0.25;
  const dx = goalX - ball.x;
  const dy = goalY - ball.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const speed = 760;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  // A shot rises: the ball lifts off the wet asphalt and drops back down.
  ball.z = 2;
  ball.vz = 150;
  ball.owner = null;
  ball.lastTouch = shooter.team;
  ball.trail.push({ x: ball.x, y: ball.y, age: 0 });
  return true;
}

export function updateBallPhysics(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    const owner = ball.owner;
    ball.x = owner.x + owner.facing * 14;
    ball.y = owner.y + 8;
    ball.z = 0;
    ball.trail.push({ x: ball.x, y: ball.y, age: 0 });
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= Math.pow(0.35, dt);
    ball.vy *= Math.pow(0.35, dt);
    if (Math.hypot(ball.vx, ball.vy) > 60) {
      ball.trail.push({ x: ball.x, y: ball.y, age: 0 });
    }
    // Lifted ball: gravity pulls it back to the ground.
    if (ball.z > 0 || ball.vz !== 0) {
      ball.z += ball.vz * dt;
      ball.vz -= 420 * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 0;
      }
    }
    // Bounce off the top and bottom touchlines.
    if (ball.y < PITCH.top + 8) {
      ball.y = PITCH.top + 8;
      ball.vy = Math.abs(ball.vy) * 0.5;
    }
    if (ball.y > PITCH.bottom - 8) {
      ball.y = PITCH.bottom - 8;
      ball.vy = -Math.abs(ball.vy) * 0.5;
    }
  }
  // Keep the trail short and fade it.
  for (const point of ball.trail) point.age += dt;
  ball.trail = ball.trail.filter((point) => point.age < 0.45);
  if (ball.trail.length > 26) ball.trail.splice(0, ball.trail.length - 26);
  return checkGoalScored(state);
}

export function checkGoalScored(state) {
  const ball = state.ball;
  const inMouth = ball.y > PITCH.goalTop && ball.y < PITCH.goalBottom;
  // Inside the goal mouth and under the bar, the ball flies into the net:
  // it must never bounce off the end wall before it can cross the line.
  if (inMouth && ball.z <= 46) {
    if (ball.x >= PITCH.right + PITCH.goalDepth - 6) {
      return registerGoal(state, 'home');
    }
    if (ball.x <= PITCH.left - PITCH.goalDepth + 6) {
      return registerGoal(state, 'away');
    }
    return null;
  }
  // Outside the mouth (or over the bar): bounce back off the end wall.
  if (ball.x > PITCH.right - 6) {
    ball.x = PITCH.right - 6;
    ball.vx = -Math.abs(ball.vx) * 0.45;
  }
  if (ball.x < PITCH.left + 6) {
    ball.x = PITCH.left + 6;
    ball.vx = Math.abs(ball.vx) * 0.45;
  }
  return null;
}

export function registerGoal(state, scoringTeam) {
  if (scoringTeam === 'home') state.scoreHome += 1;
  else state.scoreAway += 1;
  const scorer = state.players.find(
    (p) => p.team === scoringTeam && p.role === 'forward' && Math.abs(p.x - state.ball.x) < 500,
  ) || state.players.find((p) => p.team === scoringTeam && p.number === 10);
  state.goalScorer = scorer;
  state.goalMessage = scoringTeam === 'home' ? 'GOOOL! API SCORES!' : 'GOOOL! PETIR SCORES!';
  state.phase = 'goal';
  state.phaseTimer = 0;
  state.crowdExcitement = 1;
  for (const player of state.players) {
    player.celebrate = player.team === scoringTeam ? 1 : 0;
  }
  state.ball.vx = 0;
  state.ball.vy = 0;
  return scoringTeam;
}

export function restartAfterGoal(state) {
  const concedingTeam = state.ball.lastTouch === 'home' ? 'away' : 'home';
  resetPlayersForKickoff(state, concedingTeam);
  state.phase = 'play';
}

export function finishMatchIfTimeUp(state) {
  if (state.timeSeconds >= MATCH_DURATION_SECONDS && state.phase === 'play') {
    state.phase = 'fulltime';
    state.phaseTimer = 0;
    state.crowdExcitement = 0.7;
    return true;
  }
  return false;
}
