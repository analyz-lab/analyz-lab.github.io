// Face measurements from MediaPipe FaceMesh landmarks. Pure functions, no DOM.
// Landmarks are normalized {x,y,z}; z uses roughly the same scale as x.
// Warnings are returned as {key, params} so the screen can show them in the chosen language.
// Every score means "how close this measurement is to a commonly cited reference range".
// It is geometry, not attractiveness. Reference ranges are approximate and uncalibrated.

export const ASPECTS = {
  symmetry:    { label: 'Symmetry',     focus: [10, 152, 234, 454] },
  proportions: { label: 'Proportions',  focus: [10, 9, 2, 152, 234, 454] },
  eyes:        { label: 'Eye area',     focus: [33, 133, 159, 145, 263, 362, 386, 374, 70, 300] },
  brows:       { label: 'Brows',        focus: [70, 63, 105, 66, 107, 336, 296, 334, 293, 300, 159, 386] },
  nose:        { label: 'Nose',         focus: [129, 358, 2, 1, 168, 6, 9] },
  mouth:       { label: 'Mouth & lips', focus: [61, 291, 0, 13, 14, 17, 2, 152] },
  jaw:         { label: 'Jaw & chin',   focus: [234, 454, 172, 397, 58, 288, 148, 377, 152, 136, 365] },
  profile:     { label: 'Side profile', focus: [10, 9, 168, 1, 2, 0, 17, 175, 152, 172, 397, 234, 454] },
};

// [image-left, image-right] landmark pairs used for the symmetry measurement.
const PAIRS = [
  [33, 263], [133, 362], [159, 386], [145, 374], [70, 300], [105, 334], [107, 336],
  [129, 358], [61, 291], [172, 397], [58, 288], [132, 361], [234, 454], [93, 323],
  [136, 365], [150, 379], [149, 378], [148, 377],
];

const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const deg = (r) => (r * 180) / Math.PI;

function angleAt(a, v, c) {
  const ux = a[0] - v[0], uy = a[1] - v[1], wx = c[0] - v[0], wy = c[1] - v[1];
  const cos = (ux * wx + uy * wy) / (Math.hypot(ux, uy) * Math.hypot(wx, wy));
  return deg(Math.acos(Math.max(-1, Math.min(1, cos))));
}

function toPixels(lms, w, h) {
  return lms.map((p) => [p.x * w, p.y * h, p.z * w]);
}

// Rotate points by theta (radians) about center: x' = x cos - y sin, y' = x sin + y cos.
function rotate(P, theta, center) {
  const c = Math.cos(theta), s = Math.sin(theta);
  return P.map((p) => {
    const x = p[0] - center[0], y = p[1] - center[1];
    return [x * c - y * s, x * s + y * c, p[2]];
  });
}

// Head yaw in degrees, from the 3D vector between the outer eye corners.
export function estimateYaw(lms, w, h) {
  const P = toPixels(lms, w, h);
  return deg(Math.atan2(Math.abs(P[263][2] - P[33][2]), Math.abs(P[263][0] - P[33][0])));
}

// 100 only at the centre of the reference range (or at 0 for "smaller is better" ranges). The range edge scores 85,
// and the score reaches 0 at 60% of `tol` beyond the edge, so being merely "inside the range" is not enough for a top score.
const TOL_SCALE = 0.6;
export function scoreRange(value, [lo, hi], tol) {
  const centre = lo === 0 ? 0 : (lo + hi) / 2;
  const half = hi - centre;
  const d = Math.abs(value - centre);
  if (d <= half) return Math.round(100 - 15 * d / half);
  return Math.round(Math.max(0, 85 * (1 - (d - half) / (tol * TOL_SCALE))));
}

function metric(aspect, id, label, value, unit, range, tol, note, draw, angle) {
  return { aspect, id, label, value, unit, range, tol, note, draw: draw || [], angle: angle || null,
    score: scoreRange(value, range, tol) };
}

function group(metrics) {
  const aspects = {};
  for (const m of metrics) (aspects[m.aspect] ||= { metrics: [] }).metrics.push(m);
  for (const a of Object.values(aspects)) {
    a.score = Math.round(a.metrics.reduce((s, m) => s + m.score, 0) / a.metrics.length);
  }
  return aspects;
}

export function analyzeFront(lms, w, h) {
  const yaw = estimateYaw(lms, w, h);
  const P0 = toPixels(lms, w, h);
  // Level the head: rotate so the line between the two eye centres is horizontal.
  const er = mid(P0[33], P0[133]), el = mid(P0[263], P0[362]);
  const psi = Math.atan2(el[1] - er[1], el[0] - er[0]);
  const P = rotate(P0, -psi, P0[168]);

  const W = d2(P[234], P[454]);                 // cheek-to-cheek width
  const H = d2(P[10], P[152]);                  // forehead-top to chin
  const M = [];

  // --- Symmetry ---
  const midX = PAIRS.reduce((s, [l, r]) => s + (P[l][0] + P[r][0]) / 2, 0) / PAIRS.length;
  const asym = PAIRS.reduce((s, [l, r]) => s + Math.hypot(P[l][0] + P[r][0] - 2 * midX, P[l][1] - P[r][1]), 0)
    / PAIRS.length / W * 100;
  M.push(metric('symmetry', 'sym_mean', 'Average left/right mismatch', asym, '% of face width', [0, 2], 4,
    'Each left landmark is mirrored over the face midline and compared with its right partner. Expression and head turn raise it.',
    PAIRS.map(([l, r]) => [l, r])));
  M.push(metric('symmetry', 'sym_chin', 'Chin off-centre', Math.abs(P[152][0] - midX) / W * 100, '% of face width', [0, 2], 4,
    'Horizontal distance of the chin from the midline.', [[152, 10]]));
  M.push(metric('symmetry', 'sym_nose', 'Nose tip off-centre', Math.abs(P[1][0] - midX) / W * 100, '% of face width', [0, 2], 4,
    'Horizontal distance of the nose tip from the midline.', [[1, 10]]));

  // --- Proportions ---
  const mid3 = Math.abs(P[9][1] - P[2][1]), low3 = Math.abs(P[2][1] - P[152][1]);
  M.push(metric('proportions', 'thirds', 'Middle third : lower third', mid3 / low3, 'ratio', [0.85, 1.15], 0.35,
    'Brow line to nose base, against nose base to chin. The upper third is not measured because the hairline is not a landmark.',
    [[9, 2], [2, 152]]));
  M.push(metric('proportions', 'lowsplit', 'Upper lip : lower face split', Math.abs(P[13][1] - P[2][1]) / Math.abs(P[152][1] - P[13][1]),
    'ratio', [0.4, 0.55], 0.2, 'Nose base to mouth line, against mouth line to chin. A 1:2 split is the usual reference.',
    [[2, 13], [13, 152]]));
  M.push(metric('proportions', 'fwhr', 'Width to upper-face height', W / Math.abs(P[9][1] - P[0][1]), 'ratio', [1.7, 2.3], 0.5,
    'Cheek width divided by brow-line-to-upper-lip height.', [[234, 454], [9, 0]]));
  M.push(metric('proportions', 'wh', 'Face width : face height', W / H, 'ratio', [0.7, 0.85], 0.2,
    'Cheek width against forehead-top-to-chin height. Landmark 10 sits below the hairline.', [[234, 454], [10, 152]]));

  // --- Eyes ---
  const ewR = d2(P[33], P[133]), ewL = d2(P[263], P[362]), ew = (ewR + ewL) / 2;
  M.push(metric('eyes', 'ic', 'Gap between eyes : eye width', d2(P[133], P[362]) / ew, 'ratio', [0.85, 1.15], 0.3,
    'The "fifth" rule: the gap between the eyes is about one eye width.', [[133, 362], [33, 133], [263, 362]]));
  M.push(metric('eyes', 'outer', 'Outer eye span : face width', d2(P[33], P[263]) / W, 'ratio', [0.58, 0.68], 0.15,
    'Distance between the outer eye corners against cheek width.', [[33, 263], [234, 454]]));
  const tiltR = deg(Math.atan2(P[133][1] - P[33][1], Math.abs(P[33][0] - P[133][0])));
  const tiltL = deg(Math.atan2(P[362][1] - P[263][1], Math.abs(P[263][0] - P[362][0])));
  M.push(metric('eyes', 'tilt', 'Canthal tilt (average of both eyes)', (tiltR + tiltL) / 2, '°', [2, 8], 8,
    'Angle of the line from inner to outer corner. Positive means the outer corner sits higher.', [[133, 33], [362, 263]]));
  const earR = d2(P[159], P[145]) / ewR, earL = d2(P[386], P[374]) / ewL;
  M.push(metric('eyes', 'open', 'Eye openness (height : width)', (earR + earL) / 2, 'ratio', [0.25, 0.4], 0.15,
    'Changes a lot with blinking, squinting or a smile.', [[159, 145], [386, 374]]));
  M.push(metric('eyes', 'size', 'Eye width : face width', ew / W, 'ratio', [0.19, 0.24], 0.08,
    'Average eye width against cheek width.', [[33, 133], [263, 362]]));
  M.push(metric('eyes', 'eyesym', 'Left/right eye width difference', Math.abs(ewR - ewL) / ew * 100, '%', [0, 5], 10,
    'How different the two eye widths are.', [[33, 133], [263, 362]]));

  // --- Brows ---
  const browTilt = (inner, outer) => deg(Math.atan2(P[inner][1] - P[outer][1], Math.abs(P[outer][0] - P[inner][0])));
  M.push(metric('brows', 'btilt', 'Brow tilt (average of both brows)', (browTilt(107, 70) + browTilt(336, 300)) / 2, '°', [0, 15], 15,
    'Angle from the inner end to the outer end of each brow. Positive means rising outward.', [[107, 70], [336, 300]]));
  M.push(metric('brows', 'bgap', 'Brow-to-eyelid gap : eye width', (Math.abs(P[105][1] - P[159][1]) / ewR + Math.abs(P[334][1] - P[386][1]) / ewL) / 2,
    'ratio', [0.45, 0.85], 0.3, 'Vertical gap between the brow peak and the upper eyelid.', [[105, 159], [334, 386]]));
  M.push(metric('brows', 'bsym', 'Left/right brow height difference', Math.abs(P[105][1] - P[334][1]) / H * 100, '% of face height',
    [0, 1.5], 3, 'Vertical difference between the two brow peaks.', [[105, 334]]));

  // --- Nose ---
  const noseW = d2(P[129], P[358]);
  M.push(metric('nose', 'nw_ic', 'Nose width : gap between eyes', noseW / d2(P[133], P[362]), 'ratio', [0.9, 1.2], 0.3,
    'Nostril-wing width against the distance between the inner eye corners.', [[129, 358], [133, 362]]));
  M.push(metric('nose', 'nw_face', 'Nose width : face width', noseW / W, 'ratio', [0.23, 0.31], 0.08,
    'Nostril-wing width against cheek width.', [[129, 358], [234, 454]]));
  M.push(metric('nose', 'nlen', 'Nose length : face height', d2(P[168], P[2]) / H, 'ratio', [0.2, 0.3], 0.1,
    'Bridge-to-nose-base length against face height.', [[168, 2], [10, 152]]));

  // --- Mouth ---
  const mouthW = d2(P[61], P[291]);
  M.push(metric('mouth', 'mw_nw', 'Mouth width : nose width', mouthW / noseW, 'ratio', [1.35, 1.65], 0.4,
    'Mouth corner to corner against nostril-wing width.', [[61, 291], [129, 358]]));
  M.push(metric('mouth', 'mw_face', 'Mouth width : face width', mouthW / W, 'ratio', [0.33, 0.42], 0.1,
    'Mouth corner to corner against cheek width.', [[61, 291], [234, 454]]));
  M.push(metric('mouth', 'lips', 'Upper lip : lower lip height', d2(P[0], P[13]) / d2(P[14], P[17]), 'ratio', [0.45, 0.8], 0.3,
    'Red-lip heights. Works best with a closed, relaxed mouth.', [[0, 13], [14, 17]]));
  const cy = (P[13][1] + P[14][1]) / 2;
  const cornerTilt = (deg(Math.atan2(cy - P[61][1], Math.abs(P[13][0] - P[61][0])))
    + deg(Math.atan2(cy - P[291][1], Math.abs(P[291][0] - P[13][0])))) / 2;
  M.push(metric('mouth', 'ctilt', 'Mouth corner tilt', cornerTilt, '°', [-5, 10], 10,
    'Positive means the corners sit above the lip line, as in a slight smile.', [[61, 13], [291, 13]]));
  M.push(metric('mouth', 'phil', 'Philtrum : chin height', d2(P[2], P[0]) / d2(P[17], P[152]), 'ratio', [0.4, 0.65], 0.25,
    'Nose base to upper lip, against lower lip to chin.', [[2, 0], [17, 152]]));

  // --- Jaw & chin ---
  M.push(metric('jaw', 'jangle', 'Jaw angle (average of both sides)', (angleAt(P[234], P[172], P[152]) + angleAt(P[454], P[397], P[152])) / 2,
    '°', [120, 150], 25, 'Angle at the jaw corner between the cheek and the chin. Approximate: it is read from contour landmarks.',
    [], [[234, 172, 152], [454, 397, 152]]));
  M.push(metric('jaw', 'jw', 'Jaw width : cheek width', d2(P[172], P[397]) / W, 'ratio', [0.7, 0.85], 0.2,
    'Width at the jaw corners against cheek width.', [[172, 397], [234, 454]]));
  M.push(metric('jaw', 'chinw', 'Chin width : mouth width', d2(P[148], P[377]) / mouthW, 'ratio', [0.55, 0.8], 0.3,
    'Chin width against mouth width.', [[148, 377], [61, 291]]));
  M.push(metric('jaw', 'lowh', 'Lower face height : face width', d2(P[2], P[152]) / W, 'ratio', [0.42, 0.55], 0.15,
    'Nose base to chin against cheek width.', [[2, 152], [234, 454]]));
  const jl = d2(P[152], P[172]), jr = d2(P[152], P[397]);
  M.push(metric('jaw', 'jsym', 'Left/right jawline length difference', Math.abs(jl - jr) / ((jl + jr) / 2) * 100, '%', [0, 4], 8,
    'Chin-to-jaw-corner length on each side.', [[152, 172], [152, 397]]));

  const warnings = [];
  if (yaw > 15) warnings.push({ key: 'warn.turned', params: { deg: Math.round(yaw) } });
  return { kind: 'front', yaw, warnings, metrics: M, aspects: group(M) };
}

export function analyzeProfile(lms, w, h) {
  const yaw = estimateYaw(lms, w, h);
  const P0 = toPixels(lms, w, h);
  // Make the forehead-top-to-chin axis vertical.
  const phi = Math.atan2(P0[152][0] - P0[10][0], P0[152][1] - P0[10][1]);
  let P = rotate(P0, phi, P0[10]);
  const facingRight = P[1][0] > P[168][0];
  if (!facingRight) P = P.map((p) => [-p[0], p[1], p[2]]);
  // The visible cheek and jaw are on the side away from where the nose points.
  const [jawV, cheekV] = facingRight ? [172, 234] : [397, 454];

  const noseLen = d2(P[168], P[1]);
  // Signed distance of a point from the nose-tip-to-chin line, positive when in front of it.
  const eLine = (i) => {
    const a = P[1], b = P[175];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    return -((dx * (P[i][1] - a[1]) - dy * (P[i][0] - a[0])) / Math.hypot(dx, dy)) / noseLen * 100;
  };

  const M = [
    metric('profile', 'nasolab', 'Nose-to-lip angle', angleAt(P[1], P[2], P[0]), '°', [90, 115], 20,
      'Angle at the nose base between the nose tip and the upper lip. Approximate: uses the tip, not the columella.',
      [], [[1, 2, 0]]),
    metric('profile', 'convex', 'Profile convexity angle', angleAt(P[9], P[2], P[175]), '°', [160, 178], 15,
      'Brow line, nose base and chin point. 180° would be a perfectly flat profile.', [], [[9, 2, 175]]),
    metric('profile', 'eup', 'Upper lip vs nose-chin line', eLine(0), '% of nose length', [-14, 0], 12,
      'Positive means the lip sticks out in front of the line from nose tip to chin.', [[1, 175]]),
    metric('profile', 'elow', 'Lower lip vs nose-chin line', eLine(17), '% of nose length', [-10, 2], 12,
      'Same line, measured at the lower lip.', [[1, 175]]),
    metric('profile', 'tip', 'Nose tip projection', Math.abs(P[1][0] - P[2][0]) / noseLen, 'ratio', [0.45, 0.65], 0.2,
      'How far the tip sticks out from the nose base, against nose length.', [[2, 1], [168, 1]]),
    metric('profile', 'sjaw', 'Jaw angle (visible side)', angleAt(P[cheekV], P[jawV], P[152]), '°', [120, 150], 25,
      'Angle at the jaw corner on the side facing the camera. Approximate: it is read from contour landmarks.',
      [], [[cheekV, jawV, 152]]),
  ];

  const warnings = [];
  if (yaw < 30) warnings.push({ key: 'warn.notturned', params: { deg: Math.round(yaw) } });
  return { kind: 'profile', yaw, warnings, metrics: M, aspects: group(M) };
}

// Ranking ladder, loosely modelled on the community "PSL" tiers. The tier only reflects how closely the measured
// proportions match the reference ranges; it says nothing about attractiveness or worth.
export const TIERS = [
  { key: 'sub3', min: 0 }, { key: 'sub5', min: 30 }, { key: 'ltn', min: 40 }, { key: 'mtn', min: 45 }, { key: 'htn', min: 55 },
  { key: 'chadlite', min: 70 }, { key: 'chad', min: 75 }, { key: 'adamlite', min: 81 },
  { key: 'trueadam', min: Infinity }, // the theoretical perfect face: shown on the ladder but nobody can reach it
];
export function tierIndex(score) {
  let idx = 0;
  TIERS.forEach((tier, i) => { if (score >= tier.min) idx = i; });
  return idx;
}

// The overall score is the mean of the aspects raised to a power, so the top of the ladder is hard to reach:
// a mean of 75 gives 65, a mean of 90 gives 85, and a mean of 80 gives 72. The area scores are already strict, so the curve is mild.
const OVERALL_POWER = 1.5;
// A weak jaw or eye area holds the whole result back: the weaker the area, the lower the highest score that is possible.
// "below" is the aspect score, "cap" the highest overall score allowed.
const GATED_ASPECTS = ['jaw', 'eyes'];
const GATES = [{ below: 40, cap: 54 }, { below: 55, cap: 69 }, { below: 70, cap: 74 }, { below: 80, cap: 80 }];
const capOf = (score) => GATES.find((g) => score < g.below)?.cap ?? Infinity;

// `scores` maps aspect name to aspect score. Returns the final score and the aspect that capped it, if any.
export function overall(scores) {
  const values = Object.values(scores);
  const raw = Math.round(100 * Math.pow(values.reduce((a, b) => a + b, 0) / values.length / 100, OVERALL_POWER));
  let score = raw, limitedBy = null;
  for (const key of GATED_ASPECTS) {
    if (scores[key] === undefined) continue;
    const cap = capOf(scores[key]);
    if (cap < score) { score = cap; limitedBy = key; }
  }
  return { score, limitedBy };
}
export const overallScore = (scores) => overall(scores).score;
