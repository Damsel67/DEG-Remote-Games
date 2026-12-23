/* DEG — lobby/game music, join announcements and sound effects.
   Browsers require a user gesture before audio can start. */

let audioContext = null;
let effectsEnabled = true;
let musicEnabled = true;
let musicTimer = null;
let musicMode = null;
let musicStep = 0;
let musicGain = null;
let effectsGain = null;

const lobbyNotes = [523,659,784,659,587,698,880,698,523,659,784,988,880,784,659,587];
const gameNotes = [392,494,587,784,698,587,494,587,440,554,659,880,784,659,554,659];

async function getAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) {
    audioContext = new AudioContextClass();
    effectsGain = audioContext.createGain();
    effectsGain.gain.value = effectsEnabled ? 0.72 : 0;
    effectsGain.connect(audioContext.destination);
    musicGain = audioContext.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(audioContext.destination);
  }
  if (audioContext.state === 'suspended') await audioContext.resume();
  return audioContext;
}

async function unlockAudio() {
  return getAudio();
}

function playTone(frequency, duration, type = 'sine', volume = 0.18, delay = 0) {
  if (!effectsEnabled) return;
  getAudio().then(ctx => {
    if (!ctx || !effectsGain) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, Math.min(volume, 0.28)), start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(effectsGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  }).catch(() => {});
}

function musicNote(frequency, duration, at) {
  if (!audioContext || !musicGain || !musicEnabled) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(0.001, at);
  gain.gain.linearRampToValueAtTime(0.045, at + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  oscillator.connect(gain);
  gain.connect(musicGain);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.03);
}

function startMusic(mode = 'lobby') {
  musicMode = mode;
  if (!musicEnabled) return;
  getAudio().then(ctx => {
    if (!ctx || !musicGain || !musicEnabled) return;
    if (musicTimer) clearInterval(musicTimer);
    musicStep = 0;
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setTargetAtTime(0.16, ctx.currentTime, 0.35);
    const notes = mode === 'game' ? gameNotes : lobbyNotes;
    const playStep = () => {
      if (!musicEnabled || !audioContext) return;
      const now = audioContext.currentTime;
      const note = notes[musicStep % notes.length];
      musicNote(note, 0.28, now);
      if (musicStep % 4 === 0) musicNote(note / 2, 0.42, now);
      musicStep++;
    };
    playStep();
    musicTimer = setInterval(playStep, mode === 'game' ? 310 : 390);
  }).catch(() => {});
}

function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  if (audioContext && musicGain) {
    musicGain.gain.cancelScheduledValues(audioContext.currentTime);
    musicGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.25);
  }
  musicMode = null;
}

function setMusicEnabled(enabled) {
  musicEnabled = Boolean(enabled);
  if (!musicEnabled) stopMusic();
  else if (musicMode) startMusic(musicMode);
}

function setEffectsEnabled(enabled) {
  effectsEnabled = Boolean(enabled);
  if (effectsGain && audioContext) {
    effectsGain.gain.setTargetAtTime(effectsEnabled ? 0.72 : 0, audioContext.currentTime, 0.04);
  }
}

function announceJoin(displayName) {
  if (!effectsEnabled) return;
  playTone(740, 0.12, 'triangle', 0.18);
  playTone(988, 0.16, 'triangle', 0.18, 0.12);
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const message = new SpeechSynthesisUtterance(`${displayName} has entered the lobby!`);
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
    playTone(520, 0.08, 'triangle', 0.15);
    playTone(780, 0.07, 'sine', 0.12, 0.04);
  },
  hover() { playTone(680, 0.05, 'sine', 0.09); },
  select() {
    playTone(520, 0.09, 'sine', 0.16);
    playTone(740, 0.1, 'sine', 0.17, 0.08);
    playTone(980, 0.13, 'triangle', 0.15, 0.16);
  },
  gameStart() {
    playTone(440, 0.14, 'triangle', 0.19);
    playTone(554, 0.14, 'triangle', 0.19, 0.14);
    playTone(659, 0.18, 'triangle', 0.2, 0.28);
    playTone(880, 0.3, 'sine', 0.2, 0.42);
  },
  correct() {
    playTone(660, 0.11, 'sine', 0.19);
    playTone(880, 0.14, 'sine', 0.2, 0.11);
    playTone(1100, 0.19, 'triangle', 0.19, 0.23);
  },
  wrong() {
    playTone(260, 0.15, 'sawtooth', 0.16);
    playTone(190, 0.2, 'triangle', 0.17, 0.13);
  },
  victory() {
    playTone(523, 0.16, 'triangle', 0.2);
    playTone(659, 0.16, 'triangle', 0.2, 0.15);
    playTone(784, 0.16, 'triangle', 0.21, 0.3);
    playTone(1047, 0.36, 'triangle', 0.22, 0.45);
  }
};

if (typeof document !== 'undefined') {
  document.addEventListener('click', event => {
    const button = event.target.closest("button, [role='button'], .game-card, .feature-card");
    if (!button || button.disabled || button.classList.contains('sound-control')) return;
    const label = (button.innerText || button.getAttribute('aria-label') || '').toLowerCase();
    if (label.includes('start game') || label.includes('play game') || label.includes('enter game')) sounds.gameStart();
    else if (label.includes('answer') || button.classList.contains('answer-option')) sounds.select();
    else sounds.click();
  }, true);

  let lastHoverTime = 0;
  document.addEventListener('pointerover', event => {
    const button = event.target.closest("button, [role='button'], .game-card, .feature-card");
    if (!button || button.disabled || button.contains(event.relatedTarget)) return;
    const now = Date.now();
    if (now - lastHoverTime < 180) return;
    lastHoverTime = now;
    sounds.hover();
  });
}
