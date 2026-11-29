// Lullock — config: every tuning number for the wind-down lives here.
// One slow session, no score, no timer, no fail state. The whole point is
// calm: the piece turns gently, the scene dims bit by bit, the sound quiets
// bit by bit, and the session closes on slow breathing.
export const CONFIG = {
  width: 1280,
  height: 480,
  // The dial: three concentric rings around the moon. Each ring has one key
  // crescent; turn it to the star at the top and it settles and locks.
  centerX: 640,
  centerY: 238,
  rings: [
    { name: 'outer', radius: 178, width: 34, key: 'crescent', hue: '#c9b8e8' },
    { name: 'middle', radius: 132, width: 32, key: 'crescent', hue: '#a8b8d8' },
    { name: 'inner', radius: 88, width: 30, key: 'crescent', hue: '#e8d5a8' },
  ],
  segments: 8,
  // Gentle on purpose: the ring can never spin fast, however the player
  // drags. About 26 degrees a second at most, easing into place.
  maxTurnSpeed: 0.45, // radians per second
  keyTurnSpeed: 0.35, // radians per second while a key is held
  snapWindow: 0.09, // radians: inside this, the ring eases home and locks
  // Dimming: darkness grows with progress (rings settled) plus a very slow
  // drift over the session, so the scene is always moving toward night and
  // never jumps. All of it smooth, never a step.
  dimBase: 0.10,
  dimPerRing: 0.20,
  dimDriftPerSecond: 0.0009, // ~0.05 over a 90-second session
  dimMax: 0.72,
  // Sound: a soft pad that starts barely there and fades to a whisper.
  padStartGain: 0.05,
  padEndGain: 0.012,
  chimeGain: 0.07,
  // The closing breathing cue: three slow breaths, in-hold-out.
  breaths: 3,
  breathInSeconds: 4,
  breathHoldSeconds: 2,
  breathOutSeconds: 6,
  // Screenshots and playtests run the same code with a fixed seed.
  defaultSeed: 1,
};

// Soft dusk palette: low contrast, readable as it darkens.
export const PALETTE = {
  skyTop: '#2a3358',
  skyMid: '#1c2444',
  skyBottom: '#12172e',
  star: '#e8ecff',
  moonLit: '#f2d8a0',
  moonShade: '#8a7f9e',
  ringLine: 'rgba(232, 236, 255, 0.28)',
  ringFill: 'rgba(38, 48, 84, 0.55)',
  selected: '#f2d8a0',
  locked: '#cfe8c0',
  text: '#e8e4f2',
  textDim: 'rgba(232, 228, 242, 0.62)',
  night: 'rgb(5, 7, 18)',
};
