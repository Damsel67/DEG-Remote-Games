
/* DEG — Extra Loud Browser Sound Effects */

let audioContext = null;
let soundEnabled = true;

async function getAudio() {
  if (!soundEnabled) return null;

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return null;

  if (!audioContext) {
    audioContext = new AudioContextClass();
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  return audioContext;
}

async function tone(
  frequency,
  duration,
  type = "sine",
  volume = 0.23,
  delay = 0
) {
  const ctx = await getAudio();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  const start = ctx.currentTime + delay;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);

  gain.gain.setValueAtTime(0.001, start);

  gain.gain.exponentialRampToValueAtTime(
    Math.min(volume, 0.3),
    start + 0.015
  );

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    start + duration
  );

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

export const sounds = {
  click() {
    tone(520, 0.09, "triangle", 0.23);
    tone(780, 0.08, "sine", 0.19, 0.04);
  },

  hover() {
    tone(680, 0.06, "sine", 0.14);
  },

  select() {
    tone(520, 0.1, "sine", 0.22);
    tone(740, 0.12, "sine", 0.23, 0.09);
    tone(980, 0.15, "triangle", 0.21, 0.18);
  },

  gameStart() {
    tone(440, 0.16, "triangle", 0.25);
    tone(554, 0.16, "triangle", 0.25, 0.15);
    tone(659, 0.2, "triangle", 0.27, 0.3);
    tone(880, 0.35, "sine", 0.26, 0.45);
  },

  correct() {
    tone(660, 0.12, "sine", 0.25);
    tone(880, 0.16, "sine", 0.27, 0.12);
    tone(1100, 0.22, "triangle", 0.25, 0.25);
  },

  wrong() {
    tone(260, 0.16, "sawtooth", 0.20);
    tone(190, 0.22, "triangle", 0.22, 0.14);
  },

  victory() {
    tone(523, 0.18, "triangle", 0.25);
    tone(659, 0.18, "triangle", 0.26, 0.17);
    tone(784, 0.18, "triangle", 0.27, 0.34);
    tone(1047, 0.4, "triangle", 0.28, 0.51);
  }
};

/* Button click sounds */

document.addEventListener("click", (event) => {
  const button = event.target.closest(
    "button, [role='button'], .game-card, .feature-card"
  );

  if (!button || button.disabled) return;

  const label = (
    button.innerText ||
    button.getAttribute("aria-label") ||
    ""
  ).toLowerCase();

  if (
    label.includes("start game") ||
    label.includes("play game") ||
    label.includes("enter game")
  ) {
    sounds.gameStart();
  } else if (
    label.includes("answer") ||
    button.classList.contains("answer-option")
  ) {
    sounds.select();
  } else {
    sounds.click();
  }
}, true);

/* Button hover sounds */

let lastHoverTime = 0;

document.addEventListener("pointerover", (event) => {
  const button = event.target.closest(
    "button, [role='button'], .game-card, .feature-card"
  );

  if (!button || button.disabled) return;

  // Prevent repeated sounds while moving inside the same button
  if (button.contains(event.relatedTarget)) return;

  const now = Date.now();

  if (now - lastHoverTime < 180) return;

  lastHoverTime = now;
  sounds.hover();
});
