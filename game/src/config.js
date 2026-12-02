// Canyon Rush Grand Prix — every tuning number in one place.
// The world is one fixed 1280x720 circuit seen from above; the renderer
// scales it to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step: 60 updates a second at any display rate. */
export const STEP = 1 / 60;

/** Laps in a grand prix. The finish line ends the race on lap TOTAL_LAPS. */
export const TOTAL_LAPS = 3;

/** Countdown beats before the lights go out. */
export const COUNTDOWN = 3.2;

export const TRACK = {
  // Half the road width in world units; the asphalt spans this each side
  // of the centreline, the rumble strip a little further.
  halfWidth: 46,
  rumble: 8,
  // Control points of the Canyon Rush loop, clockwise from the start line
  // on the bottom straight. An original circuit: a long back sweeper, a
  // hairpin at the mesa, a chicane pair and a fast final kink.
  points: [
    [330, 610], [560, 622], [800, 606], [990, 560], [1095, 470],
    [1060, 372], [920, 392], [845, 300], [905, 200], [1015, 140],
    [880, 98], [660, 118], [520, 92], [350, 104], [205, 155],
    [250, 265], [150, 350], [205, 470], [215, 560],
  ],
  samples: 720,
};

export const CAR = {
  length: 34,
  width: 17,
  // World units per second at full throttle on asphalt.
  topSpeed: 335,
  reverseSpeed: 90,
  accel: 265,
  brake: 430,
  drag: 0.55,
  // Radians per second of steering at walking pace, fading with speed.
  steer: 3.1,
  steerFade: 0.55,
  // Grip multiplier off the asphalt: the dirt is slow and slidey.
  dirtGrip: 0.45,
  dirtTopSpeed: 120,
  driftGrip: 0.35,
};

export const RIVALS = [
  { name: 'VELA', color: '#e5534b', skill: 0.965, aggression: 14 },
  { name: 'ORIN', color: '#f2a541', skill: 0.945, aggression: -16 },
  { name: 'MIRA', color: '#9b6dd6', skill: 0.925, aggression: 6 },
];

export const PLAYER = { name: 'YOU', color: '#2fb7e8' };

export const PALETTE = {
  grass: '#3d6b2f',
  grassDark: '#35602a',
  dirt: '#8a6b46',
  asphalt: '#3a3f47',
  asphaltEdge: '#2c3036',
  kerbRed: '#d84a3f',
  kerbWhite: '#f4f1e8',
  line: '#f7f5ee',
  sand: '#c9a86a',
  rock: '#7d7468',
  tree: '#2c5522',
  treeLight: '#478237',
  panel: 'rgba(16,20,16,0.78)',
  panelEdge: 'rgba(255,255,255,0.16)',
  text: '#f4f6ef',
  muted: '#b9c4ae',
  gold: '#f2c94c',
  accent: '#ffb03a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best lap is kept between visits (this browser only). */
export const BEST_KEY = 'canyon-rush.best-lap';
