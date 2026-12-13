export const DEFAULT_BINDINGS = Object.freeze({
  moveForward: 'KeyW', moveLeft: 'KeyA', moveBackward: 'KeyS', moveRight: 'KeyD',
  sprint: 'ShiftLeft', jump: 'Space', dash: 'KeyQ', slide: 'ControlLeft',
  shoot: 'Mouse0', pass: 'Mouse2', pop: 'KeyC', freeLook: 'AltLeft',
  scoreboard: 'Tab', pause: 'Escape', camera: 'KeyV', switchPlayer: 'KeyE',
  abilityR: 'KeyR', abilityT: 'KeyT', abilityF: 'KeyF', abilityG: 'KeyG',
});

export const DEFAULT_SETTINGS = Object.freeze({
  version: 1,
  bindings: DEFAULT_BINDINGS,
  sensitivity: 1,
  invertY: false,
  reducedMotion: false,
  matchDurationMinutes: 6,
  fieldOfView: 62,
});

export const CONTROL_LABELS = Object.freeze({
  moveForward: 'Move forward', moveLeft: 'Move left', moveBackward: 'Move backward', moveRight: 'Move right',
  sprint: 'Sprint', jump: 'Jump', dash: 'Forward dash', slide: 'Slide tackle',
  shoot: 'Shoot', pass: 'Pass / quick dribble', pop: 'Pop ball', freeLook: 'Free look',
  scoreboard: 'Live scoreboard', pause: 'Pause menu', camera: 'Switch camera', switchPlayer: 'Switch controlled player',
  abilityR: 'Ability R', abilityT: 'Ability T', abilityF: 'Ability F', abilityG: 'Ability G',
});

const namedKeyCodes = new Set([
  'Space', 'Enter', 'Tab', 'Escape', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'ContextMenu', 'CapsLock', 'NumLock', 'ScrollLock', 'Pause',
  'PrintScreen', 'Backquote', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon', 'Quote',
  'Comma', 'Period', 'Slash', 'IntlBackslash', 'IntlRo', 'IntlYen', 'NumpadAdd', 'NumpadSubtract',
  'NumpadMultiply', 'NumpadDivide', 'NumpadDecimal', 'NumpadEnter', 'NumpadEqual', 'NumpadComma',
  'AudioVolumeMute', 'AudioVolumeDown', 'AudioVolumeUp', 'MediaTrackNext', 'MediaTrackPrevious', 'MediaStop',
  'MediaPlayPause', 'BrowserBack', 'BrowserForward', 'BrowserRefresh', 'BrowserStop', 'BrowserSearch',
  'BrowserFavorites', 'BrowserHome', 'Convert', 'NonConvert', 'KanaMode', 'Lang1', 'Lang2', 'Lang3', 'Lang4', 'Lang5',
]);

const validCode = (code) => typeof code === 'string' && (
  namedKeyCodes.has(code)
  || /^Key[A-Z]$/.test(code)
  || /^Digit[0-9]$/.test(code)
  || /^Numpad[0-9]$/.test(code)
  || /^F(?:[1-9]|1[0-9]|2[0-4])$/.test(code)
  || /^Mouse[0-4]$/.test(code)
);
const mouseAllowedFor = (action, code) => !code.startsWith('Mouse') || ['shoot', 'pass'].includes(action);
const bindingAllowedFor = (action, code) => mouseAllowedFor(action, code) && (code !== 'Escape' || action === 'pause');

export function assignBinding(bindings, action, code) {
  if (!Object.hasOwn(DEFAULT_BINDINGS, action)) return { ok: false, reason: 'unknown-action', bindings };
  if (!validCode(code)) return { ok: false, reason: 'invalid-code', bindings };
  if (!mouseAllowedFor(action, code)) return { ok: false, reason: 'mouse-not-allowed', bindings };
  if (!bindingAllowedFor(action, code)) return { ok: false, reason: 'reserved-key', bindings };
  const conflict = Object.entries(bindings).find(([otherAction, otherCode]) => otherAction !== action && otherCode === code);
  if (conflict) return { ok: false, reason: 'conflict', conflictingAction: conflict[0], bindings };
  return { ok: true, bindings: { ...bindings, [action]: code } };
}

export function sanitizeSettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  const candidate = Object.fromEntries(Object.keys(DEFAULT_BINDINGS).map((action) => [action, source.bindings?.[action] ?? DEFAULT_BINDINGS[action]]));
  const codes = Object.values(candidate);
  const bindingsAreValid = Object.keys(DEFAULT_BINDINGS).every((action) => validCode(candidate[action]) && bindingAllowedFor(action, candidate[action])) && new Set(codes).size === codes.length;
  return {
    version: 1,
    bindings: bindingsAreValid ? candidate : { ...DEFAULT_BINDINGS },
    sensitivity: Number.isFinite(source.sensitivity) ? Math.min(2, Math.max(0.4, source.sensitivity)) : DEFAULT_SETTINGS.sensitivity,
    invertY: source.invertY === true,
    reducedMotion: source.reducedMotion === true,
    matchDurationMinutes: [3, 6, 10].includes(source.matchDurationMinutes) ? source.matchDurationMinutes : DEFAULT_SETTINGS.matchDurationMinutes,
    fieldOfView: Number.isFinite(source.fieldOfView) ? Math.round(Math.min(90, Math.max(55, source.fieldOfView))) : DEFAULT_SETTINGS.fieldOfView,
  };
}

export function formatBinding(code) {
  if (code.startsWith('Mouse')) return ({ Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB' })[code] || code;
  if (code === 'Space') return 'SPACE';
  if (code === 'ShiftLeft') return 'LEFT SHIFT';
  if (code === 'ShiftRight') return 'RIGHT SHIFT';
  if (code === 'ControlLeft') return 'LEFT CTRL';
  if (code === 'ControlRight') return 'RIGHT CTRL';
  if (code === 'AltLeft') return 'LEFT ALT';
  if (code === 'AltRight') return 'RIGHT ALT';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return code.slice(5).toUpperCase();
  return code.toUpperCase();
}
