
/* DEG Remote Games Sound Engine
   Background music, interface sounds and voice announcements.
   No external audio files required.
*/

let audioContext = null;
let musicTimer = null;
let musicMode = null;
let musicStep = 0;
let musicGain = null;
let effectsGain = null;

let settings = {
  music: true,
  scrolling: true,
  effects: true,
};

// Background music patterns
const patterns = {
  lobby: {
    tempo: 430,
    notes: [
      392, 494, 587, 494,
      440, 523, 659, 523,
      392, 494, 587, 784,
      659, 587, 494, 440,
    ],
    wave: "triangle",
    volume: 0.105,
  },

  game: {
    tempo: 245,
    notes: [
      196, 196, 262, 330,
      294, 262, 220, 220,
      294, 349, 330, 294,
      247, 247, 330, 392,
    ],
    wave: "sawtooth",
    volume: 0.13,
  },
};

// Create audio context
function getContext() {
  if (typeof window === "undefined") return null;

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return null;

  if (!audioContext) {
    audioContext = new AudioContextClass();

    musicGain = audioContext.createGain();
    effectsGain = audioContext.createGain();

    musicGain.gain.value = settings.music ? 0.9 : 0;
    effectsGain.gain.value =
      settings.effects || settings.scrolling ? 0.8 : 0;

    musicGain.connect(audioContext.destination);
    effectsGain.connect(audioContext.destination);
  }

  return audioContext;
}

// Play a sound tone
function tone(
  frequency,
  duration = 0.16,
  volume = 0.12,
  wave = "sine",
  destination = null,
  delay = 0
) {
  const ctx = getContext();
  if (!ctx) return;

  const output = destination || effectsGain;
  if (!output) return;

  const start = ctx.currentTime + delay;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.001, volume),
    start + 0.02
  );
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    start + duration
  );

  oscillator.connect(gain);
  gain.connect(output);

  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

// Stop background music
function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
  }

  musicTimer = null;
  musicMode = null;

  if (musicGain && audioContext) {
    musicGain.gain.cancelScheduledValues(
      audioContext.currentTime
    );

    musicGain.gain.setTargetAtTime(
      0,
      audioContext.currentTime,
      0.08
    );
  }
}

// Start lobby or game music
function startMusic(mode = "lobby") {
  if (!settings.music || !patterns[mode]) {
    stopMusic();
    return;
  }

  const ctx = getContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  if (musicMode === mode && musicTimer !== null) {
    return;
  }

  stopMusic();

  musicMode = mode;
  musicStep = 0;

  const pattern = patterns[mode];

  musicGain.gain.setTargetAtTime(
    0.9,
    ctx.currentTime,
    0.12
  );

  function playStep() {
    if (!settings.music || musicMode !== mode) return;

    const note =
      pattern.notes[musicStep % pattern.notes.length];

    tone(
      note,
      mode === "lobby" ? 0.27 : 0.16,
      pattern.volume,
      pattern.wave,
      musicGain
    );

    if (musicStep % 4 === 0) {
      tone(
        note / 2,
        0.32,
        pattern.volume * 0.42,
        "sine",
        musicGain
      );
    }

    musicStep++;
  }

  playStep();

  musicTimer = window.setInterval(
    playStep,
    pattern.tempo
  );
}

// Unlock audio after a user interaction
function unlock() {
  const ctx = getContext();

  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
}

// Update sound settings
function setSettings(next = {}) {
  settings = {
    ...settings,
    ...next,
  };

  const ctx = getContext();

  if (ctx) {
    musicGain.gain.setTargetAtTime(
      settings.music ? 0.9 : 0,
      ctx.currentTime,
      0.08
    );

    effectsGain.gain.setTargetAtTime(
      settings.effects || settings.scrolling ? 0.8 : 0,
      ctx.currentTime,
      0.08
    );
  }

  if (!settings.music) {
    stopMusic();
  }
}

// Interface hover sound
function hover() {
  if (!settings.scrolling) return;

  tone(720, 0.045, 0.035, "sine");
}

// Scrolling sound
function scroll() {
  if (!settings.scrolling) return;

  tone(360, 0.035, 0.018, "sine");
}

// Selection sound
function select() {
  if (!settings.scrolling) return;

  tone(560, 0.07, 0.07, "triangle");

  tone(
    820,
    0.08,
    0.045,
    "sine",
    effectsGain,
    0.045
  );
}

// Welcome voice announcement
function welcome(name = "Player") {
  const playerName = String(name || "Player").slice(0, 32);

  if (settings.effects) {
    tone(523, 0.14, 0.13, "sine");
    tone(659, 0.16, 0.13, "sine", effectsGain, 0.12);
    tone(784, 0.22, 0.15, "sine", effectsGain, 0.25);
  }

  if (
    typeof window !== "undefined" &&
    window.speechSynthesis &&
    settings.effects
  ) {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(
      `Welcome, ${playerName}!`
    );

    utterance.rate = 0.88;
    utterance.pitch = 1.05;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);
  }
}

// Export all sound functions
export const sounds = {
  unlock,
  setSettings,
  startMusic,
  stopMusic,
  hover,
  scroll,
  select,
  welcome,
};

export default sounds;
