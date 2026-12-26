// The Yard, the first stop of our own game, cut short for the page. The street ends at the stairs.
export const L = 176;
const H = Math.PI / 2;
export const DAY = {
  top: '#b3a2d8', mid: '#f3b08a', low: '#ffd79c', cloud: '#a58fc4', cloudAmt: 0.7, stars: 0,
  sun: [-0.38, 0.13, -1], sunColor: '#fff1c9', sunSize: 0.055,
  light: [-0.62, 0.62, 0.42], glaze1: '#dcd2e8', glaze2: '#b6a9d2', skyTint: '#fffaf2', groundTint: '#f3e6d6',
  ambient: '#fff6e8', haze: '#f7e6d2', hazeDist: [48, 165], ink: '#2b2622', glow: 1.0, farHaze: [260, 900],
};
export const DUSK = {
  top: '#5f63ac', mid: '#c98a9c', low: '#ffc18f', cloud: '#7a6fb4', cloudAmt: 0.75, stars: 0.5,
  sun: [-0.38, 0.05, -1], sunColor: '#ffe2b0', sunSize: 0.055,
  light: [-0.55, 0.66, 0.42], glaze1: '#c9c2e2', glaze2: '#9a92c8', skyTint: '#ece9fb', groundTint: '#e2d3d6',
  ambient: '#d9d2ea', haze: '#d9b9bd', hazeDist: [42, 150], ink: '#26223a', glow: 1.12, farHaze: [220, 800],
};
export const YARD = {
  id: 'yard', n: 1, length: L, speed: [7.2, 8.6], gap: [2.05, 1.7], seed: 11,
  snacks: ['sn_blackberry', 'sn_apple', 'sn_donut'],
  obs: { J: ['ob_bin_compost', 'ob_bin_recycle', 'ob_bin_trash', 'ob_log'], R: ['ob_sawhorse'], X: ['ob_crates', 'ob_lumber'], JW: ['ob_log_wide'], RW: ['ob_sawhorse_wide'] },
  ground: 'g_yard', palette: DAY, bend: { x: 0, y: 0, wave: 150 },
  rows: [
    { side: 1, x: 3.0, pitch: 15, start: 7.5, seq: ['yd_lot_e', 'yd_lot_a', 'yd_lot_b', 'yd_lot_c', 'yd_lot_d', 'yd_lot_a', 'yd_lot_c', 'yd_lot_b'] },
    { side: -1, x: 13.3, pitch: 15, start: 3, seq: ['yd_lot_b', 'yd_lot_c', 'yd_lot_a', 'yd_lot_d', 'yd_lot_c', 'yd_lot_b', 'yd_lot_a'] },
    { side: -1, x: [3.8, 4.3], every: [13, 17], start: -24, models: ['sc_tree_a', 'sc_tree_c', 'sc_tree_b', 'sc_tree_c'], scale: [0.8, 1.0], spin: true, to: L - 30 },
    { side: -1, x: [4.7, 4.7], every: [45, 45], start: 24, models: ['sc_lamp'] },
    { side: -1, x: [4.6, 4.7], every: [38, 44], start: 2, models: ['sc_pole'], spin: true },
    { side: -1, x: [6.2, 6.4], every: [9, 24], start: 12, models: ['sc_car_a', 'sc_car_b'], flip: 0.3, to: L - 24 },
    { side: 1, x: [30, 46], every: [6, 12], models: ['sc_fir_a', 'sc_fir_b', 'sc_fir_c', 'sc_fir_a'], scale: [0.9, 1.5], spin: true },
    { side: -1, x: [40, 56], every: [6, 12], models: ['sc_fir_a', 'sc_fir_b', 'sc_fir_c', 'sc_tree_a'], scale: [0.9, 1.5], spin: true },
  ],
  far: [
    { model: 'far_ridge_a', dist: 210, x: 0, y: -2 },
    { model: 'far_ridge_b', dist: 330, x: 60, y: -2 },
    { model: 'far_olympics', dist: 600, x: -80, y: -6 },
  ],
  extras: [
    { model: 'van_duetright', x: -6.3, d: L - 13.5, yaw: 0 },
    { model: 'pp_wave', x: 3.2, d: L - 40, yaw: -H },
  ],
  landmark: { model: 'lm_stairs', ramp: [[0.2, 0], [3.56, 1.76]], extras: [{ model: 'pp_phone', x: -4.3, dz: -5.5, yaw: -2.2 }] },
};
export const OBSTACLES = {
  ob_bin_compost: { type: 'J', w: 0.36, d: 0.36, top: 0.86 },
  ob_bin_recycle: { type: 'J', w: 0.36, d: 0.36, top: 0.86 },
  ob_bin_trash: { type: 'J', w: 0.36, d: 0.36, top: 0.86 },
  ob_log: { type: 'J', w: 0.72, d: 0.3, top: 0.56 },
  ob_log_wide: { type: 'J', w: 2.4, d: 0.34, top: 0.64, wide: true },
  ob_sawhorse: { type: 'R', w: 0.74, d: 0.3, gap: 0.8, top: 1.08 },
  ob_sawhorse_wide: { type: 'R', w: 2.4, d: 0.3, gap: 0.8, top: 1.08, wide: true },
  ob_crates: { type: 'X', w: 0.5, d: 0.46, top: 1.81 },
  ob_lumber: { type: 'X', w: 0.68, d: 0.58, top: 1.67 },
};
export const CHAPTERS = [YARD];
