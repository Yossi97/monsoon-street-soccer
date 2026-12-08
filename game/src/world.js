// The match world: pitch geometry, teams, players and match state.
// Theme: street soccer in monsoon rain, under floodlights, on wet asphalt.
// Home team API (ember orange) attacks right; away team PETIR (electric cyan) attacks left.
import { createSeededRandom } from './random.js';

export const PITCH = {
  left: 60,
  right: 1220,
  top: 122,
  bottom: 660,
  goalTop: 300,
  goalBottom: 420,
  goalDepth: 30,
  width: 1280,
  height: 720,
};

export const MATCH_DURATION_SECONDS = 180;

export const TEAMS = {
  home: { key: 'home', name: 'API', shortName: 'API', colour: '#ff5a2a', trim: '#ffd23e', dark: '#7a1e00' },
  away: { key: 'away', name: 'PETIR', shortName: 'PET', colour: '#19c8ff', trim: '#e8fbff', dark: '#003d55' },
};

function makePlayer(teamKey, role, number, homeX, homeY) {
  return {
    team: teamKey,
    role,
    number,
    x: homeX,
    y: homeY,
    homeX,
    homeY,
    vx: 0,
    vy: 0,
    stamina: 100,
    sprinting: false,
    celebrate: 0,
    facing: teamKey === 'home' ? 1 : -1,
  };
}

export function createTeamPlayers(teamKey) {
  const leftSide = teamKey === 'home';
  const attack = leftSide ? 1 : -1;
  const cx = PITCH.left + (PITCH.right - PITCH.left) / 2;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const gkX = leftSide ? PITCH.left + 26 : PITCH.right - 26;
  const defX = leftSide ? PITCH.left + 210 : PITCH.right - 210;
  // Formation 1-2-2, mirrored per side.
  return [
    makePlayer(teamKey, 'goalkeeper', 1, gkX, midY),
    makePlayer(teamKey, 'defender', 2, defX, PITCH.top + 120),
    makePlayer(teamKey, 'defender', 3, defX, PITCH.bottom - 120),
    makePlayer(teamKey, 'forward', 9, leftSide ? cx - 90 : cx + 90, PITCH.top + 150),
    makePlayer(teamKey, 'forward', 10, leftSide ? cx + 40 : cx - 40, PITCH.bottom - 150),
  ];
}

export function createMatchState(seed) {
  const random = createSeededRandom(seed);
  const state = {
    seed,
    random,
    players: [...createTeamPlayers('home'), ...createTeamPlayers('away')],
    ball: { x: 640, y: 391, vx: 0, vy: 0, z: 0, vz: 0, trail: [], owner: null, lastTouch: 'home' },
    scoreHome: 0,
    scoreAway: 0,
    timeSeconds: 0,
    phase: 'kickoff',
    phaseTimer: 0,
    goalScorer: null,
    goalMessage: '',
    controlledIndex: 4,
    crowdExcitement: 0.25,
    rainDrops: [],
    message: 'WASD / arrows move - X pass - SPACE shoot - SHIFT sprint - R restart',
  };
  for (let i = 0; i < 130; i += 1) {
    state.rainDrops.push({
      x: random() * 1280,
      y: random() * 720,
      length: 12 + random() * 16,
      speed: 520 + random() * 260,
    });
  }
  resetPlayersForKickoff(state, 'home');
  return state;
}

export function resetPlayersForKickoff(state, possessingTeam) {
  const midY = (PITCH.top + PITCH.bottom) / 2;
  for (const player of state.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.celebrate = 0;
  }
  // Kickoff pair stands either side of the centre spot.
  const homeForward = state.players.find((p) => p.team === 'home' && p.number === 10);
  const awayForward = state.players.find((p) => p.team === 'away' && p.number === 10);
  homeForward.x = 640 - 26;
  homeForward.y = midY;
  awayForward.x = 640 + 26;
  awayForward.y = midY;
  state.ball.x = 640;
  state.ball.y = midY;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.trail = [];
  state.ball.owner = possessingTeam === 'home' ? homeForward : awayForward;
  state.ball.lastTouch = possessingTeam;
  state.phase = 'kickoff';
  state.phaseTimer = 0;
  state.controlledIndex = state.players.indexOf(homeForward);
}

export function formatMatchClock(totalSeconds) {
  const clamped = Math.max(0, Math.min(MATCH_DURATION_SECONDS, Math.floor(totalSeconds)));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function matchIsOver(state) {
  return state.phase === 'fulltime';
}
