
// Head tilt detection and answer selection logic.

export const HEAD_TILT_THRESHOLD = 0.10;
export const HEAD_TILT_STABLE_FRAMES = 5;

// Get the angle of the eye line.
export function getEyeLineAngle(faceLandmarks) {
  if (!faceLandmarks || !faceLandmarks[33] || !faceLandmarks[263]) {
    return null;
  }

  const leftEye = faceLandmarks[33];
  const rightEye = faceLandmarks[263];

  return Math.atan2(
    rightEye.y - leftEye.y,
    rightEye.x - leftEye.x
  );
}

// Compare the current head angle with the neutral calibrated angle.
export function getTiltDirection(
  faceLandmarks,
  threshold = HEAD_TILT_THRESHOLD,
  neutralAngle = 0
) {
  const angle = getEyeLineAngle(faceLandmarks);

  if (angle === null) return null;

  const delta = Math.atan2(
    Math.sin(angle - neutralAngle),
    Math.cos(angle - neutralAngle)
  );

  // Corrected direction mapping:
  // Positive angle movement = LEFT
  // Negative angle movement = RIGHT
  if (delta > threshold) return 'left';
  if (delta < -threshold) return 'right';

  return null;
}

// Ensure the detected direction stays consistent across frames.
export function countStableDirection(
  previousDirection,
  previousFrames,
  direction
) {
  if (!direction) {
    return {
      direction: null,
      frames: 0,
      stable: false
    };
  }

  const frames =
    direction === previousDirection
      ? previousFrames + 1
      : 1;

  return {
    direction,
    frames,
    stable: frames >= HEAD_TILT_STABLE_FRAMES
  };
}

// Convert head movement into the corresponding answer option.
export function getHeadTiltOption(direction) {
  if (direction === 'left') return 0;
  if (direction === 'right') return 1;

  return null;
}
