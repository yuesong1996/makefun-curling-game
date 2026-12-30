// Button & Broom — sheet geometry and tuning constants.
// The sheet is drawn from above, hack on the left, house on the right,
// compressed from a real 45.7 m sheet so a whole end fits one screen.

export const W = 1280;
export const H = 800;

// Playable ice rectangle (inside the boards).
export const ICE = { x: 36, y: 118, w: 1208, h: 596 };
export const CENTRE_Y = ICE.y + ICE.h / 2;

// House: tee at HOUSE.x, rings are the 12/8/4-foot circles and the button.
export const HOUSE = { x: 1032, y: CENTRE_Y, rings: [152, 102, 52, 17] };
export const BACK_LINE_X = HOUSE.x + HOUSE.rings[0] + 14;
export const HOG_FAR_X = 806;   // a stone must fully cross this to stay in play
export const HOG_NEAR_X = 330;
export const HACK_X = 128;

export const STONE_R = 17;
export const STONES_PER_END = 8;      // per team, as in a real game
export const DEFAULT_ENDS = 8;

// Ice physics, in pixels and seconds. A draw to the tee needs about
// sqrt(2 * FRICTION * distance) of launch speed; the weight meter is
// labelled in the sport's own language (guard / draw / takeout).
export const FRICTION = 58;           // px/s^2 of deceleration on clean ice
export const SWEPT_FRICTION = 0.52;   // sweeping multiplies friction by this
export const CURL = 11;               // peak lateral acceleration from rotation
export const SWEPT_CURL = 0.45;       // sweeping also straightens the line
export const RESTITUTION = 0.92;      // granite on granite is lively
export const STOP_SPEED = 4;          // below this a stone is at rest

export const TEAMS = [
  { id: 0, name: 'You', short: 'RED', granite: '#8d99ae', handle: '#d7263d', dark: '#8f1428', light: '#ff5d73' },
  { id: 1, name: 'Rival', short: 'BLU', granite: '#7c8aa0', handle: '#1b6ac9', dark: '#0f3f7d', light: '#5aa2e8' },
];

// Weight labels shown on the power meter, by launch speed.
export const WEIGHTS = [
  { speed: 215, label: 'GUARD' },
  { speed: 268, label: 'DRAW' },
  { speed: 322, label: 'TEE' },
  { speed: 392, label: 'HIT' },
  { speed: 478, label: 'PEEL' },
];
export const MIN_SPEED = 150;
export const MAX_SPEED = 540;
