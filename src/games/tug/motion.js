// Pure maths for the DEG tug-of-war scene.
// Handles fighter poses, rope positioning, rope tension and easing.

export const GROUND = 300;
export const ROPE_Y = 214;

// Hand grip positions in each fighter's local coordinate system.
export const GRIP_F = 38;
export const GRIP_B = 22;

export const MAX_ARM = 80;
export const MIN_ARM = 12;

export const clamp = (value, min, max) =>
  Math.min(max, Math.max(min, value));

export const lerp = (start, end, amount) =>
  start + (end - start) * amount;

export const easeOut = (value) => {
  const t = clamp(value, 0, 1);
  return 1 - Math.pow(1 - t, 3);
};

export const easeOutBack = (value) => {
  const t = clamp(value, 0, 1);
  const c1 = 1.9;
  const c3 = c1 + 1;

  return (
    1 +
    c3 * Math.pow(t - 1, 3) +
    c1 * Math.pow(t - 1, 2)
  );
};

export const easeInOut = (value) => {
  const t = clamp(value, 0, 1);

  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

// Calculates rope height at any horizontal world position.
// The rope sags naturally when slack and vibrates under tension.
export function ropeHeight(
  x,
  {
    xL,
    xR,
    slack = 0,
    t = 0,
    T = 0,
    low = 0
  } = {}
) {
  const width = Math.max(1, xR - xL);
  const u = clamp((x - xL) / width, 0, 1);

  // Maximum sag occurs at the centre of the rope.
  const profile = 4 * u * (1 - u);

  // Rope vibration decreases near the grip points.
  const vibration =
    Math.sin(t * 38 + x * 0.09) *
    T *
    T *
    1.7 *
    (0.35 + profile);

  const sag = slack * profile;

  const normalY = ROPE_Y + sag + vibration;

  // When a team wins, the rope drops toward the ground.
  return lerp(
    normalY,
    GROUND - 7,
    clamp(low, 0, 1)
  );
}

// Calculates the basic fighter body position.
// Coordinates are local to the fighter's feet.
// The fighter faces positive X.
function geo(lean) {
  const hip = {
    x: -6 - 24 * lean,
    y: -62 + 12 * Math.max(lean, 0)
  };

  const sh = {
    x: hip.x - 46 * Math.sin(lean),
    y: hip.y - 46 * Math.cos(lean)
  };

  return { hip, sh };
}

const mid = (a, b) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2
});

const distance = (a, b) =>
  Math.hypot(b.x - a.x, b.y - a.y);

// Keeps an arm within its natural reach.
function limitArm(start, target, maxLength) {
  const dx = target.x - start.x;
  const dy = target.y - start.y;
  const length = Math.hypot(dx, dy);

  if (length <= maxLength || length === 0) {
    return { ...target };
  }

  const scale = maxLength / length;

  return {
    x: start.x + dx * scale,
    y: start.y + dy * scale
  };
}

// Finds an elbow position between shoulder and hand.
function elbowPosition(start, hand, side = 1, bend = 12) {
  const centre = mid(start, hand);
  const dx = hand.x - start.x;
  const dy = hand.y - start.y;
  const length = Math.max(1, Math.hypot(dx, dy));

  return {
    x: centre.x - (dy / length) * bend * side,
    y: centre.y + (dx / length) * bend * side
  };
}

// Solves the full fighter pose.
//
// Modes:
// pull = gripping the rope
// win  = celebrating
// fall = losing and falling backward
export function solvePose({
  lean = 0,
  ropeFy = 0,
  ropeBy = 0,
  mode = 'pull',
  t = 0,
  i = 0,
  E = 0
} = {}) {
  let l = clamp(lean, -0.8, 1.1);
  let body = geo(l);

  if (mode === 'pull') {
    // Adjust body lean if the arms cannot reach the rope.
    // This keeps the hands close to their intended grip points.
    for (let n = 0; n < 40; n++) {
      const frontTarget = {
        x: GRIP_F,
        y: ropeFy
      };

      const backTarget = {
        x: GRIP_B,
        y: ropeBy
      };

      const frontDistance = distance(body.sh, frontTarget);
      const backDistance = distance(body.sh, backTarget);

      if (
        frontDistance <= MAX_ARM &&
        backDistance <= MAX_ARM
      ) {
        break;
      }

      if (l <= -0.45) break;

      l -= 0.025;
      body = geo(l);
    }
  }

  const { hip, sh } = body;

  // Subtle leg movement while pulling.
  const lift =
    mode === 'pull'
      ? Math.max(
          0,
          Math.sin(t * 5 + i * 0.9)
        ) * 5 * E
      : 0;

  const ff = {
    x: 14 + 16 * l,
    y: 0
  };

  const bf = {
    x: -22 - 22 * l,
    y: -lift
  };

  const frontMid = mid(hip, ff);
  const backMid = mid(hip, bf);

  const kf = {
    x: frontMid.x + 9,
    y: frontMid.y - 2
  };

  const kb = {
    x: backMid.x - 3,
    y: backMid.y + 4
  };

  const sF = {
    x: sh.x + 4,
    y: sh.y + 2
  };

  const sB = {
    x: sh.x - 4,
    y: sh.y + 2
  };

  let handF;
  let handB;
  let elF;
  let elB;

  if (mode === 'win') {
    const wave = Math.sin(t * 9 + i) * 6;

    handF = {
      x: sh.x + 24,
      y: sh.y - 50 + wave
    };

    handB = {
      x: sh.x - 12,
      y: sh.y - 54 - wave
    };

    elF = elbowPosition(sF, handF, 1, 10);
    elB = elbowPosition(sB, handB, -1, 10);

  } else if (mode === 'fall') {
    const wave = Math.sin(t * 14 + i) * 8;

    handF = {
      x: sh.x + 34,
      y: sh.y + 16 + wave
    };

    handB = {
      x: sh.x + 22,
      y: sh.y - 8 - wave
    };

    elF = elbowPosition(sF, handF, 1, 10);
    elB = elbowPosition(sB, handB, -1, 8);

  } else {
    // The two hands use the exact rope grip coordinates.
    // Do not add offsets here: TugArena positions the rope
    // using these same grip positions.
    const frontTarget = {
      x: GRIP_F,
      y: ropeFy
    };

    const backTarget = {
      x: GRIP_B,
      y: ropeBy
    };

    handF = limitArm(sF, frontTarget, MAX_ARM);
    handB = limitArm(sB, backTarget, MAX_ARM);

    const bend = (start, hand) => {
      const reach = distance(start, hand);
      const ratio = clamp(reach / MAX_ARM, 0, 1);

      return 6 + 14 * (1 - ratio);
    };

    elF = elbowPosition(
      sF,
      handF,
      1,
      bend(sF, handF)
    );

    elB = elbowPosition(
      sB,
      handB,
      -1,
      bend(sB, handB)
    );
  }

  // Head follows the torso with subtle movement.
  const wobble = Math.sin(t * 8 + i) * 0.08 * E;
  const angle = l * 0.7 + wobble;

  const head = {
    x: sh.x - 27 * Math.sin(angle),
    y: sh.y - 27 * Math.cos(angle),
    rot: -l * 35 + wobble * 30
  };

  return {
    lean: l,
    hip,
    sh,
    head,
    ff,
    bf,
    kf,
    kb,
    sF,
    sB,
    handF,
    handB,
    elF,
    elB
  };
}