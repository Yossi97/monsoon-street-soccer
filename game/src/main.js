// Monsoon Street Soccer — entry point: game loop, goals, clock and restart.
// 5 v 5 street soccer in monsoon rain under floodlights. You control API (orange);
// PETIR (cyan) is the AI. First to the final whistle wins.
import { createMatchState, MATCH_DURATION_SECONDS, resetPlayersForKickoff } from './world.js';
import { updateBallPhysics, passBallToTeammate, shootAtGoal, restartAfterGoal, finishMatchIfTimeUp } from './ball.js';
import {
  controlledPlayer,
  moveControlledPlayer,
  switchControlledPlayerToBall,
  updateGoalkeeperPosition,
  updateOpponentPressing,
  updateHomeTeammates,
  updateCelebratingPlayers,
} from './players.js';
import { createInputState, attachInputListeners, consumePassPress, consumeShootPress, consumeRestartPress } from './input.js';
import { playKickSound, playPassSound, playWhistleSound, playGoalCheerSound, ensureAudioContext } from './audio.js';
import { renderGame } from './render.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

function readSeedFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return Number.isFinite(seed) ? seed : 1;
}

function readShotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

const state = createMatchState(readSeedFromQuery());
const input = createInputState();
attachInputListeners(input, canvas);
canvas.width = 1280;
canvas.height = 720;
// Exposed for automated play-testing only; the game itself never reads it.
window.__monsoonState = state;

let shotMode = null;
let elapsedTime = 0;

function announceStatus() {
  if (!statusLine) return;
  statusLine.textContent = `Monsoon Street Soccer. API ${state.scoreHome}, PETIR ${state.scoreAway}, ${state.phase}, clock ${Math.floor(state.timeSeconds)} seconds.`;
}

function restartMatch() {
  state.scoreHome = 0;
  state.scoreAway = 0;
  state.timeSeconds = 0;
  state.crowdExcitement = 0.25;
  resetPlayersForKickoff(state, 'home');
  state.phase = 'play';
  playWhistleSound();
  announceStatus();
}

function updateGame(dt) {
  // Restart works from any phase, including full-time.
  if (consumeRestartPress(input)) {
    restartMatch();
    return;
  }
  if (state.phase === 'fulltime') return;
  if (state.phase === 'goal') {
    state.phaseTimer += dt;
    updateCelebratingPlayers(state, dt);
    state.crowdExcitement = Math.max(0.4, state.crowdExcitement - dt * 0.1);
    if (state.phaseTimer > 2.6) restartAfterGoal(state);
    return;
  }
  if (state.phase === 'kickoff') {
    state.phaseTimer += dt;
    if (state.phaseTimer > 1.2 || input.anyKeyPressed) {
      state.phase = 'play';
      playWhistleSound();
    }
    return;
  }
  // Playing: clock runs, players move, the ball moves, goals can happen.
  state.timeSeconds += dt;
  const player = controlledPlayer(state);
  moveControlledPlayer(state, input, dt);
  if (consumePassPress(input) && state.ball.owner === player) {
    if (passBallToTeammate(state, player)) playPassSound();
  }
  if (consumeShootPress(input) && state.ball.owner === player) {
    if (shootAtGoal(state, player)) playKickSound();
  }
  updateGoalkeeperPosition(state, dt);
  updateOpponentPressing(state, dt);
  updateHomeTeammates(state, dt);
  updateCelebratingPlayers(state, dt);
  // When the other team takes the ball, control jumps to our nearest player.
  if (state.ball.owner && state.ball.owner.team === 'away') {
    switchControlledPlayerToBall(state);
  }
  if (!state.ball.owner && state.ball.lastTouch === 'away') {
    switchControlledPlayerToBall(state);
  }
  const scoredTeam = updateBallPhysics(state, dt);
  if (scoredTeam) {
    playGoalCheerSound();
    announceStatus();
  }
  state.crowdExcitement = Math.max(0.25, state.crowdExcitement - dt * 0.05);
  finishMatchIfTimeUp(state);
  if (state.phase === 'fulltime') playWhistleSound();
}

function frame(timestamp) {
  const dt = Math.min(0.05, 1 / 60);
  elapsedTime = timestamp / 1000;
  if (!shotMode) updateGame(dt);
  renderGame(ctx, state, elapsedTime, dt);
  if (!shotMode) requestAnimationFrame(frame);
}

function startGame() {
  ensureAudioContext();
  shotMode = readShotFromQuery();
  if (shotMode) {
    // Screenshot mode: stage one fixed moment and render it once, frozen.
    applyShotPreset(state, shotMode);
    elapsedTime = 2.0;
    renderGame(ctx, state, elapsedTime, 0);
    window.__shotReady = true;
    announceStatus();
    return;
  }
  state.phase = 'kickoff';
  requestAnimationFrame(frame);
}

startGame();
