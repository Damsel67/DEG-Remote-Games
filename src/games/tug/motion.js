// Pure maths for the tug-of-war scene: pose solver, rope shape, easing.
export const GROUND = 300;
export const ROPE_Y = 214;
export const GRIP_F = 38; // front hand distance ahead of the feet
export const GRIP_B = 22; // back hand
export const MAX_ARM = 80;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeOutBack = (t) => {
  const c1 = 1.9, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

// Rope height (world y) at world x. Slack makes it sag; tension makes it hum.
export function ropeHeight(x, { xL, xR, slack, t, T, low }) {
  const u = clamp((x - xL) / Math.max(1, xR - xL), 0, 1);
  const prof = 4 * u * (1 - u);
  const y = ROPE_Y + slack * prof + Math.sin(t * 38 + x * 0.09) * T * T * 1.7 * (0.35 + prof);
  return lerp(y, GROUND - 7, low);
}

const geo = (l) => {
  const hip = { x: -6 - 24 * l, y: -62 + 12 * Math.max(l, 0) };
  const sh = { x: hip.x - 46 * Math.sin(l), y: hip.y - 46 * Math.cos(l) };
  return { hip, sh };
};

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Everything is in the fighter's local space: feet at (0,0), facing +x.
// mode: 'pull' (hands on the rope), 'win' (arms up), 'fall' (flailing).
export function solvePose({ lean, ropeFy, ropeBy, mode = 'pull', t = 0, i = 0, E = 0 }) {
  let l = lean;
  let g = geo(l);
  if (mode === 'pull') {
    // Lean back only as far as the arms can reach: the rope limits the lean.
    for (let n = 0; n < 30; n++) {
      const d = Math.hypot(GRIP_F - g.sh.x, ropeFy - g.sh.y);
      if (d <= MAX_ARM || l < -0.45) break;
      l -= 0.03;
      g = geo(l);
    }
  }
  const { hip, sh } = g;
  const lift = mode === 'pull' ? Math.max(0, Math.sin(t * 5 + i * 0.9)) * 5 * E : 0;
  const ff = { x: 14 + 16 * l, y: 0 };
  const bf = { x: -22 - 22 * l, y: -lift };
  const kf = { x: mid(hip, ff).x + 9, y: mid(hip, ff).y - 2 };
  const kb = { x: mid(hip, bf).x - 3, y: mid(hip, bf).y + 4 };

  let handF, handB, elF, elB;
  const sF = { x: sh.x + 4, y: sh.y + 2 };
  const sB = { x: sh.x - 4, y: sh.y + 2 };
  if (mode === 'win') {
    const w = Math.sin(t * 9 + i) * 6;
    handF = { x: sh.x + 24, y: sh.y - 50 + w };
    handB = { x: sh.x - 12, y: sh.y - 54 - w };
    elF = { x: mid(sF, handF).x + 10, y: mid(sF, handF).y + 4 };
    elB = { x: mid(sB, handB).x - 10, y: mid(sB, handB).y + 4 };
  } else if (mode === 'fall') {
    const w = Math.sin(t * 14 + i) * 8;
    handF = { x: sh.x + 34, y: sh.y + 16 + w };
    handB = { x: sh.x + 22, y: sh.y - 8 - w };
    elF = { x: mid(sF, handF).x, y: mid(sF, handF).y + 10 };
    elB = { x: mid(sB, handB).x, y: mid(sB, handB).y - 8 };
  } else {
    handF = { x: GRIP_F, y: ropeFy };
    handB = { x: GRIP_B, y: ropeBy };
    const bend = (s, h) => 6 + 14 * (1 - clamp(Math.hypot(h.x - s.x, h.y - s.y) / MAX_ARM, 0, 1));
    elF = { x: mid(sF, handF).x - 3, y: mid(sF, handF).y + bend(sF, handF) };
    elB = { x: mid(sB, handB).x - 3, y: mid(sB, handB).y + bend(sB, handB) };
  }
  const wob = Math.sin(t * 8 + i) * 0.08 * E;
  const ang = l * 0.7 + wob;
  const head = { x: sh.x - 27 * Math.sin(ang), y: sh.y - 27 * Math.cos(ang), rot: -l * 35 + wob * 30 };
  return { lean: l, hip, sh, head, ff, bf, kf, kb, sF, sB, handF, handB, elF, elB };
}
