export const STANDARD_GAMEPAD_BUTTONS = Object.freeze({
  jump: 0,
  dash: 1,
  pop: 2,
  switchPlayer: 3,
  slide: 4,
  abilityT: 5,
  pass: 6,
  shoot: 7,
  scoreboard: 8,
  pause: 9,
  sprint: 10,
  abilityR: 12,
  abilityG: 14,
  abilityF: 15,
});

export const GAMEPAD_DEADZONE = 0.18;
const BUTTON_PRESS_THRESHOLD = 0.55;

export function applyStickDeadzone(x, y, deadzone = GAMEPAD_DEADZONE) {
  if (![x, y, deadzone].every(Number.isFinite) || deadzone < 0 || deadzone >= 1) return { x: 0, y: 0 };
  const magnitude = Math.hypot(x, y);
  if (magnitude <= deadzone || magnitude === 0) return { x: 0, y: 0 };
  const scaledMagnitude = Math.min(1, (magnitude - deadzone) / (1 - deadzone));
  const scale = scaledMagnitude / magnitude;
  return { x: x * scale, y: y * scale };
}

function buttonIsPressed(button) {
  if (typeof button === 'number') return button >= BUTTON_PRESS_THRESHOLD;
  if (!button || typeof button !== 'object') return false;
  return button.pressed === true || (Number.isFinite(button.value) && button.value >= BUTTON_PRESS_THRESHOLD);
}

export function readGamepadState(gamepad, previousButtons = new Set()) {
  if (!gamepad || gamepad.connected === false || !gamepad.axes || !gamepad.buttons) return null;
  const move = applyStickDeadzone(gamepad.axes[0] ?? 0, gamepad.axes[1] ?? 0);
  const look = applyStickDeadzone(gamepad.axes[2] ?? 0, gamepad.axes[3] ?? 0);
  const buttons = new Set();
  for (const [action, index] of Object.entries(STANDARD_GAMEPAD_BUTTONS)) {
    if (buttonIsPressed(gamepad.buttons[index])) buttons.add(action);
  }
  const dpad = {
    up: buttonIsPressed(gamepad.buttons[12]),
    down: buttonIsPressed(gamepad.buttons[13]),
    left: buttonIsPressed(gamepad.buttons[14]),
    right: buttonIsPressed(gamepad.buttons[15]),
  };
  const dpadButtons = Object.entries(dpad).filter(([, pressed]) => pressed).map(([direction]) => `dpad${direction[0].toUpperCase()}${direction.slice(1)}`);
  const pressedButtons = new Set([...buttons, ...dpadButtons]);
  const justPressed = new Set([...buttons].filter((button) => !previousButtons.has(button)));
  const justReleased = new Set([...previousButtons].filter((button) => !pressedButtons.has(button) && !button.startsWith('dpad')));
  const dpadJustPressed = new Set(dpadButtons.filter((button) => !previousButtons.has(button)));
  const dpadJustReleased = new Set([...previousButtons].filter((button) => button.startsWith('dpad') && !pressedButtons.has(button)));
  return { move, look, buttons, pressedButtons, dpad, justPressed, justReleased, dpadJustPressed, dpadJustReleased };
}
