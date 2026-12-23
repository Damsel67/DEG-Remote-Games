
/* DEG — Automatic lobby and game music + sound effects */

let audioContext = null;
let effectsEnabled = true;
let musicEnabled = true;
let musicTimer = null;
let musicMode = null;
let musicStep = 0;
let musicGain = null;
let effectsGain = null;
let musicRequest = 0;

const lobbyNotes = [
  523, 659, 784, 659,
  587, 698, 880, 698,
  523, 659, 784, 988,
  880, 784, 659, 587
];

const gameNotes = [
  392, 494, 587, 784,
  698, 587, 494, 587,
  440, 554, 659, 880,
  784, 659, 554, 659
];

async function getAudio() {
  if (typeof window === 'undefined') return null;

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return null;

  if (!audioContext) {
    audioContext = new AudioContextClass();

    effectsGain = audioContext.createGain();
    effectsGain.gain.value = effectsEnabled ? 0.85 : 0;
    effectsGain.connect(audioContext.destination);

    musicGain = audioContext.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(audioContext.destination);
  }

  if (audioContext.state !== 'running') {
    await audioContext.resume();
  }

  return audioContext;
}

async function unlockAudio() {
  return getAudio();
}

function playTone(
  frequency,
  duration,
  type = 'sine',
  volume = 0.18,
  delay = 0
) {
  if (!effectsEnabled) return;

  getAudio()
    .then(ctx => {
      if (!ctx || !effectsGain) return;

      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + delay;

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(
        Math.min(volume, 0.28),
        start + 0.018
      );
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        start + duration
      );

      oscillator.connect(gain);
      gain.connect(effectsGain);

      oscillator.start(start);
      oscillator.stop(start + duration + 0.04);
    })
    .catch(() => {});
}

function musicNote(frequency, duration, at, volume) {
  if (!audioContext || !musicGain || !musicEnabled) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(frequency, at);

  gain.gain.setValueAtTime(0.001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.04);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    at + duration
  );

  oscillator.connect(gain);
  gain.connect(musicGain);

  oscillator.start(at);
  oscillator.stop(at + duration + 0.04);
}

function playMusicStep(mode, notes) {
  if (
    !audioContext ||
    audioContext.state !== 'running' ||
    !musicEnabled ||
    musicMode !== mode
  ) return;

  const now = audioContext.currentTime;
  const note = notes[musicStep % notes.length];

  if (mode === 'game') {
    musicNote(note, 0.25, now, 0.085);

    if (musicStep % 2 === 0) {
      musicNote(note / 2, 0.34, now, 0.055);
    }

    if (musicStep % 4 === 0) {
      musicNote(note * 1.5, 0.16, now + 0.04, 0.035);
    }
  } else {
    musicNote(note, 0.31, now, 0.075);

    if (musicStep % 4 === 0) {
      musicNote(note / 2, 0.42, now, 0.05);
    }
  }

  musicStep++;
}

function startMusic(mode = 'lobby') {
  const requestedMode = mode === 'game' ? 'game' : 'lobby';

  // Remember the requested soundtrack even if the browser
  // temporarily blocks audio playback.
  musicMode = requestedMode;
  musicRequest++;

  const request = musicRequest;

  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }

  if (!musicEnabled) return;

  musicStep = 0;

  getAudio()
    .then(ctx => {
      if (
        !ctx ||
        !musicGain ||
        !musicEnabled ||
        request !== musicRequest ||
        musicMode !== requestedMode
      ) return;

      const notes = requestedMode === 'game'
        ? gameNotes
        : lobbyNotes;

      const volume = requestedMode === 'game'
        ? 0.50
       : 0.45;

      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.setTargetAtTime(
        volume,
        ctx.currentTime,
        0.18
      );

      playMusicStep(requestedMode, notes);

      musicTimer = setInterval(() => {
        if (
          !musicEnabled ||
          musicMode !== requestedMode ||
          request !== musicRequest
        ) return;

        playMusicStep(requestedMode, notes);
      }, requestedMode === 'game' ? 290 : 350);
    })
    .catch(() => {
      // The requested mode is retained.
      // The first normal user interaction will retry it.
    });
}

function stopMusic() {
  musicRequest++;

  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }

  if (audioContext && musicGain) {
    musicGain.gain.cancelScheduledValues(audioContext.currentTime);
    musicGain.gain.setTargetAtTime(
      0,
      audioContext.currentTime,
      0.12
    );
  }

  musicMode = null;
}

function setMusicEnabled(enabled) {
  musicEnabled = Boolean(enabled);

  if (!musicEnabled) {
    stopMusic();
  } else if (musicMode) {
    startMusic(musicMode);
  }
}

function setEffectsEnabled(enabled) {
  effectsEnabled = Boolean(enabled);

  if (effectsGain && audioContext) {
    effectsGain.gain.setTargetAtTime(
      effectsEnabled ? 0.85 : 0,
      audioContext.currentTime,
      0.04
    );
  }
}

function retryRequestedMusic() {
  if (!musicEnabled || !musicMode) return;

  const requestedMode = musicMode;

  getAudio()
    .then(ctx => {
      if (
        !ctx ||
        !musicEnabled ||
        musicMode !== requestedMode
      ) return;

      startMusic(requestedMode);
    })
    .catch(() => {});
}

function announceJoin(displayName) {
  if (!effectsEnabled) return;

  playTone(740, 0.12, 'triangle', 0.2);
  playTone(988, 0.16, 'triangle', 0.21, 0.12);

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();

    const message = new SpeechSynthesisUtterance(
      `${displayName} has entered the lobby!`
    );

    message.rate = 1;
    message.pitch = 1.12;
    message.volume = 0.9;

    window.speechSynthesis.speak(message);
  }
}

export const sounds = {
  unlockAudio,
  startMusic,
  stopMusic,
  setMusicEnabled,
  setEffectsEnabled,
  announceJoin,

  click() {
    playTone(520, 0.08, 'triangle', 0.17);
    playTone(780, 0.07, 'sine', 0.14, 0.04);
  },

  hover() {
    playTone(680, 0.05, 'sine', 0.11);
  },

  select() {
    playTone(520, 0.09, 'sine', 0.18);
    playTone(740, 0.1, 'sine', 0.19, 0.08);
    playTone(980, 0.13, 'triangle', 0.17, 0.16);
  },

  gameStart() {
    playTone(440, 0.14, 'triangle', 0.21);
    playTone(554, 0.14, 'triangle', 0.21, 0.14);
    playTone(659, 0.18, 'triangle', 0.22, 0.28);
    playTone(880, 0.3, 'sine', 0.23, 0.42);
  },

  correct() {
    playTone(660, 0.11, 'sine', 0.21);
    playTone(880, 0.14, 'sine', 0.22, 0.11);
    playTone(1100, 0.19, 'triangle', 0.21, 0.23);
  },

  wrong() {
    playTone(260, 0.15, 'sawtooth', 0.18);
    playTone(190, 0.2, 'triangle', 0.19, 0.13);
  },

  victory() {
    playTone(523, 0.16, 'triangle', 0.22);
    playTone(659, 0.16, 'triangle', 0.22, 0.15);
    playTone(784, 0.16, 'triangle', 0.23, 0.3);
    playTone(1047, 0.36, 'triangle', 0.24, 0.45);
  }
};

// Retry audio after ordinary user interactions.
// No dedicated sound-enable button is required.
if (typeof document !== 'undefined') {
  let lastHoverTime = 0;

  document.addEventListener('pointerdown', retryRequestedMusic, true);
  document.addEventListener('keydown', retryRequestedMusic, true);

  document.addEventListener('click', event => {
    const button = event.target.closest(
      "button, [role='button'], .game-card, .feature-card"
    );

    if (!button || button.disabled) return;

    const label = (
      button.innerText ||
      button.getAttribute('aria-label') ||
      ''
    ).toLowerCase();

    if (
      label.includes('start game') ||
      label.includes('play game') ||
      label.includes('enter game')
    ) {
      sounds.gameStart();
    } else if (
      label.includes('answer') ||
      button.classList.contains('answer-option')
    ) {
      sounds.select();
    } else {
      sounds.click();
    }
  }, true);

  document.addEventListener('pointerover', event => {
    const button = event.target.closest(
      "button, [role='button'], .game-card, .feature-card"
    );

    if (
      !button ||
      button.disabled ||
      button.contains(event.relatedTarget)
    ) return;

    const now = Date.now();

    if (now - lastHoverTime < 180) return;

    lastHoverTime = now;
    sounds.hover();
  });
}
