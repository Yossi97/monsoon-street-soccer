// Keyboard and mouse input: WASD/arrows to move, X to pass, Space to shoot,
// Shift to sprint, R to restart. Clicking the pitch sets a move target.
export function createInputState() {
  return {
    moveLeft: false,
    moveRight: false,
    moveUp: false,
    moveDown: false,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    restartPressed: false,
    moveTarget: null,
    anyKeyPressed: false,
  };
}

export function attachInputListeners(input, canvas) {
  const keyDown = (event) => {
    input.anyKeyPressed = true;
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') input.moveLeft = true;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') input.moveRight = true;
    if (event.code === 'ArrowUp' || event.code === 'KeyW') input.moveUp = true;
    if (event.code === 'ArrowDown' || event.code === 'KeyS') input.moveDown = true;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprint = true;
    if (event.code === 'KeyX' || event.code === 'KeyZ') input.passPressed = true;
    if (event.code === 'Space') {
      input.shootPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyR') input.restartPressed = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  };
  const keyUp = (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') input.moveLeft = false;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') input.moveRight = false;
    if (event.code === 'ArrowUp' || event.code === 'KeyW') input.moveUp = false;
    if (event.code === 'ArrowDown' || event.code === 'KeyS') input.moveDown = false;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprint = false;
  };
  const pointerDown = (event) => {
    input.anyKeyPressed = true;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    input.moveTarget = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);
}

export function consumePassPress(input) {
  const pressed = input.passPressed;
  input.passPressed = false;
  return pressed;
}

export function consumeShootPress(input) {
  const pressed = input.shootPressed;
  input.shootPressed = false;
  return pressed;
}

export function consumeRestartPress(input) {
  const pressed = input.restartPressed;
  input.restartPressed = false;
  return pressed;
}
