// Deterministic screenshot staging: each shot name sets the match to a fixed,
// readable moment, so the four screenshots are reproducible from one URL query.
import { PITCH, resetPlayersForKickoff } from './world.js';

export function applyShotPreset(state, shotName) {
  const midY = (PITCH.top + PITCH.bottom) / 2;
  if (shotName === 'kickoff') {
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.timeSeconds = 12;
    state.crowdExcitement = 0.3;
    resetPlayersForKickoff(state, 'home');
    state.phase = 'kickoff';
    state.message = 'KICK-OFF  •  WASD move  •  X pass  •  SPACE shoot  •  SHIFT sprint';
    return;
  }
  if (shotName === 'action') {
    state.scoreHome = 1;
    state.scoreAway = 0;
    state.timeSeconds = 84;
    state.crowdExcitement = 0.55;
    resetPlayersForKickoff(state, 'home');
    state.phase = 'play';
    // A flowing attack: the API number 10 dribbles up the right, a teammate
    // runs ahead, a PETIR defender presses, and the ball is mid-pass with a trail.
    const shooter = state.players.find((p) => p.team === 'home' && p.number === 10);
    const runner = state.players.find((p) => p.team === 'home' && p.number === 9);
    const defender = state.players.find((p) => p.team === 'away' && p.number === 3);
    const keeper = state.players.find((p) => p.team === 'away' && p.role === 'goalkeeper');
    shooter.x = 760;
    shooter.y = 430;
    shooter.facing = 1;
    runner.x = 1010;
    runner.y = 330;
    defender.x = 820;
    defender.y = 470;
    keeper.x = PITCH.right - 60;
    keeper.y = 360;
    state.controlledIndex = state.players.indexOf(shooter);
    state.ball.owner = null;
    state.ball.x = 880;
    state.ball.y = 385;
    state.ball.vx = 520;
    state.ball.vy = -90;
    state.ball.z = 0;
    state.ball.lastTouch = 'home';
    state.ball.trail = [];
    for (let i = 0; i < 16; i += 1) {
      state.ball.trail.push({ x: 880 - i * 14, y: 385 + i * 5, age: i * 0.025 });
    }
    return;
  }
  if (shotName === 'goal') {
    state.scoreHome = 2;
    state.scoreAway = 1;
    state.timeSeconds = 125;
    state.crowdExcitement = 1;
    resetPlayersForKickoff(state, 'home');
    state.phase = 'goal';
    state.goalMessage = 'GOOOL! API SCORES!';
    // Scorer celebrates in front of the goal, ball in the net, crowd on its feet.
    const scorer = state.players.find((p) => p.team === 'home' && p.number === 10);
    const mate = state.players.find((p) => p.team === 'home' && p.number === 9);
    scorer.x = 1060;
    scorer.y = 380;
    scorer.celebrate = 1;
    mate.x = 990;
    mate.y = 450;
    mate.celebrate = 1;
    state.goalScorer = scorer;
    state.controlledIndex = state.players.indexOf(scorer);
    state.ball.owner = null;
    state.ball.x = PITCH.right + 12;
    state.ball.y = 360;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.z = 0;
    state.ball.trail = [];
    return;
  }
  if (shotName === 'fulltime') {
    state.scoreHome = 2;
    state.scoreAway = 1;
    state.timeSeconds = 180;
    state.crowdExcitement = 0.7;
    resetPlayersForKickoff(state, 'home');
    state.phase = 'fulltime';
    state.goalMessage = '';
    return;
  }
  // Unknown shot name: leave the match at kickoff.
  state.phase = 'kickoff';
}
