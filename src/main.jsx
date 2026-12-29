import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QRCodeSVG } from 'qrcode.react';
import {
  Gamepad2, Users, Trophy, Plus, Play, ArrowLeft, Copy,
  Settings, Sparkles, Check, BookOpen, Shuffle, UserRound,
  Clock
} from 'lucide-react';
import './style.css';
import './lobby-updates.css';
import { supabase } from './supabase.js';
import { sounds } from './sounds.js';
import HeadTiltGame from './games/head-tilt/HeadTiltGame.jsx';

const HEAD_TILT_STARTER_QUESTIONS = [
  { id: 'head-tilt-starter-01', q: "How many months have 28 days?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["1 month", "12 months"], answer: 1 },
  { id: 'head-tilt-starter-02', q: "What gets bigger the more you remove from it?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["A hole", "A mountain"], answer: 0 },
  { id: 'head-tilt-starter-03', q: "Which is heavier: 1kg of cotton or 1kg of iron?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Cotton", "They weigh the same"], answer: 1 },
  { id: 'head-tilt-starter-04', q: "What has a head and a tail but no body?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["A snake", "A coin"], answer: 1 },
  { id: 'head-tilt-starter-05', q: "If you overtake the person in second place, what position are you in?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["First place", "Second place"], answer: 1 },
  { id: 'head-tilt-starter-06', q: "What is the English word that ends with \"MT\"?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Dreamt", "Bright"], answer: 0 },
  { id: 'head-tilt-starter-07', q: "How many times can you subtract 5 from 25?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Once", "Five times"], answer: 0 },
  { id: 'head-tilt-starter-08', q: "What has a thumb and four fingers but is not alive?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["A glove", "A mannequin"], answer: 0 },
  { id: 'head-tilt-starter-09', q: "What is always in front of you but cannot be seen?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Your shadow", "The future"], answer: 1 },
  { id: 'head-tilt-starter-10', q: "Which animal has three hearts?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Shark", "Octopus"], answer: 1 },
  { id: 'head-tilt-starter-11', q: "If a rooster lays an egg on a rooftop, which side will it roll down?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Neither side", "The left side"], answer: 0 },
  { id: 'head-tilt-starter-12', q: "What has 13 hearts but no other organs?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["A human", "A deck of cards"], answer: 1 },
  { id: 'head-tilt-starter-13', q: "What comes once in a year, twice in a week, but never in a day?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["The letter A", "The letter E"], answer: 1 },
  { id: 'head-tilt-starter-14', q: "How many sides does a circle have?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Two", "Four"], answer: 0 },
  { id: 'head-tilt-starter-15', q: "What can you catch but cannot throw?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["A ball", "A cold"], answer: 1 },
  { id: 'head-tilt-starter-16', q: "Which animal can taste with its feet?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Butterfly", "Parrot"], answer: 0 },
  { id: 'head-tilt-starter-17', q: "What has a ring but no finger?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["A bracelet", "A telephone"], answer: 1 },
  { id: 'head-tilt-starter-18', q: "If you have 6 eggs and break 2, fry 2 and eat 2, how many eggs remain?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["2", "4"], answer: 1 },
  { id: 'head-tilt-starter-19', q: "Which continent lies in all four hemispheres?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Asia", "Africa"], answer: 1 },
  { id: 'head-tilt-starter-20', q: "What can run but never walks?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Water", "A human"], answer: 0 },
  { id: 'head-tilt-starter-21', q: "Which letter of the alphabet contains the most water?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["C", "W"], answer: 0 },
  { id: 'head-tilt-starter-22', q: "What has an endless supply of letters but starts empty?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["A notebook", "A mailbox"], answer: 1 },
  { id: 'head-tilt-starter-23', q: "What is so fragile that saying its name breaks it?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Silence", "Glass"], answer: 0 },
  { id: 'head-tilt-starter-24', q: "How many animals of each kind did Moses take into the ark?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Two", "None"], answer: 1 },
  { id: 'head-tilt-starter-25', q: "What belongs to you, but your friends use it more than you do?", category: 'Riddles & General Knowledge', difficulty: 'Easy', options: ["Your phone", "Your name"], answer: 1 },
];

const TUG_STARTER_QUESTIONS = [
  { id: 'tug-starter-01', q: "What can travel around the world while staying in one corner?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["A map", "A stamp", "A plane", "A compass"], answer: 1 },
  { id: 'tug-starter-02', q: "The more you take, the more you leave behind. What are they?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Pictures", "Footsteps", "Money", "Memories"], answer: 1 },
  { id: 'tug-starter-03', q: "What has a neck but no head?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["A bottle", "A shirt", "A giraffe", "A guitar"], answer: 0 },
  { id: 'tug-starter-04', q: "What has many teeth but cannot bite?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["A shark", "A comb", "A crocodile", "A zipper"], answer: 1 },
  { id: 'tug-starter-05', q: "What belongs to you but other people use it more than you do?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Your money", "Your phone", "Your name", "Your clothes"], answer: 2 },
  { id: 'tug-starter-06', q: "What has one eye but cannot see?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["A needle", "A potato", "A camera", "A storm"], answer: 0 },
  { id: 'tug-starter-07', q: "What can you break without touching it?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["A glass", "A promise", "A plate", "A stick"], answer: 1 },
  { id: 'tug-starter-08', q: "What goes up but never comes down?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["A balloon", "Smoke", "Your age", "An elevator"], answer: 2 },
  { id: 'tug-starter-09', q: "What has cities but no houses, forests but no trees, and rivers but no water?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["A dream", "A map", "A painting", "A book"], answer: 1 },
  { id: 'tug-starter-10', q: "What can fill a room but takes up no space?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Smoke", "Furniture", "Light", "Water"], answer: 2 },
  { id: 'tug-starter-11', q: "A farmer has 17 sheep. All but 9 run away. How many are left?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["8", "9", "17", "0"], answer: 1 },
  { id: 'tug-starter-12', q: "If two's company and three's a crowd, what are four and five?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Nine", "Eight", "A crowd", "Forty-five"], answer: 0 },
  { id: 'tug-starter-13', q: "A plane crashes on the border of two countries. Where do they bury the survivors?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Country A", "Country B", "At the border", "They don't bury survivors"], answer: 3 },
  { id: 'tug-starter-14', q: "There are 10 fish in a tank. Two drown. How many are left?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["8", "10", "2", "0"], answer: 1 },
  { id: 'tug-starter-15', q: "If you overtake the person in second place in a race, what position are you in?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["First", "Second", "Third", "Fourth"], answer: 1 },
  { id: 'tug-starter-16', q: "A doctor gives you three pills and tells you to take one every 30 minutes. How long will it take to finish them?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["30 minutes", "60 minutes", "90 minutes", "120 minutes"], answer: 1 },
  { id: 'tug-starter-17', q: "How many times can you subtract 10 from 100?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Once", "Twice", "Ten times", "Unlimited times"], answer: 0 },
  { id: 'tug-starter-18', q: "What number comes next: 2, 4, 8, 16, 32, ___?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["48", "54", "64", "72"], answer: 2 },
  { id: 'tug-starter-19', q: "If 5 machines make 5 toys in 5 minutes, how long will 100 machines take to make 100 toys?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["5 minutes", "20 minutes", "50 minutes", "100 minutes"], answer: 0 },
  { id: 'tug-starter-20', q: "A man has four daughters, and each daughter has one brother. How many children does he have?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["4", "5", "8", "9"], answer: 1 },
  { id: 'tug-starter-21', q: "Which animal can sleep standing up?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Horse", "Dog", "Rabbit", "Cat"], answer: 0 },
  { id: 'tug-starter-22', q: "Which of these animals has three hearts?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Shark", "Octopus", "Dolphin", "Crocodile"], answer: 1 },
  { id: 'tug-starter-23', q: "What is a group of crows called?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["A crowd", "A murder", "A team", "A flock"], answer: 1 },
  { id: 'tug-starter-24', q: "Which fruit has its seeds on the outside?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Mango", "Orange", "Strawberry", "Banana"], answer: 2 },
  { id: 'tug-starter-25', q: "Which animal's fingerprints are remarkably similar to human fingerprints?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Koala", "Lion", "Elephant", "Panda"], answer: 0 },
  { id: 'tug-starter-26', q: "Which of these animals cannot jump?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Kangaroo", "Elephant", "Rabbit", "Frog"], answer: 1 },
  { id: 'tug-starter-27', q: "What is the only mammal capable of true sustained flight?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Flying squirrel", "Bat", "Penguin", "Ostrich"], answer: 1 },
  { id: 'tug-starter-28', q: "Which planet rotates almost on its side?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Mars", "Saturn", "Uranus", "Mercury"], answer: 2 },
  { id: 'tug-starter-29', q: "What is the fear of long words humorously called?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["Claustrophobia", "Hippopotomonstrosesquipedaliophobia", "Acrophobia", "Arachnophobia"], answer: 1 },
  { id: 'tug-starter-30', q: "Which came first, the chicken or the egg?", category: 'Brain Teasers & Fun Trivia', difficulty: 'Medium', options: ["The chicken", "The egg", "Both at once", "Neither"], answer: 1 },
];

const initialQuestionBanks = { tug: TUG_STARTER_QUESTIONS, mine: [], tilt: HEAD_TILT_STARTER_QUESTIONS };

const games = [
  { id: 'tug', name: 'Tug of War', desc: 'Answer correctly to pull the rope towards your team.', tag: 'TEAM BATTLE', emoji: '🪢' },
  { id: 'mine', name: 'Mine Detection', desc: 'Choose the safe answers and make it across the minefield.', tag: 'RISK & REWARD', emoji: '💣' },
  { id: 'tilt', name: 'Head Tilt Quiz', desc: 'Vote for a representative and answer using head movements.', tag: 'FACE-OFF', emoji: '🤪' }
];

const ROUND_TIME = 10;
const REVEAL_TIME = 3000;
const WINNING_SCORE = 5;

const makeAvatar = (name, index = 0) => ({
  initial: (name.trim()[0] || '?').toUpperCase(),
  variant: index % 4
});

/* =========================================
   GAME SOUND EFFECTS
========================================= */

let gameAudioContext = null;

function playGameSound(type = 'reveal') {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!gameAudioContext) gameAudioContext = new AudioContextClass();

    if (gameAudioContext.state === 'suspended') {
      gameAudioContext.resume().catch(() => {});
    }

    const ctx = gameAudioContext;
    const now = ctx.currentTime;

    function tone(frequency, start, duration, volume = 0.15, wave = 'sine') {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(frequency, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(volume, now + start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(now + start);
      oscillator.stop(now + start + duration + 0.04);
    }

    if (type === 'timeout') {
      tone(620, 0, 0.18, 0.18, 'square');
      tone(420, 0.2, 0.3, 0.2, 'square');
      tone(250, 0.48, 0.35, 0.16, 'triangle');
    } else if (type === 'reveal') {
      tone(520, 0, 0.2, 0.13);
      tone(660, 0.16, 0.22, 0.15);
      tone(820, 0.34, 0.35, 0.17);
    } else if (type === 'heave') {
      tone(190, 0, 0.16, 0.2, 'sawtooth');
      tone(120, 0.07, 0.26, 0.2, 'triangle');
    } else if (type === 'win') {
      tone(523, 0, 0.25, 0.16);
      tone(659, 0.18, 0.25, 0.16);
      tone(784, 0.36, 0.3, 0.18);
      tone(1046, 0.58, 0.55, 0.2);
    }
  } catch (error) {
    console.warn('Game sound unavailable:', error);
  }
}

/* =========================================
   DEG TUG OF WAR ARENA (mascots, rope physics, effects)
========================================= */

const TugArena = (() => {
  const { useEffect, useLayoutEffect, useMemo, useRef, useState } = React;
  // Pure maths for the tug-of-war scene: pose solver, rope shape, easing.
  const GROUND = 300;
  const ROPE_Y = 214;
  const GRIP_F = 38; // front hand distance ahead of the feet
  const GRIP_B = 22; // back hand
  const MAX_ARM = 80;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => {
    const c1 = 1.9, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  // Rope height (world y) at world x. Slack makes it sag; tension makes it hum.
  function ropeHeight(x, { xL, xR, slack, t, T, low }) {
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
  function solvePose({ lean, ropeFy, ropeBy, mode = 'pull', t = 0, i = 0, E = 0 }) {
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


  const TEAM = {
    red: { main: '#E5484D', dark: '#9E2229', label: 'RED' },
    blue: { main: '#3B6FE0', dark: '#1F3F96', label: 'BLUE' },
  };
  const FONT = "'Bangers','Permanent Marker',Impact,'Arial Black',sans-serif";

  const hash = (s) => {
    let h = 0;
    for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0;
    return Math.abs(h);
  };

  const HAIR = [
    'M-18 -8 L-25 -25 L-11 -16 L-8 -33 L0 -19 L8 -35 L12 -17 L27 -27 L20 -8',
    'M-4 -20 C-14 -40 4 -44 2 -30 C10 -46 20 -36 9 -22 C22 -30 26 -18 15 -12 M-14 -16 C-24 -26 -20 -34 -10 -26',
    'M-20 -10 C-31 -22 -16 -31 -14 -22 M-6 -20 C-9 -39 4 -37 2 -22 M10 -20 C16 -37 29 -28 18 -14 M-12 -18 C-23 -35 -31 -23 -22 -12',
  ];

  const X = 'M-3.6 -3.6L3.6 3.6M3.6 -3.6L-3.6 3.6';
  const tube = (cls, w = 11, inner = 5.5) => (
    <>
      <path className={cls} fill="none" stroke="#111" strokeWidth={w} strokeLinecap="round" />
      <path className={cls} fill="none" stroke="#fff" strokeWidth={inner} strokeLinecap="round" />
    </>
  );

  // One doodle fighter. All class names are prefixed "dg-" so they can never
  // collide with the rest of the app's stylesheet.
  function Fighter({ team, index, name, seed }) {
    const c = TEAM[team];
    const label = String(name || '').toUpperCase().slice(0, 8);
    const initial = (String(name || '?').trim()[0] || '?').toUpperCase();
    const lw = Math.max(34, label.length * 8.4 + 14);
    const band = seed % 3;
    return (
      <g data-dg-rig="" data-team={team} data-index={index}>
        <ellipse className="dg-shadow" rx="34" ry="6" fill="#111" opacity=".16" />
        <g className="dg-flip" transform={team === 'red' ? 'scale(1 1)' : 'scale(-1 1)'}>
          <g className="dg-fall">
            {tube('dg-legB')}
            <ellipse className="dg-footB" rx="12" ry="6" fill="#FFD21F" stroke="#111" strokeWidth="3" />
            {tube('dg-armB', 10, 4.5)}
            <path className="dg-torso" fill="none" stroke="#111" strokeWidth="38" strokeLinecap="round" />
            <path className="dg-torso" fill="none" stroke={c.main} strokeWidth="31" strokeLinecap="round" />
            <text className="dg-letter" textAnchor="middle" dy="7" fontSize="21" fill="#fff" stroke="#111"
              strokeWidth="3.5" paintOrder="stroke" fontFamily={FONT}>{initial}</text>
            <circle className="dg-shorts" r="13" fill={c.dark} stroke="#111" strokeWidth="3" />
            {tube('dg-legF')}
            <ellipse className="dg-footF" rx="12" ry="6" fill="#FFD21F" stroke="#111" strokeWidth="3" />
            <g className="dg-head">
              <path d="M0 -22C13 -23 23 -13 22 0C21 13 12 22 -1 22C-14 23 -23 12 -22 -1C-22 -14 -12 -21 0 -22Z"
                fill="#fff" stroke="#111" strokeWidth="3.2" strokeLinejoin="round" />
              <path d={HAIR[seed % 3]} fill="none" stroke="#111" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
              {band > 0 && <path d="M-21 -7Q0 -17 21 -7" fill="none" stroke="#111" strokeWidth="9" strokeLinecap="round" />}
              {band > 0 && <path d="M-21 -7Q0 -17 21 -7" fill="none" stroke={band === 1 ? '#FFD21F' : '#F5A6B8'} strokeWidth="4.6" strokeLinecap="round" />}
              <circle cx="-4" cy="8" r="4.5" fill="#F5A6B8" />
              <path d="M22 0 Q27 3 21 6" fill="none" stroke="#111" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M-4 -12L7 -8M9 -9L20 -13" stroke="#111" strokeWidth="3" strokeLinecap="round" />
              <path d={X} transform="translate(3 -3)" stroke="#111" strokeWidth="2.8" strokeLinecap="round" />
              <path d={X} transform="translate(15 -4)" stroke="#111" strokeWidth="2.8" strokeLinecap="round" />
              <g className="dg-m-grin">
                <path className="dg-tongue" d="M8 13Q9 27 16 22Q17 15 14 12Z" fill="#F5A6B8" stroke="#111" strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M1 10Q10 18 20 8" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" />
              </g>
              <g className="dg-m-clench" display="none">
                <path d="M1 9L19 7L20 15L2 16Z" fill="#fff" stroke="#111" strokeWidth="2.6" strokeLinejoin="round" />
                <path d="M6 8V15.5M11 7.5V15M15.5 7V14.6" stroke="#111" strokeWidth="1.8" />
              </g>
              <g className="dg-m-yell" display="none">
                <path d="M0 8Q10 4 20 8Q19 21 10 21Q1 20 0 8Z" fill="#111" stroke="#111" strokeWidth="2.4" strokeLinejoin="round" />
                <path d="M4 18Q10 12 16 18Q10 22 4 18Z" fill="#F5A6B8" />
              </g>
              <g className="dg-m-ooh" display="none">
                <ellipse cx="10" cy="14" rx="5" ry="6" fill="#111" />
              </g>
            </g>
            {tube('dg-armF', 10, 4.5)}
            <g className="dg-stars" display="none">
              {[0, 1, 2].map((k) => (
                <path key={k} className="dg-star" d="M0-6L1.8-1.9H6L2.6.8L3.8 5L0 2.6L-3.8 5L-2.6.8L-6-1.9H-1.8Z"
                  fill="#FFD21F" stroke="#111" strokeWidth="1.5" strokeLinejoin="round" />
              ))}
            </g>
          </g>
        </g>
        <g className="dg-label" transform="translate(0 28)">
          <rect x={-lw / 2} y="-12" width={lw} height="22" rx="6" fill="#fff" stroke="#111" strokeWidth="2.5" />
          <rect x={-lw / 2} y="-12" width="6" height="22" rx="3" fill={c.main} stroke="#111" strokeWidth="2.5" />
          <text textAnchor="middle" dy="4.5" dx="2" fontSize="12.5" fontWeight="800" fill="#111" fontFamily="Arial,sans-serif">{label}</text>
        </g>
      </g>
    );
  }

  function Hands({ fighters }) {
    return (
      <g>
        {fighters.map(({ team, index }) =>
          ['F', 'B'].map((h) => (
            <circle key={team + index + h} data-dg-hand={`${team}-${index}-${h}`} r="7.5" fill="#fff" stroke="#111" strokeWidth="3" />
          )),
        )}
      </g>
    );
  }

  function Pool() {
    return (
      <g pointerEvents="none">
        {Array.from({ length: 70 }, (_, k) => (
          <circle key={k} className="dg-pp" r="0" opacity="0" stroke="#111" strokeWidth="1.8" />
        ))}
        {Array.from({ length: 12 }, (_, k) => (
          <line key={k} className="dg-sl" stroke="#111" strokeWidth="3.5" strokeLinecap="round" opacity="0" />
        ))}
      </g>
    );
  }


  const Background = React.memo(function Background({ W, cx, range }) {
    const X0 = -700, X1 = W + 700;
    const ground = useMemo(() => {
      let d = `M${X0} ${GROUND}`;
      for (let x = X0, k = 0; x < X1; x += 50, k++) d += ` Q${x + 25} ${GROUND + (k % 2 ? -3 : 3)} ${x + 50} ${GROUND + ((k * 7) % 3) - 1}`;
      return d;
    }, [W]);
    const stripes = useMemo(() => Array.from({ length: Math.ceil((X1 - X0) / 140) }, (_, k) => X0 + k * 140), [W]);
    const banner = (x, team) => (
      <g key={team}>
        <line x1={x} y1="62" x2={x} y2={GROUND} stroke={TEAM[team].main} strokeWidth="3" strokeDasharray="3 9" strokeLinecap="round" opacity=".55" />
        <path d={`M${x - 58} 62H${x + 58}V106L${x} 96L${x - 58} 106Z`} fill={TEAM[team].main} stroke="#111" strokeWidth="3.5" strokeLinejoin="round" />
        <text x={x} y="88" textAnchor="middle" fontSize="19" fill="#fff" stroke="#111" strokeWidth="4" paintOrder="stroke" fontFamily={FONT} letterSpacing="1.5">{TEAM[team].label} WINS</text>
        <ellipse cx={x} cy={GROUND + 11} rx="22" ry="7" fill={TEAM[team].main} stroke="#111" strokeWidth="3" />
      </g>
    );
    return (
      <g>
        <rect x={X0} y={GROUND} width={X1 - X0} height="90" fill="#fff" />
        {stripes.map((x) => <rect key={x} x={x} y={GROUND} width="70" height="90" fill="#F3F3F3" />)}
        <path d={ground} fill="none" stroke="#111" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx={cx} cy={GROUND + 11} rx="72" ry="10" fill="none" stroke="#111" strokeWidth="2.5" strokeDasharray="10 8" opacity=".7" />
        <line x1={cx} y1={GROUND + 4} x2={cx} y2="112" stroke="#111" strokeWidth="4" strokeDasharray="12 9" strokeLinecap="round" opacity=".85" />
        <text x={cx} y="352" textAnchor="middle" fontSize="20" fill="#111" fontFamily={FONT} letterSpacing="2">CENTRE LINE</text>
        {banner(cx - range, 'red')}
        {banner(cx + range, 'blue')}
      </g>
    );
  });


  const HEAVE_LEN = 1.7;
  const POPS = { win: ['HEAVE!', 'YANK!', 'HNNNG!', 'PULL!!'], lose: ['WHOA!', 'NOOO!', 'AAAH!', 'OOF!'] };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const CONF = ['#FFD21F', '#F5A6B8', '#E5484D', '#3B6FE0', '#111', '#fff'];
  const f = (n) => n.toFixed(1);
  // Inline styles beat any stylesheet, so global CSS in the host app can never move the rope.
  const LOCK = { transform: 'none', translate: 'none', rotate: 'none', scale: 'none', animation: 'none', position: 'static' };

  // The scene zooms in when teams are small so the characters stay big.
  const pickLayout = (n, compact) => {
    if (compact) return { W: 700, cx: 350, range: 80, gap: 100, sc: n <= 2 ? 1 : 0.9, sp: 66 };
    if (n <= 2) return { W: 960, cx: 480, range: 115, gap: 130, sc: 1.08, sp: 84 };
    if (n === 3) return { W: 1060, cx: 530, range: 122, gap: 132, sc: 1, sp: 78 };
    if (n === 4) return { W: 1100, cx: 550, range: 125, gap: 134, sc: 0.92, sp: 72 };
    return { W: 1200, cx: 600, range: 130, gap: 136, sc: 0.84, sp: 64 };
  };

  const CSS = `
  .deg-arena{position:relative;width:100%;background:#fff;border:3px solid #111;border-radius:18px;overflow:hidden;box-shadow:4px 5px 0 #111}
  .deg-arena svg{display:block;width:100%;height:auto;max-height:64vh;overflow:visible}
  .deg-pop{font-family:${FONT};letter-spacing:2px;stroke:#111;stroke-width:9px;paint-order:stroke;stroke-linejoin:round;
    transform-box:fill-box;transform-origin:center;animation:degPop 1.3s cubic-bezier(.2,1.5,.4,1) both}
  @keyframes degPop{0%{transform:scale(.2) rotate(-14deg);opacity:0}14%{transform:scale(1.3) rotate(-6deg);opacity:1}28%{transform:scale(1) rotate(-6deg)}78%{opacity:1}100%{transform:scale(1.1) rotate(-4deg) translateY(-16px);opacity:0}}
  .deg-danger{font-family:${FONT};letter-spacing:3px;fill:#F5A6B8;stroke:#111;stroke-width:7px;paint-order:stroke;stroke-linejoin:round;
    transform-box:fill-box;transform-origin:center;animation:degDanger .35s ease-in-out infinite alternate}
  @keyframes degDanger{from{transform:scale(1) rotate(-3deg)}to{transform:scale(1.18) rotate(3deg)}}
  .deg-arena-labels{display:flex;justify-content:space-between;gap:8px;padding:8px 14px 10px;border-top:3px solid #111;font-weight:900;font-size:12px;letter-spacing:.5px}
  .deg-arena-labels span{white-space:nowrap}
  @media (max-width:560px){.deg-arena-labels{font-size:9.5px;padding:6px 8px 8px}}
  `;

  function puff(S, x, y, o = {}) {
    if (S.parts.length > 68) S.parts.shift();
    S.parts.push({ x, y, vx: 0, vy: 0, g: 0, r0: 6, r1: 20, life: 0.7, age: 0, fill: '#F3F3F3', ...o });
  }

  function TugArena({
    rope = 50, redScore = 0, blueScore = 0, phase = 'question', winner = null,
    redPlayers = [], bluePlayers = [], reducedMotion, onHeave,
  }) {
    const wrap = useRef(null);
    const svgRef = useRef(null);
    const [compact, setCompact] = useState(false);
    const [pops, setPops] = useState([]);

    const max = compact ? 3 : 5;
    const prep = (list, team) =>
      (list.length ? list : [{ id: team + '-ph', name: 'DEG' }]).slice(0, max)
        .map((p, i) => ({ id: p.id || `${team}-${i}`, name: p.name || 'Player', seed: hash(p.id || p.name) + i }));
    const reds = prep(redPlayers, 'red');
    const blues = prep(bluePlayers, 'blue');
    const L = { ...pickLayout(Math.max(reds.length, blues.length), compact), H: 352, Y0: 18 };
    const reduced = reducedMotion ?? (typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const layoutKey = L.W + '|' + L.sc + '|' + reds.map((p) => p.id + p.name).join() + '|' + blues.map((p) => p.id + p.name).join();

    const propsRef = useRef({});
    propsRef.current = { rope, phase, winner, reds, blues, L, reduced, onHeave };
    const rigsRef = useRef([]);
    const poolRef = useRef({ pp: [], sl: [] });
    const sim = useRef({
      t: 0, shift: (rope - 50) / 50 * L.range, vel: 0, lastRope: rope, ev: null, shake: 0,
      parts: [], lines: [], winTeam: null, winT0: 0, flagX: L.cx, stands: { red: [], blue: [] }, popTimer: 0, conf: 0,
    });

    useEffect(() => {
      if (document.getElementById('deg-fonts')) return;
      const l = document.createElement('link');
      l.id = 'deg-fonts'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Bangers&display=swap';
      document.head.appendChild(l);
    }, []);

    useLayoutEffect(() => {
      const el = wrap.current;
      const ro = new ResizeObserver(() => setCompact(el.clientWidth < 560));
      ro.observe(el);
      setCompact(el.clientWidth < 560);
      return () => ro.disconnect();
    }, []);

    useLayoutEffect(() => {
      const svg = svgRef.current;
      rigsRef.current = [...svg.querySelectorAll('[data-dg-rig]')].map((el) => {
        const team = el.dataset.team, index = +el.dataset.index;
        const q = (c) => [...el.querySelectorAll('.' + c)];
        const one = (c) => el.querySelector('.' + c);
        const hand = (h) => svg.querySelector(`[data-dg-hand="${team}-${index}-${h}"]`);
        return {
          el, team, index, mouth: '',
          shadow: one('dg-shadow'), fall: one('dg-fall'), head: one('dg-head'), label: one('dg-label'),
          legB: q('dg-legB'), legF: q('dg-legF'), armB: q('dg-armB'), armF: q('dg-armF'), torso: q('dg-torso'),
          footB: one('dg-footB'), footF: one('dg-footF'), shorts: one('dg-shorts'), letter: one('dg-letter'),
          stars: one('dg-stars'), starEls: q('dg-star'), tongue: one('dg-tongue'),
          mouths: { grin: one('dg-m-grin'), clench: one('dg-m-clench'), yell: one('dg-m-yell'), ooh: one('dg-m-ooh') },
          handF: hand('F'), handB: hand('B'),
        };
      });
      const lock = ['transform', 'translate', 'rotate', 'scale', 'offset-path', 'animation'];
      svg.querySelectorAll('.dg-rope, [data-dg-hand], .dg-pp, .dg-sl').forEach((e) => lock.forEach((k) => e.style.setProperty(k, 'none', 'important')));
      poolRef.current = { pp: [...svg.querySelectorAll('.dg-pp')], sl: [...svg.querySelectorAll('.dg-sl')] };
      const S = sim.current;
      S.shift = (propsRef.current.rope - 50) / 50 * propsRef.current.L.range;
      S.vel = 0;
      frame(0.0001);
    }, [layoutKey]);

    // The rope moved: start a pull.
    useEffect(() => {
      const S = sim.current, P = propsRef.current;
      const delta = rope - S.lastRope;
      S.lastRope = rope;
      if (!delta) return;
      const team = delta < 0 ? 'red' : 'blue', other = team === 'red' ? 'blue' : 'red';
      const power = clamp(Math.abs(delta) / 8, 0.6, 3);
      S.ev = { team, power, t0: S.t, dust: 0 };
      S.shake = P.reduced ? 0 : 0.5 + 0.25 * power;
      const wdir = team === 'red' ? 1 : -1;
      if (!P.reduced) {
        for (let k = 0; k < 8; k++) S.lines.push({ x: S.flagX + wdir * rand(-10, 40), y: rand(ROPE_Y - 70, ROPE_Y + 55), len: rand(60, 130), dx: -wdir, age: 0, life: 0.55 });
      }
      const sx = (tm) => S.stands[tm][Math.min(1, S.stands[tm].length - 1)] ?? P.L.cx;
      setPops([
        { key: 'w' + S.t, x: sx(team), y: GROUND - 175, text: pick(POPS.win), team, delay: 0 },
        { key: 'l' + S.t, x: sx(other), y: GROUND - 150, text: pick(POPS.lose), team: other, delay: 0.25 },
      ]);
      clearTimeout(S.popTimer);
      S.popTimer = setTimeout(() => setPops([]), 1800);
      P.onHeave?.(team, power);
    }, [rope]);

    function frame(dt) {
      const P = propsRef.current, S = sim.current, { L } = P;
      const rigs = rigsRef.current;
      if (!rigs.length) return;
      const sc = L.sc;
      S.t += dt;
      const t = S.t;

      // Rope and both teams slide on a spring, so pulls overshoot and settle.
      const target = (P.rope - 50) / 50 * L.range;
      S.vel += ((target - S.shift) * 70 - S.vel * 9) * dt;
      S.shift += S.vel * dt;

      const win = P.winner === 'red' || P.winner === 'blue' ? P.winner : P.rope <= 0 ? 'red' : P.rope >= 100 ? 'blue' : null;
      if (win !== S.winTeam) { S.winTeam = win; S.winT0 = t; S.conf = 0; }
      const tw = win ? t - S.winT0 : 0;
      const E = P.phase === 'question' ? 1 : P.phase === 'reveal' ? 0.45 : 0.25;

      let ev = S.ev, p = 2;
      if (ev) { p = (t - ev.t0) / HEAVE_LEN; if (p >= 1) { S.ev = ev = null; } }
      const pe = ev ? Math.sin(Math.PI * clamp(p / 0.85, 0, 1)) : 0;
      const T = win ? 0 : clamp(0.3 + 0.4 * E + 0.3 * pe, 0, 1);
      const slack = win ? 10 : lerp(34, 3, T);
      const low = win ? easeOut(clamp(tw / 0.5, 0, 1)) : 0;
      const flagX = L.cx + S.shift;
      S.flagX = flagX;

      const rigMap = {};
      rigs.forEach((r) => { rigMap[r.team + r.index] = r; });
      const list = [];
      S.stands = { red: [], blue: [] };
      let xL = Infinity, xR = -Infinity;
      for (const team of ['red', 'blue']) {
        const fd = team === 'red' ? 1 : -1;
        (team === 'red' ? P.reds : P.blues).forEach((_, i) => {
          const x = flagX - fd * (L.gap + i * L.sp) - S.vel * 0.012 * i;
          S.stands[team].push(x);
          list.push({ team, i, fd, x });
          for (const g of [GRIP_F, GRIP_B]) { xL = Math.min(xL, x + fd * sc * g); xR = Math.max(xR, x + fd * sc * g); }
        });
      }
      const ropeAt = (x) => ropeHeight(x, { xL, xR, slack, t, T, low });

      const svg = svgRef.current;
      if (ev && !P.reduced) {
        const burst = (n, big) => list.forEach(({ team, fd, x }) => {
          const mine = team === ev.team;
          for (let k = 0; k < (mine ? n : Math.ceil(n / 2)); k++)
            puff(S, x - fd * rand(-4, 22), GROUND - 4, { vx: -fd * rand(mine ? 30 : -10, mine ? 120 : 60) * (mine ? 1 : -1), vy: rand(-70, -20), r0: rand(5, 9), r1: rand(big ? 22 : 15, big ? 34 : 24), life: rand(0.55, 0.95) });
        });
        if (ev.dust === 0 && p > 0.22) { ev.dust = 1; burst(3, true); }
        if (ev.dust === 1 && p > 0.5) { ev.dust = 2; burst(2, false); }
      }
      if (win && !P.reduced && S.conf < 60 && tw > 0.1) {
        const n = Math.min(60 - S.conf, Math.ceil(dt * 120));
        for (let k = 0; k < n; k++) S.parts.push({ x: rand(L.cx - L.W * 0.45, L.cx + L.W * 0.45), y: rand(-20, 40), vx: rand(-40, 40), vy: rand(60, 170), g: 40, r0: rand(3, 6), r1: rand(3, 6), life: rand(1.6, 2.6), age: 0, fill: CONF[(Math.random() * CONF.length) | 0], conf: true });
        S.conf += n;
      }

      for (const { team, i, fd, x: sx } of list) {
        const r = rigMap[team + i];
        if (!r) continue;
        const isW = win === team, isL = win && win !== team;
        let lean = 0.08 + 0.2 * E + 0.05 * E * Math.sin(t * 7 + i * 1.1 + (team === 'blue' ? 1.7 : 0));
        if (ev) {
          if (team === ev.team) {
            const w = p < 0.2 ? -Math.sin(Math.PI * p / 0.2) * 0.22 : Math.sin(Math.PI * clamp((p - 0.2) / 0.65, 0, 1)) * (0.34 + 0.12 * Math.min(ev.power, 2));
            lean += w;
          } else lean -= 0.5 * pe * (0.7 + 0.3 * Math.min(ev.power, 2));
        }
        const mode = isW ? 'win' : isL ? 'fall' : 'pull';
        if (isW) lean = 0.05;
        if (isL) lean = -0.1;
        const rf = (ropeAt(sx + fd * sc * GRIP_F) - GROUND) / sc, rb = (ropeAt(sx + fd * sc * GRIP_B) - GROUND) / sc;
        const q = solvePose({ lean, ropeFy: rf, ropeBy: rb, mode, t: t + i * 0.3, i, E });

        let J = 0, fallA = 0, fy = 0, slide = 0;
        if (isW) J = -Math.abs(Math.sin(t * 6.5 + i * 0.8)) * 26 * clamp(tw / 0.3, 0, 1);
        if (isL) {
          const u = clamp((tw - 0.05 - i * 0.08) / 0.6, 0, 1);
          fallA = 88 * easeOutBack(u); fy = -14 * u; slide = 16 * clamp(tw / 0.5, 0, 1);
        }
        r.el.setAttribute('transform', `translate(${f(sx + slide * sc * fd)} ${f(GROUND + sc * (J + fy))}) scale(${f(sc)})`);
        r.shadow.setAttribute('transform', `translate(0 ${f(-J - fy)}) scale(${f(1 + J / 140)} 1)`);
        r.fall.setAttribute('transform', `rotate(${f(fallA)})`);
        r.label.setAttribute('transform', `translate(0 ${f(28 - J - fy + (isL ? 8 : 0))})`);

        const set = (els, d) => els.forEach((e) => e.setAttribute('d', d));
        const pt = (o) => `${f(o.x)} ${f(o.y)}`;
        set(r.legB, `M${pt(q.hip)}Q${pt(q.kb)} ${pt(q.bf)}`);
        set(r.legF, `M${pt(q.hip)}Q${pt(q.kf)} ${pt(q.ff)}`);
        set(r.torso, `M${pt(q.hip)}L${pt(q.sh)}`);
        set(r.armB, `M${pt(q.sB)}Q${pt(q.elB)} ${pt(q.handB)}`);
        set(r.armF, `M${pt(q.sF)}Q${pt(q.elF)} ${pt(q.handF)}`);
        r.footB.setAttribute('cx', f(q.bf.x - 2)); r.footB.setAttribute('cy', f(q.bf.y - 3));
        r.footF.setAttribute('cx', f(q.ff.x + 3)); r.footF.setAttribute('cy', f(q.ff.y - 3));
        r.shorts.setAttribute('cx', f(q.hip.x)); r.shorts.setAttribute('cy', f(q.hip.y + 2));
        const mx = (q.hip.x + q.sh.x) / 2, my = (q.hip.y + q.sh.y) / 2;
        r.letter.setAttribute('transform', `translate(${f(mx)} ${f(my)}) rotate(${f(-q.lean * 57.3)}) scale(${fd} 1)`);
        const shake = isL ? Math.sin(t * 28) * 8 : 0;
        r.head.setAttribute('transform', `translate(${pt(q.head)}) rotate(${f(q.head.rot + shake)})`);
        r.tongue.setAttribute('transform', `rotate(${f(Math.sin(t * 6 + i) * 12)} 10 12)`);

        let m = 'grin';
        if (isL) m = 'ooh';
        else if (isW) m = Math.sin(t * 8 + i) > 0 ? 'yell' : 'grin';
        else if (ev && p < 0.9) m = team === ev.team ? (p > 0.15 ? 'yell' : 'clench') : 'ooh';
        else if (P.phase === 'question') m = 'clench';
        if (r.mouth !== m) {
          for (const k in r.mouths) r.mouths[k].setAttribute('display', k === m ? 'inline' : 'none');
          r.mouth = m;
        }
        r.stars.setAttribute('display', isL && fallA > 60 ? 'inline' : 'none');
        if (isL) {
          r.stars.setAttribute('transform', `translate(${f(q.head.x)} ${f(q.head.y - 32)})`);
          r.starEls.forEach((s, k) => { const a = t * 5 + k * 2.09; s.setAttribute('transform', `translate(${f(Math.cos(a) * 26)} ${f(Math.sin(a) * 7)})`); });
        }

        // Hands live in world space so they sit on top of the rope.
        for (const [el, h] of [[r.handF, q.handF], [r.handB, q.handB]]) {
          el.setAttribute('display', isL ? 'none' : 'inline');
          el.setAttribute('r', f(7.5 * sc));
          el.setAttribute('cx', f(sx + fd * sc * h.x)); el.setAttribute('cy', f(GROUND + sc * (J + h.y)));
        }
        if (!win && E >= 1 && !P.reduced && Math.random() < dt * 2.2)
          puff(S, sx + fd * sc * (q.head.x - 4), GROUND + sc * q.head.y - 12, { vx: -fd * rand(20, 55), vy: rand(-110, -50), g: 420, r0: 3.5, r1: 3, life: 0.7, fill: '#9BD8FF' });
      }

      // Rope, drawn from the same function the hands use, so it always meets them.
      const pts = [];
      for (let k = 0; k <= 48; k++) { const x = lerp(xL - 1000, xR + 1000, k / 48); pts.push(`${f(x)},${f(ropeAt(x))}`); }
      const d = pts.join(' ');
      svg.querySelectorAll('.dg-rope').forEach((e) => e.setAttribute('points', d));
      svg.querySelector('.dg-twist').setAttribute('stroke-dashoffset', f(-(t * 40 * (0.2 + T) * (S.vel < 0 ? 1 : -1)) + S.shift));

      const fy2 = ropeAt(flagX);
      svg.querySelector('.dg-flag').setAttribute('transform', `translate(${f(flagX)} ${f(fy2)})`);
      svg.querySelector('.dg-cloth').setAttribute('transform', `rotate(${f(Math.sin(t * 5) * 6 * T - S.vel * 0.08)} 0 4)`);

      const dt2 = !win && P.rope <= 18 ? 'blue' : !win && P.rope >= 82 ? 'red' : null;
      const dg = svg.querySelector('.dg-danger');
      if (dt2) { dg.setAttribute('display', 'inline'); dg.setAttribute('transform', `translate(${f(S.stands[dt2][0] ?? L.cx)} ${GROUND - 200})`); }
      else dg.setAttribute('display', 'none');

      for (const q of S.parts) { q.age += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      S.parts = S.parts.filter((q) => q.age < q.life);
      const { pp, sl } = poolRef.current;
      pp.forEach((c, k) => {
        const q = S.parts[k];
        if (!q) { if (c.getAttribute('opacity') !== '0') c.setAttribute('opacity', '0'); return; }
        const u = q.age / q.life;
        c.setAttribute('cx', f(q.x)); c.setAttribute('cy', f(q.y)); c.setAttribute('r', f(lerp(q.r0, q.r1, u)));
        c.setAttribute('fill', q.fill); c.setAttribute('opacity', f(q.conf ? 1 - Math.max(0, u - 0.7) * 3.3 : 1 - u));
      });
      for (const l of S.lines) { l.age += dt; l.x += l.dx * 260 * dt; }
      S.lines = S.lines.filter((l) => l.age < l.life);
      sl.forEach((e, k) => {
        const l = S.lines[k];
        if (!l) { if (e.getAttribute('opacity') !== '0') e.setAttribute('opacity', '0'); return; }
        const sgn = -l.dx;
        e.setAttribute('x1', f(l.x)); e.setAttribute('x2', f(l.x + sgn * l.len)); e.setAttribute('y1', f(l.y)); e.setAttribute('y2', f(l.y));
        e.setAttribute('opacity', f(0.65 * (1 - l.age / l.life)));
      });

      S.shake = Math.max(0, S.shake - dt * 1.6);
      const a = P.reduced ? 0 : S.shake * 6;
      svg.querySelector('.dg-world').setAttribute('transform', `translate(${f((Math.random() - 0.5) * a)} ${f((Math.random() - 0.5) * a * 0.6)})`);
    }

    useEffect(() => {
      let raf, last = performance.now();
      const loop = (now) => { raf = requestAnimationFrame(loop); frame(Math.min(0.05, (now - last) / 1000)); last = now; };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }, []);

    const fighters = [...reds.map((p, i) => ({ ...p, team: 'red', index: i })), ...blues.map((p, i) => ({ ...p, team: 'blue', index: i }))];
    return (
      <div className="deg-arena" ref={wrap}>
        <style>{CSS}</style>
        <svg ref={svgRef} viewBox={`0 ${L.Y0} ${L.W} ${L.H}`} role="img" aria-label="Tug of war arena">
          <g className="dg-world">
            <Background W={L.W} cx={L.cx} range={L.range} />
            {fighters.map((p) => <Fighter key={p.team + p.id} team={p.team} index={p.index} name={p.name} seed={p.seed} />)}
            <polyline className="dg-rope" style={LOCK} fill="none" stroke="#111" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
            <polyline className="dg-rope" style={LOCK} fill="none" stroke="#B97A3D" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            <polyline className="dg-rope dg-twist" style={LOCK} fill="none" stroke="#F0C98A" strokeWidth="9" strokeDasharray="5 9" strokeLinejoin="round" />
            <g className="dg-flag">
              <g className="dg-cloth">
                <path d="M-11 4L11 4L11 38L0 29L-11 38Z" fill="#FFD21F" stroke="#111" strokeWidth="3.5" strokeLinejoin="round" />
                <path d="M-4 12L4 23M4 12L-4 23" stroke="#111" strokeWidth="2.6" strokeLinecap="round" />
              </g>
              <circle r="6.5" fill="#fff" stroke="#111" strokeWidth="3" />
            </g>
            <Hands fighters={fighters} />
            <Pool />
            <g className="dg-danger" display="none"><text className="deg-danger" textAnchor="middle" fontSize="38">DANGER!</text></g>
            {pops.map((o) => (
              <text key={o.key} className="deg-pop" x={o.x} y={o.y} textAnchor="middle" fontSize={compact ? 64 : 54}
                fill={o.team === pops[0].team ? '#FFD21F' : '#F5A6B8'} style={{ animationDelay: o.delay + 's' }}>{o.text}</text>
            ))}
          </g>
        </svg>
        <div className="deg-arena-labels">
          <span style={{ color: TEAM.red.main }}>RED · {redPlayers.length} PLAYERS · {redScore} PTS</span>
          <span style={{ color: TEAM.blue.main }}>BLUE · {bluePlayers.length} PLAYERS · {blueScore} PTS</span>
        </div>
      </div>
    );
  }

  return TugArena;
})();

/* =========================================
   GAME ANIMATIONS AND STYLES
========================================= */

function GameStyles() {
  return (
    <style>{`
      .countdown-urgent {
        animation: countdownUrgent .45s infinite alternate;
      }

      @keyframes countdownUrgent {
        from { transform: scale(1); }
        to { transform: scale(1.17); }
      }

      .result-reveal {
        animation: resultReveal .45s cubic-bezier(.2,.8,.2,1) both;
      }

      @keyframes resultReveal {
        from { opacity: 0; transform: translateY(18px) scale(.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      .answer-submitted {
        background: #d8f5df !important;
        border-color: #228b45 !important;
      }

      .result-team-card {
        padding: 17px;
        border-radius: 14px;
        flex: 1;
        min-width: 130px;
      }

      .result-team-card.red {
        background: #ffe5e5;
        color: #b82e38;
      }

      .result-team-card.blue {
        background: #e4edff;
        color: #2459ad;
      }

      .result-team-card strong {
        display: block;
        font-size: 32px;
        margin-top: 5px;
      }
    `}</style>
  );
}

/* =========================================
   REAL MULTIPLAYER TUG OF WAR
========================================= */

function TugOfWar({ room, players, currentUserId, isHost, questions, rounds, onExit }) {
  const [gameState, setGameState] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [message, setMessage] = useState('Get ready to pull!');
  const [loading, setLoading] = useState(true);

  const advancing = useRef(false);
  const finishedRound = useRef(null);
  const transitioning = useRef(false);
  const previousPhase = useRef(null);

  const myPlayer = players.find(player => player.userId === currentUserId);
  const myTeam = myPlayer?.team;
  const roomId = room?.id;

  const currentRound = gameState?.round || 1;
  const currentQuestion = gameState?.questions?.[currentRound - 1];

  const rope = gameState?.rope ?? 50;
  const redScore = gameState?.scores?.red ?? 0;
  const blueScore = gameState?.scores?.blue ?? 0;
  const finished = gameState?.status === 'finished';
  const phase = gameState?.phase || 'question';
  const isReveal = phase === 'reveal';

  async function updateState(nextState) {
    const { error } = await supabase
      .from('game_rooms')
      .update({
        game_state: nextState,
        current_round: nextState.round || 1,
        active_game: 'tug',
        status: nextState.status === 'finished' ? 'finished' : 'playing'
      })
      .eq('id', roomId);

    if (error) throw error;
    setGameState(nextState);
  }

  useEffect(() => {
    if (!roomId) return;

    let mounted = true;

    async function loadGame() {
      try {
        const { data, error } = await supabase
          .from('game_rooms')
          .select('game_state')
          .eq('id', roomId)
          .single();

        if (error) throw error;
        if (mounted && data?.game_state?.status) setGameState(data.game_state);
      } catch (error) {
        console.error('Could not load game:', error);
        setMessage('Could not load the game. Please try again.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadGame();

    const channel = supabase
      .channel(`tug-state-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_rooms',
          filter: `id=eq.${roomId}`
        },
        payload => {
          if (mounted && payload.new?.game_state?.status) {
            setGameState(payload.new.game_state);
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  useEffect(() => {
    if (gameState?.phase === 'question') {
      setSelectedAnswer(null);
      setMessage('Everyone has 10 seconds to answer!');
    }
  }, [gameState?.round, gameState?.phase]);

  useEffect(() => {
    if (!gameState) return;

    if (previousPhase.current === 'question' && gameState.phase === 'reveal') {
      playGameSound('timeout');
      window.setTimeout(() => playGameSound('reveal'), 250);

      if (gameState.pendingWinner) {
        window.setTimeout(() => playGameSound('win'), 500);
      }
    }

    previousPhase.current = gameState.phase;
  }, [gameState?.phase, gameState?.round]);

  useEffect(() => {
    if (!gameState || gameState.status !== 'playing' || phase !== 'question' || !gameState.deadline) {
      if (phase === 'reveal') setTimeLeft(0);
      return;
    }

    function tick() {
      const remaining = Math.max(0, Math.ceil((gameState.deadline - Date.now()) / 1000));
      setTimeLeft(remaining);
    }

    tick();
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [gameState?.deadline, gameState?.status, phase]);

  async function advanceRound() {
    if (!isHost || advancing.current || !roomId) return;

    advancing.current = true;

    try {
      const { data: roomData, error: roomError } = await supabase
        .from('game_rooms')
        .select('game_state')
        .eq('id', roomId)
        .single();

      if (roomError) throw roomError;

      const state = roomData?.game_state;

      if (!state || state.status !== 'playing' || state.phase === 'reveal') return;
      if (Date.now() < state.deadline) return;
      if (finishedRound.current === state.round) return;

      finishedRound.current = state.round;

      const question = state.questions?.[state.round - 1];
      if (!question) return;

      const { data: answers, error: answersError } = await supabase
        .from('game_answers')
        .select('id, player_id, selected_option, created_at')
        .eq('room_id', roomId)
        .eq('round_number', state.round)
        .lte('created_at', new Date(state.deadline).toISOString());

      if (answersError) throw answersError;

      const { data: roomPlayers, error: playersError } = await supabase
        .from('room_players')
        .select('id, team')
        .eq('room_id', roomId);

      if (playersError) throw playersError;

      const playerTeams = new Map(
        (roomPlayers || []).map(player => [player.id, player.team])
      );

      const nextScores = {
        red: Number(state.scores?.red || 0),
        blue: Number(state.scores?.blue || 0)
      };

      let nextRope = Number(state.rope ?? 50);
      let redCorrect = 0;
      let blueCorrect = 0;
      let redAnswered = 0;
      let blueAnswered = 0;

      (answers || []).forEach(answer => {
        const team = playerTeams.get(answer.player_id);

        if (team === 'red') redAnswered++;
        if (team === 'blue') blueAnswered++;

        if (!['red', 'blue'].includes(team)) return;

        const isCorrect =
          Number(answer.selected_option) === Number(question.answer);

        if (!isCorrect) return;

        nextScores[team] += 1;

        if (team === 'red') {
          redCorrect++;
          nextRope -= 8;
        } else {
          blueCorrect++;
          nextRope += 8;
        }
      });

      nextRope = Math.max(0, Math.min(100, nextRope));

      let winner = null;

      if (nextScores.red >= WINNING_SCORE || nextRope <= 0) winner = 'red';
      if (nextScores.blue >= WINNING_SCORE || nextRope >= 100) winner = 'blue';

      if (winner && nextScores.red >= WINNING_SCORE && nextScores.blue >= WINNING_SCORE) {
        winner =
          nextScores.red > nextScores.blue
            ? 'red'
            : nextScores.blue > nextScores.red
              ? 'blue'
              : 'draw';
      }

      if (state.round >= state.questions.length && !winner) {
        winner =
          nextScores.red > nextScores.blue
            ? 'red'
            : nextScores.blue > nextScores.red
              ? 'blue'
              : 'draw';
      }

      const roundSummary = {
        redCorrect,
        blueCorrect,
        redAnswered,
        blueAnswered,
        totalAnswers: (answers || []).length,
        correctAnswer: question.options?.[question.answer],
        correctOption: question.answer
      };

      await updateState({
        ...state,
        scores: nextScores,
        rope: nextRope,
        phase: 'reveal',
        lastResult: roundSummary,
        revealUntil: Date.now() + REVEAL_TIME,
        pendingWinner: winner,
        winner: null,
        status: 'playing'
      });

      setMessage('Time is up! The results are in.');
    } catch (error) {
      console.error('Could not calculate round:', error);
      setMessage('There was a problem calculating the round. The host can retry.');
      finishedRound.current = null;
    } finally {
      advancing.current = false;
    }
  }

  useEffect(() => {
    if (!isHost || !gameState || gameState.status !== 'playing') return;
    if (phase !== 'question' || timeLeft !== 0) return;

    advanceRound();
  }, [timeLeft, gameState?.round, gameState?.status, gameState?.phase, isHost]);

  useEffect(() => {
    if (!isHost || !gameState || gameState.status !== 'playing' || phase !== 'reveal') return;
    if (!gameState.revealUntil) return;

    const key = `${gameState.round}-reveal`;

    if (transitioning.current === key) return;

    const delay = Math.max(0, gameState.revealUntil - Date.now());

    const timer = window.setTimeout(async () => {
      if (transitioning.current === key) return;
      transitioning.current = key;

      try {
        const { data: roomData, error } = await supabase
          .from('game_rooms')
          .select('game_state')
          .eq('id', roomId)
          .single();

        if (error) throw error;

        const latest = roomData?.game_state;

        if (!latest || latest.phase !== 'reveal' || latest.round !== gameState.round) return;

        const winner = latest.pendingWinner;

        if (winner) {
          await updateState({
            ...latest,
            phase: 'finished',
            status: 'finished',
            winner,
            pendingWinner: null
          });
          return;
        }

        const nextRound = latest.round + 1;

        if (nextRound > latest.questions.length) {
          const finalWinner =
            latest.scores.red > latest.scores.blue
              ? 'red'
              : latest.scores.blue > latest.scores.red
                ? 'blue'
                : 'draw';

          await updateState({
            ...latest,
            phase: 'finished',
            status: 'finished',
            winner: finalWinner,
            pendingWinner: null
          });
          return;
        }

        finishedRound.current = null;

        await updateState({
          ...latest,
          round: nextRound,
          phase: 'question',
          deadline: Date.now() + ROUND_TIME * 1000,
          revealUntil: null,
          lastResult: null,
          pendingWinner: null,
          winner: null,
          status: 'playing'
        });

        setMessage('New question! Everyone has 10 seconds.');
      } catch (error) {
        console.error('Could not start next round:', error);
        transitioning.current = false;
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isHost, gameState?.phase, gameState?.round, gameState?.revealUntil, roomId]);

  async function submitAnswer(index) {
    if (!myPlayer || !myTeam || selectedAnswer !== null) return;
    if (!currentQuestion || timeLeft <= 0 || finished || phase !== 'question') return;
    if (Date.now() >= gameState.deadline) return;

    setSelectedAnswer(index);
    setMessage('Answer submitted! Keep watching the countdown.');

    const { error } = await supabase
      .from('game_answers')
      .insert({
        room_id: roomId,
        player_id: myPlayer.id,
        round_number: currentRound,
        selected_option: index,
        is_correct: index === currentQuestion.answer
      });

    if (error) {
      console.error('Answer submission failed:', error);

      if (error.code === '23505') {
        setMessage('You have already answered this question.');
      } else {
        setSelectedAnswer(null);
        setMessage('Your answer could not be submitted. Try again.');
      }
    }
  }

  async function endGame() {
    if (!isHost || !gameState) return;

    try {
      await updateState({
        ...gameState,
        status: 'finished',
        phase: 'finished',
        winner: 'ended'
      });
    } catch (error) {
      console.error('Could not end game:', error);
    }
  }

  async function returnToLobby() {
    if (isHost) {
      const { error } = await supabase
        .from('game_rooms')
        .update({
          status: 'waiting',
          active_game: null,
          game_state: {},
          current_round: 0
        })
        .eq('id', roomId);

      if (error) console.error('Could not return to lobby:', error);
    }

    onExit();
  }

  if (loading || !gameState) {
    return (
      <main className="wrap">
        <GameStyles />
        <section className="panel" style={{ textAlign: 'center', marginTop: 40, padding: 40 }}>
          <h1>🪢 Preparing the rope...</h1>
          <p>{message}</p>
        </section>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="wrap">
        <GameStyles />
        <section className="panel" style={{ textAlign: 'center', marginTop: 40, padding: 35 }}>
          <div style={{ fontSize: 70 }}>🏆</div>
          <div className="eyebrow">BATTLE COMPLETE</div>
          <h1 style={{ fontSize: 'clamp(28px, 5vw, 48px)' }}>
            {gameState.winner === 'red'
              ? 'TEAM RED WINS!'
              : gameState.winner === 'blue'
                ? 'TEAM BLUE WINS!'
                : gameState.winner === 'draw'
                  ? "IT'S A DRAW!"
                  : 'GAME ENDED'}
          </h1>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 15, margin: '25px auto', flexWrap: 'wrap' }}>
            <div style={{ background: '#ffe5e5', padding: 22, borderRadius: 14, minWidth: 130 }}>
              <b style={{ color: '#d83b43' }}>TEAM RED</b>
              <h2 style={{ fontSize: 40, margin: 8 }}>{redScore}</h2>
            </div>
            <div style={{ background: '#e4edff', padding: 22, borderRadius: 14, minWidth: 130 }}>
              <b style={{ color: '#2764ce' }}>TEAM BLUE</b>
              <h2 style={{ fontSize: 40, margin: 8 }}>{blueScore}</h2>
            </div>
          </div>

          {isHost
            ? <button className="primary" onClick={returnToLobby}><ArrowLeft size={17} /> Return to lobby</button>
            : <p>Waiting for the host to return to the lobby.</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="wrap" style={{ paddingTop: 25, paddingBottom: 50 }}>
      <GameStyles />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <button className="back" onClick={returnToLobby}><ArrowLeft size={16} /> Lobby</button>
        <span className="room-pill">ROUND {currentRound} / {gameState.questions.length}</span>
      </div>

      <div style={{ textAlign: 'center', margin: '25px 0' }}>
        <div className="eyebrow">TEAM BATTLE</div>
        <h1 style={{ fontSize: 'clamp(30px, 5vw, 48px)' }}>🪢 TUG OF WAR</h1>
        <p>{isReveal ? 'The teams have battled. Check the results!' : message}</p>
      </div>

      <section className="panel" style={{ padding: 22, marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ color: '#d83b43', textAlign: 'center' }}>
            <b>TEAM RED</b>
            <div style={{ fontSize: 38, fontWeight: 900 }}>{redScore}</div>
            <small>POINTS</small>
          </div>

          <div style={{ textAlign: 'center' }}>
            <Clock size={22} />
            <div
              className={timeLeft <= 3 && !isReveal ? 'countdown-urgent' : ''}
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: timeLeft <= 3 && !isReveal ? '#d83b43' : 'inherit'
              }}
            >
              {isReveal ? '✓' : timeLeft}
            </div>
            <small>{isReveal ? 'RESULTS' : 'SECONDS LEFT'}</small>
          </div>

          <div style={{ color: '#2764ce', textAlign: 'center' }}>
            <b>TEAM BLUE</b>
            <div style={{ fontSize: 38, fontWeight: 900 }}>{blueScore}</div>
            <small>POINTS</small>
          </div>
        </div>

        <TugArena
          rope={rope}
          redScore={redScore}
          blueScore={blueScore}
          timeLeft={timeLeft}
          phase={phase}
          redPlayers={players.filter(player => player.team === 'red')}
          bluePlayers={players.filter(player => player.team === 'blue')}
        
          winner={gameState.pendingWinner === 'draw' ? null : gameState.pendingWinner}
          onHeave={() => playGameSound('heave')}
        />

        <p style={{ textAlign: 'center', fontWeight: 900, marginTop: 12 }}>
          {rope < 50 ? '🔴 RED IS PULLING AHEAD!' : rope > 50 ? '🔵 BLUE IS PULLING AHEAD!' : '⚡ THE ROPE IS BALANCED!'}
        </p>
      </section>

      {isReveal ? (
        <section className="panel result-reveal" style={{ padding: 25, textAlign: 'center' }}>
          <div className="eyebrow">TIME IS UP · ROUND RESULTS</div>
          <h2 style={{ fontSize: 'clamp(23px, 4vw, 32px)' }}>LET'S SEE WHO PULLED AHEAD!</h2>

          <div style={{ display: 'flex', gap: 12, margin: '20px 0', flexWrap: 'wrap' }}>
            <div className="result-team-card red">
              TEAM RED
              <strong>+{gameState.lastResult?.redCorrect || 0}</strong>
              <small>Correct answers</small>
              <p style={{ marginBottom: 0 }}>
                {gameState.lastResult?.redAnswered || 0} answered
              </p>
            </div>

            <div className="result-team-card blue">
              TEAM BLUE
              <strong>+{gameState.lastResult?.blueCorrect || 0}</strong>
              <small>Correct answers</small>
              <p style={{ marginBottom: 0 }}>
                {gameState.lastResult?.blueAnswered || 0} answered
              </p>
            </div>
          </div>

          <div style={{ background: '#f5f3ec', borderRadius: 12, padding: 15 }}>
            <small style={{ fontWeight: 900 }}>CORRECT ANSWER</small>
            <h3 style={{ margin: '8px 0' }}>
              {gameState.lastResult?.correctAnswer || 'No answer recorded'}
            </h3>
          </div>

          {gameState.pendingWinner && (
            <h2 style={{ marginTop: 18 }}>
              {gameState.pendingWinner === 'red'
                ? '🔴 TEAM RED HAS WON!'
                : gameState.pendingWinner === 'blue'
                  ? '🔵 TEAM BLUE HAS WON!'
                  : "IT'S A DRAW!"}
            </h2>
          )}

          <p style={{ fontWeight: 800, marginTop: 18 }}>
            {gameState.pendingWinner ? 'Final results coming up...' : 'Next question starting automatically...'}
          </p>
        </section>
      ) : (
        <section className="panel" style={{ padding: 25 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12, fontWeight: 900 }}>
            <span>QUESTION {currentRound}</span>
            <span>{currentQuestion?.category?.toUpperCase()}</span>
          </div>

          <h2 style={{ fontSize: 'clamp(22px, 4vw, 32px)', margin: '24px 0' }}>
            {currentQuestion?.q}
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {currentQuestion?.options.map((option, index) => (
              <button
                key={index}
                disabled={selectedAnswer !== null || !myTeam || timeLeft <= 0 || phase !== 'question'}
                onClick={() => submitAnswer(index)}
                className={selectedAnswer === index ? 'answer-submitted' : ''}
                style={{
                  minHeight: 65,
                  padding: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  border: '2px solid #171717',
                  borderRadius: 12,
                  background: selectedAnswer === index ? '#d8f5df' : '#f8f7f2',
                  color: '#171717',
                  fontWeight: 800,
                  textAlign: 'left',
                  cursor: selectedAnswer !== null || !myTeam || timeLeft <= 0 ? 'default' : 'pointer',
                  opacity: selectedAnswer !== null && selectedAnswer !== index ? 0.65 : 1
                }}
              >
                <span style={{ display: 'grid', placeItems: 'center', width: 30, height: 30, flexShrink: 0, border: '2px solid #171717', borderRadius: 8 }}>
                  {String.fromCharCode(65 + index)}
                </span>
                {option}
                {selectedAnswer === index && <Check size={18} />}
              </button>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 20, fontWeight: 800 }}>
            {myTeam
              ? selectedAnswer !== null
                ? 'Your answer has been submitted. Wait for the results!'
                : `YOU ARE PLAYING FOR TEAM ${myTeam.toUpperCase()}`
              : 'You are the host. Watch the teams battle!'}
          </div>

          {timeLeft === 0 && (
            <p style={{ textAlign: 'center', fontWeight: 900, color: '#d83b43' }}>
              TIME IS UP! CALCULATING RESULTS...
            </p>
          )}
        </section>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 20 }}>
        <span style={{ fontSize: 12, fontWeight: 800 }}>
          <Users size={15} style={{ verticalAlign: 'middle' }} />{' '}
          {players.filter(player => player.team === 'red').length} Red
          {' · '}
          {players.filter(player => player.team === 'blue').length} Blue
        </span>

        {isHost && (
          <button className="primary" onClick={endGame}>End game</button>
        )}
      </div>
    </main>
  );
}

/* =========================================
   MAIN APPLICATION
========================================= */

/* =========================================
   HEAD TILT QUIZ — TWO-CHOICE CAMERA GAME
========================================= */

function App() {
  const [view, setView] = useState(() =>
    new URLSearchParams(window.location.search).has('room') ? 'join' : 'home'
  );

  const [room, setRoom] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [players, setPlayers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [orbitPlayers, setOrbitPlayers] = useState([]);
  const [questionBanks, setQuestionBanks] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('deg-question-banks-v1') || 'null');
      if (saved && typeof saved === 'object') {
        const savedTug = Array.isArray(saved.tug) ? saved.tug : [];
        const savedTilt = Array.isArray(saved.tilt) ? saved.tilt : [];
        const savedTugIds = new Set(savedTug.map(question => question?.id));
        const savedTiltIds = new Set(savedTilt.map(question => question?.id));
        const missingTugQuestions = TUG_STARTER_QUESTIONS.filter(
          question => !savedTugIds.has(question.id)
        );
        const missingTiltQuestions = HEAD_TILT_STARTER_QUESTIONS.filter(
          question => !savedTiltIds.has(question.id)
        );

        return {
          tug: [...savedTug, ...missingTugQuestions],
          mine: Array.isArray(saved.mine) ? saved.mine : [],
          tilt: [...savedTilt, ...missingTiltQuestions]
        };
      }

      return initialQuestionBanks;
    } catch {
      return initialQuestionBanks;
    }
  });
  const [questionBankGame, setQuestionBankGame] = useState('tug');
  const [selectedGame, setSelectedGame] = useState('tug');
  const [activeGame, setActiveGame] = useState(null);
  const [headTiltPreview, setHeadTiltPreview] = useState(false);
  const [notice, setNotice] = useState('Your game room is ready to customise.');
  const [newQuestion, setNewQuestion] = useState({
    q: '',
    category: 'General Knowledge',
    options: ['', '', '', ''],
    answer: 0
  });
  const [showAdd, setShowAdd] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [rounds, setRounds] = useState(5);
  const [joinPin, setJoinPin] = useState(() =>
    new URLSearchParams(window.location.search).get('room') || ''
  );
  const [joinName, setJoinName] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const [playerEmoji, setPlayerEmoji] = useState(() => {
    return window.localStorage.getItem('deg-player-emoji') || '😀';
  });

  const [soundEffectsOn, setSoundEffectsOn] = useState(() => {
    return window.localStorage.getItem('deg-sound-effects') !== 'false';
  });

  const [backgroundMusicOn, setBackgroundMusicOn] = useState(() => {
    return window.localStorage.getItem('deg-background-music') !== 'false';
  });

  const [settingsName, setSettingsName] = useState('');
  const [settingsSaving, setSettingsSaving] = useState(false);
  const questions = questionBanks[selectedGame] || [];
  const bankQuestions = questionBanks[questionBankGame] || [];
  const bankGameInfo = games.find(game => game.id === questionBankGame) || games[0];

  useEffect(() => {
    try {
      window.localStorage.setItem('deg-question-banks-v1', JSON.stringify(questionBanks));
    } catch (error) {
      console.warn('Could not save the question bank in this browser:', error);
    }
  }, [questionBanks]);

  // Separate background music for the lobby and active game. Existing sound effects are untouched.
    useEffect(() => {
    sounds.setSettings({
  effects: soundEffectsOn,
  scrolling: soundEffectsOn,
  music: backgroundMusicOn
});

    if (!backgroundMusicOn) {
      sounds.stopMusic();
    } else if (view === 'lobby') {
      sounds.startMusic('lobby');
    } else if (view === 'game') {
      sounds.startMusic('game');
    } else {
      sounds.stopMusic();
    }

    return () => sounds.stopMusic();
  }, [view, soundEffectsOn, backgroundMusicOn]);

  const isHost = Boolean(room?.hostId && currentUserId && room.hostId === currentUserId);
  const code = room?.code || '------';

  const inviteUrl = useMemo(() => {
    if (!room?.code) return '';
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('room', room.code);
    return url.toString();
  }, [room]);

  const hostPlayer = player => player.userId === room?.hostId;

  async function ensureSignedIn() {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;

    if (sessionData.session) {
      setCurrentUserId(sessionData.session.user.id);
      return sessionData.session.user;
    }

    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    if (!data.user) throw new Error('Could not create a player session.');

    setCurrentUserId(data.user.id);
    return data.user;
  }

  async function loadRoomPlayers(roomId) {
    const { data, error } = await supabase
      .from('room_players')
      .select('id, user_id, display_name, team, ready, joined_at')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true });

    if (error) throw error;

    setPlayers((data || []).map(player => ({
      id: player.id,
      userId: player.user_id,
      name: player.display_name,
      team: player.team,
      ready: player.ready
    })));
  }

  async function createRoom(gameId = null) {
    if (gameId) setSelectedGame(gameId);
    (sounds.unlockAudio || sounds.unlock)?.();
    setBusy(true);

    try {
      const user = await ensureSignedIn();
      const roomCode = String(Math.floor(100000 + Math.random() * 900000));

      const { data: createdRoom, error: roomError } = await supabase
        .from('game_rooms')
        .insert({ room_code: roomCode, host_id: user.id })
        .select('id, room_code, host_id, status')
        .single();

      if (roomError) throw roomError;

      const { error: playerError } = await supabase
        .from('room_players')
        .insert({
          room_id: createdRoom.id,
          user_id: user.id,
          display_name: 'Host',
          team: null,
          ready: true
        });

      if (playerError) throw playerError;

      setRoom({
        id: createdRoom.id,
        code: createdRoom.room_code,
        hostId: createdRoom.host_id
      });

      await loadRoomPlayers(createdRoom.id);
      setView('lobby');
      setNotice('Room created. Share the PIN or QR code with your players.');
    } catch (error) {
      console.error('Create room failed:', error);
      setNotice(error.message || 'Could not create the room. Check your Supabase settings.');
    } finally {
      setBusy(false);
    }
  }

  async function joinRoom() {
    if (!joinPin.trim() || !joinName.trim()) {
      setNotice('Enter the room PIN and your display name.');
      return;
    }

    (sounds.unlockAudio || sounds.unlock)?.();
    setBusy(true);

    try {
      const user = await ensureSignedIn();

      const { data: foundRoom, error: findError } = await supabase
        .from('game_rooms')
        .select('id, room_code, host_id, status')
        .eq('room_code', joinPin.trim())
        .eq('status', 'waiting')
        .maybeSingle();

      if (findError) throw findError;
      if (!foundRoom) throw new Error('Room not found. Check the PIN and try again.');

      const { data: existingPlayer, error: existingError } = await supabase
        .from('room_players')
        .select('id')
        .eq('room_id', foundRoom.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingError) throw existingError;

      if (existingPlayer) {
        const { error } = await supabase
          .from('room_players')
          .update({ display_name: joinName.trim(), ready: true })
          .eq('id', existingPlayer.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('room_players')
          .insert({
            room_id: foundRoom.id,
            user_id: user.id,
            display_name: joinName.trim(),
            team: null,
            ready: true
          });

        if (error) throw error;
      }

      setRoom({
        id: foundRoom.id,
        code: foundRoom.room_code,
        hostId: foundRoom.host_id
      });

      await loadRoomPlayers(foundRoom.id);
      setView('lobby');
      setNotice('You joined the room. Waiting for the host to assign teams and start.');
    } catch (error) {
      console.error('Join room failed:', error);
      setNotice(error.message || 'Could not join the room.');
    } finally {
      setBusy(false);
    }
  }

  async function distributeTeams() {
    if (!room?.id || !isHost || isAssigning) return;

    const participants = players.filter(player => !hostPlayer(player));

    if (participants.length < 2) {
      setNotice('At least two participants are needed to assign teams.');
      return;
    }

    setIsAssigning(true);
    setNotice('The names are gathering. Team draw is starting...');

    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    let remaining = [...shuffled];

    setOrbitPlayers(remaining);

    try {
      let redCount = 0;
      let blueCount = 0;

      for (let index = 0; index < shuffled.length; index++) {
        await new Promise(resolve => window.setTimeout(resolve, 1250));

        const selected = shuffled[index];
        const team = redCount <= blueCount ? 'red' : 'blue';

        if (team === 'red') redCount++;
        else blueCount++;

        const { error } = await supabase
          .from('room_players')
          .update({ team })
          .eq('id', selected.id)
          .eq('room_id', room.id);

        if (error) throw error;

        setPlayers(previous =>
          previous.map(player =>
            player.id === selected.id ? { ...player, team } : player
          )
        );

        remaining = remaining.filter(player => player.id !== selected.id);
        setOrbitPlayers(remaining);
        setNotice(`${selected.name} has joined Team ${team === 'red' ? 'Red' : 'Blue'}!`);
      }

      await loadRoomPlayers(room.id);
      setNotice('Everyone has been assigned. Teams are ready!');
    } catch (error) {
      console.error('Team assignment failed:', error);
      await loadRoomPlayers(room.id).catch(() => {});
      setNotice(error.message || 'Team assignment stopped. Please try again.');
    } finally {
      setOrbitPlayers([]);
      setIsAssigning(false);
    }
  }

  useEffect(() => {
    if (!room?.id) return;

    const playerChannel = supabase
      .channel(`room-players-${room.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_players',
          filter: `room_id=eq.${room.id}`
        },
        payload => {
          // Announce a newly joined player to everyone already in the room.
          if (
            payload.eventType === 'INSERT' &&
            payload.new?.user_id !== currentUserId
          ) {
            const playerName = String(
              payload.new?.display_name || ''
            ).trim();

            if (playerName && 'speechSynthesis' in window) {
              const greeting = new SpeechSynthesisUtterance(
                `Welcome, ${playerName}!`
              );

              greeting.rate = 0.95;
              greeting.pitch = 1;
              greeting.volume = 1;

              window.speechSynthesis.speak(greeting);
            }
          }

          loadRoomPlayers(room.id).catch(error =>
            console.error('Could not refresh players:', error)
          );
        }
      )
      .subscribe();

    const roomChannel = supabase
      .channel(`room-state-${room.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_rooms',
          filter: `id=eq.${room.id}`
        },
        payload => {
          if (
            ['tug', 'tilt'].includes(payload.new.active_game) &&
            ['playing', 'finished'].includes(payload.new.status)
          ) {
            setActiveGame(payload.new.active_game);
            // Start game music immediately for players entering through realtime updates.
            sounds.startMusic('game');
            setView('game');
          }

          if (payload.new.status === 'waiting' && payload.old?.status !== 'waiting') {
            setActiveGame(null);
            setView('lobby');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(playerChannel);
      supabase.removeChannel(roomChannel);
    };
  }, [room?.id, currentUserId]);

  async function startGame(id) {
    if (!isHost) return;

    // Resume the browser audio context directly inside the Start Game click,
    // before the Supabase request yields control. Browsers can block audio
    // started only after an awaited network request.
    (sounds.unlockAudio || sounds.unlock)?.();

    const participants = players.filter(player => !hostPlayer(player));
    const everyoneAssigned =
      participants.length >= 2 && participants.every(player => player.team);

    if (!everyoneAssigned && id !== 'tilt') {
      setNotice('Assign everyone to a team before starting the game.');
      return;
    }

    if (!['tug', 'tilt'].includes(id)) {
      setNotice('This game is coming next. Head Tilt Quiz and Tug of War are available now.');
      return;
    }

    const gameQuestions = (questionBanks[id] || []).filter(question =>
      question && typeof question.q === 'string' && question.q.trim() &&
      Array.isArray(question.options) && question.options.length >= (id === 'tilt' ? 2 : 4)
    );
    if (!gameQuestions.length && id === 'tilt') {
      setHeadTiltPreview(true);
      setActiveGame('tilt');
      setNotice('Head Tilt test mode opened. Use Camera Practice or Solo Quiz while you prepare the question bank and teams.');
      setView('game');
      return;
    }
    if (!gameQuestions.length) {
      setQuestionBankGame(id);
      setNotice(`Add at least one complete question to the ${games.find(game => game.id === id)?.name || 'game'} question bank before starting.`);
      setView('question-bank');
      return;
    }

    const selectedQuestions = gameQuestions.slice(0, Math.max(1, Math.min(Number(rounds) || gameQuestions.length, gameQuestions.length))).map(question => ({
      ...question,
      options: id === 'tilt' ? question.options.slice(0, 2) : question.options,
      answer: id === 'tilt' ? (Number(question.answer) === 1 ? 1 : 0) : question.answer
    }));

    const tiltTeams = {
      red: participants.filter(player => player.team === 'red'),
      blue: participants.filter(player => player.team === 'blue')
    };
    if (id === 'tilt' && (!everyoneAssigned || !tiltTeams.red.length || !tiltTeams.blue.length)) {
      setHeadTiltPreview(true);
      setActiveGame('tilt');
      setNotice('Head Tilt test mode opened. Camera Practice and Solo Quiz are ready; multiplayer starts when both teams have players.');
      setView('game');
      return;
    }
    setHeadTiltPreview(false);
    const firstTeam = id === 'tilt' ? (Math.random() < 0.5 ? 'red' : 'blue') : null;
    const firstPlayer = id === 'tilt'
      ? tiltTeams[firstTeam][Math.floor(Math.random() * tiltTeams[firstTeam].length)]
      : null;
    if (id === 'tilt' && !firstPlayer?.id) {
      setNotice('Could not select a player. Please refresh the room and assign teams again.');
      return;
    }

    const initialState = id === 'tilt' ? {
      status: 'playing', phase: 'announce', round: 1, scores: { red: 0, blue: 0 },
      questions: selectedQuestions, selectedTeam: firstTeam, selectedPlayerId: firstPlayer.id,
      usedPlayers: { red: firstTeam === 'red' ? [firstPlayer.id] : [], blue: firstTeam === 'blue' ? [firstPlayer.id] : [] },
      deadline: null, winner: null, lastResult: null
    } : {
      status: 'playing', phase: 'question', round: 1, rope: 50,
      scores: { red: 0, blue: 0 }, questions: selectedQuestions,
      deadline: Date.now() + ROUND_TIME * 1000, revealUntil: null,
      pendingWinner: null, winner: null, lastResult: null
    };

    setBusy(true);

    try {
      const { error } = await supabase
        .from('game_rooms')
        .update({
          active_game: id,
          game_state: initialState,
          current_round: 1,
          status: 'playing'
        })
        .eq('id', room.id);

      if (error) throw error;

      setSelectedGame(id);
      setHeadTiltPreview(false);
      setActiveGame(id);
      // Start game music directly from the host's Start Game click.
      sounds.startMusic('game');
      setView('game');
    } catch (error) {
      console.error('Could not start game:', error);
      setNotice(error.message || `Could not start ${id === 'tilt' ? 'Head Tilt Quiz' : 'Tug of War'}.`);
    } finally {
      setBusy(false);
    }
  }

  function addQuestion() {
    const questionText = newQuestion.q.trim();

    const optionCount = questionBankGame === 'tilt' ? 2 : 4;
    const chosenOptions = newQuestion.options.slice(0, optionCount);
    if (!questionText || chosenOptions.some(option => !option.trim())) {
      setNotice(`Enter a question and all ${optionCount} answer choices before saving.`);
      return;
    }

    const savedQuestion = {
      ...newQuestion,
      q: questionText,
      options: chosenOptions.map(option => option.trim()),
      id: editingQuestionId || Date.now(),
      difficulty: 'Medium'
    };

    setQuestionBanks(previous => ({
      ...previous,
      [questionBankGame]: editingQuestionId
        ? (previous[questionBankGame] || []).map(question => question.id === editingQuestionId ? savedQuestion : question)
        : [...(previous[questionBankGame] || []), savedQuestion]
    }));

    setNewQuestion({
      q: '',
      category: 'General Knowledge',
      options: ['', '', '', ''],
      answer: 0
    });

    setShowAdd(false);
    setEditingQuestionId(null);
    setNotice('Question saved in this browser.');
  }

  const assignedPlayers = players.filter(player => !hostPlayer(player) && player.team);

  const allParticipantsAssigned =
    players.filter(player => !hostPlayer(player)).length >= 2 &&
    players.filter(player => !hostPlayer(player)).every(player => player.team);

  const selectedGameInfo = games.find(game => game.id === selectedGame);
  async function savePlayerSettings() {
    const newName = settingsName.trim();

    if (!newName) {
      setNotice('Enter a display name before saving.');
      return;
    }

    setSettingsSaving(true);

    try {
      if (room?.id && currentUserId) {
        const { error } = await supabase
          .from('room_players')
          .update({ display_name: newName })
          .eq('room_id', room.id)
          .eq('user_id', currentUserId);

        if (error) throw error;

        await loadRoomPlayers(room.id);
      }

      setJoinName(newName);

      window.localStorage.setItem('deg-player-emoji', playerEmoji);
      window.localStorage.setItem('deg-sound-effects', String(soundEffectsOn));
      window.localStorage.setItem('deg-background-music', String(backgroundMusicOn));

      sounds.setSettings({
        effects: soundEffectsOn,
        music: backgroundMusicOn
      });

      setNotice('Your settings have been saved.');
      setShowSettings(false);
    } catch (error) {
      console.error('Could not save player settings:', error);
      setNotice(error.message || 'Could not save your settings.');
    } finally {
      setSettingsSaving(false);
    }
  }
  return (
    <div
      className="app"
      onPointerOver={(event) => {
        const target = event.target.closest('button:not(:disabled), [role="button"]:not([aria-disabled="true"])');
        if (target && !target.contains(event.relatedTarget)) {
          sounds.unlock();
          sounds.hover();
        }
      }}
      onClickCapture={(event) => {
        const target = event.target.closest('button:not(:disabled), [role="button"]:not([aria-disabled="true"])');
        if (target) {
          sounds.unlock();
          sounds.select();
        }
      }}
    >
      <header className="topbar">
        <button className="brand" onClick={() => setView(room ? 'lobby' : 'home')}>
          <span className="brand-mark">D!</span>
          <span>DEG <b>REMOTE GAMES</b></span>
        </button>

        <div className="top-right">
          <span className="live-dot" />
          <span>GAME NIGHT MODE</span>
          <button
  className="icon-btn"
  title="Settings"
  onClick={() => {
    setSettingsName(
      players.find(player => player.userId === currentUserId)?.name || joinName || ''
    );
    setShowSettings(true);
  }}
>
  <Settings size={18} />
</button>
        </div>
      </header>

      {view === 'home' && (
        <main className="hero wrap">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={15} /> THE ONLINE GAME ARENA</div>
            <h1>READY TO CAUSE<br /><span>GAME CHAOS?</span></h1>
            <p>Three games. Two teams. One epic experience. Bring everyone together for a little friendly competition.</p>

            <div className="hero-actions">
              <button className="primary" onClick={createRoom} disabled={busy}>
                <Play size={17} fill="currentColor" />
                {busy ? 'Creating room...' : 'Create a game room'}
              </button>
              <button className="secondary" onClick={() => setView('join')}>
                Join with PIN <ArrowLeft size={16} />
              </button>
            </div>

            <div className="hero-foot">
              <span><Users size={15} /> Multiplayer party games</span>
              <span><Trophy size={15} /> Team competition</span>
            </div>
          </div>

          <div className="mascot-card">
            <div className="sticker">LET'S PLAY!</div>
            <div className="mascot">
              <span className="hair">〰〰</span>
              <span className="eyes">×　×</span>
              <span className="mouth">👅</span>
            </div>
            <div className="scribble">NO<br />CHILL.</div>
            <div className="mascot-caption">YOUR GAME NIGHT JUST GOT WEIRD.</div>
          </div>

          <section className="game-preview">
            <div className="section-head">
              <div>
                <div className="eyebrow">PICK YOUR POISON</div>
                <h2>Three ways to win.</h2>
              </div>
              <span className="small-note">ALL GAMES IN ONE ROOM</span>
            </div>

            <div className="game-grid">
              {games.map(game => (
                <article
                  className={`game-card ${game.id === 'tug' ? 'game-card-available' : 'game-card-coming-soon'}`}
                  key={game.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Create a room for ${game.name}`}
                  onClick={() => createRoom(game.id)}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      createRoom(game.id);
                    }
                  }}
                  style={{ cursor: busy ? 'wait' : 'pointer' }}
                >
                  <div className="game-emoji">{game.emoji}</div>
                  <span className="game-tag">{game.tag}</span>
                  <h3>{game.name}</h3>
                  <p>{game.desc}</p>
                  <span className="card-arrow">↗</span>
                  {game.id === 'tug' && (
                    <small style={{ display: 'inline-block', marginTop: 12, fontWeight: 900 }}>
                      AVAILABLE IN GAME ROOM
                    </small>
                  )}
                </article>
              ))}
            </div>
          </section>
        </main>
      )}

      {view === 'join' && (
        <main className="wrap narrow">
          <button className="back" onClick={() => setView('home')}><ArrowLeft size={16} /> Back</button>
          <div className="panel">
            <div className="eyebrow">PLAYER ENTRY</div>
            <h1>JOIN THE<br /><span>MAYHEM.</span></h1>
            <p>Enter the six-digit room PIN shared by your host.</p>

            <input
              className="pin-input"
              maxLength={6}
              value={joinPin}
              onChange={event => setJoinPin(event.target.value.replace(/\D/g, ''))}
              placeholder="000000"
            />

            <input
              className="text-input"
              value={joinName}
              onChange={event => setJoinName(event.target.value)}
              placeholder="Your display name"
            />

            <button className="primary full" onClick={joinRoom} disabled={busy}>
              {busy ? 'Joining...' : 'Join room'} <ArrowLeft size={16} />
            </button>

            <small>Enter the PIN provided by your host. You do not need to create an account.</small>
          </div>
        </main>
      )}

      {view === 'lobby' && (
        <main className="wrap dashboard compact-dashboard">
          <div className="dash-head">
            <button className="back" onClick={() => setView('home')}><ArrowLeft size={16} /> Home</button>
          </div>

          <div className="compact-lobby-heading">
            <div className="eyebrow">{isHost ? 'HOST CONTROL CENTRE' : 'PLAYER WAITING ROOM'}</div>
            <h1>THE <span>LOBBY.</span></h1>
            <p>{notice}</p>
          </div>

          <div className="lobby-top-grid">
            <section className="panel player-panel">
              <div className="panel-head">
                <h2><Users size={20} /> Players <em>{players.length}</em></h2>
                <span className="small-note">{isAssigning ? 'TEAM DRAW IN PROGRESS' : 'PLAYERS IN THIS ROOM'}</span>
              </div>

              {isAssigning && (
                <div className="team-draw">
                  <div className="draw-heading">
                    <span className="eyebrow">LIVE TEAM DRAW</span>
                    <span className="draw-status"><span className="live-dot" /> NAMES IN MOTION</span>
                  </div>

                  <div className="orbit-stage">
                    <div className="orbit-centre"><span>D!</span><small>TEAM<br />DRAW</small></div>
                    <div className="orbit-ring">
                      {orbitPlayers.map((player, index) => {
                        const angle = (360 / Math.max(orbitPlayers.length, 1)) * index;
                        return (
                          <div className="orbit-name" key={player.id} style={{ '--orbit-angle': `${angle}deg` }}>
                            <span>{player.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <p className="draw-caption">{orbitPlayers.length} players remaining · assigning teams one by one</p>
                </div>
              )}

              {isAssigning || assignedPlayers.length > 0 ? (
                <>
                  {players.filter(hostPlayer).map((player, index) => {
                    const avatar = makeAvatar(player.name, index);
                    return (
                      <div className="player-row host-row host-neutral-row" key={player.id}>
                        <div className={`avatar v${avatar.variant}`}>{avatar.initial}</div>
                        <div className="player-identity">
                          <b>{player.name}</b>
                          <small><UserRound size={11} /> ROOM HOST</small>
                        </div>
                        <span className="team-label neutral">HOST · NEUTRAL</span>
                      </div>
                    );
                  })}

                  <div className="team-columns">
                    {['red', 'blue'].map(team => (
                      <div className={`team-column ${team}-column`} key={team}>
                        <div className="team-column-head">
                          <b>TEAM {team.toUpperCase()}</b>
                          <em>{players.filter(p => !hostPlayer(p) && p.team === team).length}</em>
                        </div>

                        {players.filter(p => !hostPlayer(p) && p.team === team).map((player, index) => {
                          const avatar = makeAvatar(player.name, index);
                          return (
                            <div className="player-row" key={player.id}>
                              <div className={`avatar v${avatar.variant}`}>{avatar.initial}</div>
                              <div className="player-identity"><b>{player.name}</b></div>
                            </div>
                          );
                        })}

                        {!players.some(p => !hostPlayer(p) && p.team === team) && (
                          <p className="empty-team">Waiting for players...</p>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="player-list">
                  {players.map((player, index) => {
                    const avatar = makeAvatar(player.name, index);
                    const host = hostPlayer(player);

                    return (
                      <div className="player-row" key={player.id}>
                        <div className={`avatar v${avatar.variant}`}>{avatar.initial}</div>
                        <div className="player-identity">
                          <b>{player.name}</b>
                          {host && <small><UserRound size={11} /> ROOM HOST</small>}
                        </div>
                        {host
                          ? <span className="team-label neutral">HOST · NEUTRAL</span>
                          : <span className="team-label unset">NOT ASSIGNED</span>}
                        <span className={player.ready ? 'ready' : 'waiting'}>
                          {player.ready ? 'READY' : 'NOT READY'}
                        </span>
                      </div>
                    );
                  })}
                  {!players.length && <p className="muted">Waiting for players to join...</p>}
                </div>
              )}

              {isHost && (
                <div className="team-actions">
                  <button
                    className="primary"
                    onClick={distributeTeams}
                    disabled={busy || isAssigning || players.filter(p => !hostPlayer(p)).length < 2}
                  >
                    <Users size={16} /> {isAssigning ? 'Assigning players...' : 'Assign to Team'}
                  </button>

                  <button
                    className="secondary"
                    onClick={distributeTeams}
                    disabled={busy || isAssigning || players.filter(p => !hostPlayer(p)).length < 2}
                  >
                    <Shuffle size={16} /> Shuffle Teams
                  </button>
                </div>
              )}

              {!isHost && <p className="muted waiting-message">The host will assign teams and start the game.</p>}
            </section>

            <aside className="room-invite invite-compact">
              <div className="invite-pin-label">ROOM PIN</div>
              <div className="invite-pin-number">{code}</div>
              <div className="qr-frame">
                {inviteUrl && <QRCodeSVG value={inviteUrl} size={176} level="H" includeMargin />}
              </div>
              <b>SCAN TO JOIN</b>
              <small>Scan with your phone camera</small>
              <button className="secondary" onClick={() => navigator.clipboard?.writeText(inviteUrl)} disabled={!inviteUrl}>
                <Copy size={14} /> Copy invite link
              </button>
              {window.location.hostname === 'localhost' && (
                <small className="qr-warning">For phones to join, use your computer's network URL or deploy the app.</small>
              )}
            </aside>
          </div>

          <div className="lobby-controls">
            {isHost ? (
              <section className="panel game-selection-panel">
                <div className="panel-head">
                  <h2><Gamepad2 size={20} /> Game session</h2>
                  <span className="small-note">HOST ONLY</span>
                </div>

                <div className="game-control-row">
                  <div className="game-control-choice">
                    <label className="game-select-label" htmlFor="game-choice">CHOOSE A GAME</label>
                    <select
                      id="game-choice"
                      className="game-select"
                      value={selectedGame}
                      onPointerEnter={() => sounds.hover()}
                      onFocus={() => sounds.hover()}
                      onChange={event => {
                        sounds.select();
                        setSelectedGame(event.target.value);
                      }}
                    >
                      {games.map(game => <option key={game.id} value={game.id}>{game.emoji} {game.name}</option>)}
                    </select>
                    <p className="muted selected-game-description">{selectedGameInfo?.desc}</p>
                  </div>

                  <div className="round-control">
                    <label className="setting-label">QUESTIONS PER GAME <b>{rounds}</b></label>
                    <input type="range" min="1" max="30" value={rounds} onChange={event => setRounds(Number(event.target.value))} />
                  </div>

                  <div className="game-control-actions">
                    <button className="primary full" onClick={() => startGame(selectedGame)} disabled={busy || isAssigning || (!allParticipantsAssigned && selectedGame !== 'tilt')}>
                      <Play size={17} fill="currentColor" /> Start game
                    </button>
                    <button className="secondary full question-bank-link" onClick={() => { setQuestionBankGame(selectedGame); setShowAdd(false); setView('question-bank'); }}>
                      <BookOpen size={16} /> Question Bank
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <section className="panel player-waiting-panel">
                <div className="waiting-icon">🎮</div>
                <h2>You're in!</h2>
                <p>Stay here while the host gets everyone organised. Your team and game will be announced when the host is ready.</p>
              </section>
            )}
          </div>
        </main>
      )}

      {view === 'question-bank' && isHost && (
        <main className="wrap dashboard">
          <div className="dash-head">
            <button className="back" onClick={() => setView('lobby')}><ArrowLeft size={16} /> Back to lobby</button>
            <span className="room-pill">HOST ONLY · QUESTION BANK</span>
          </div>

          <div className="page-heading">
            <div className="eyebrow"><BookOpen size={15} /> HOST CONTENT</div>
            <h1>QUESTION <span>BANK.</span></h1>
            <p>Choose a game below to view and manage only that game's questions.</p>
          </div>

          <section className="panel question-panel standalone-question-panel">
            <div className="game-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, marginBottom: 24 }}>
              {games.map(game => (
                <button
                  type="button"
                  key={game.id}
                  onClick={() => { setQuestionBankGame(game.id); setShowAdd(false); setEditingQuestionId(null); }}
                  aria-pressed={questionBankGame === game.id}
                  className={questionBankGame === game.id ? 'primary' : 'secondary'}
                  style={{ minHeight: 104, padding: 16, textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, outline: questionBankGame === game.id ? '3px solid rgba(124, 92, 255, .25)' : 'none' }}
                >
                  <span style={{ fontSize: 25 }}>{game.emoji}</span>
                  <b>{game.name}</b>
                  <small>{(questionBanks[game.id] || []).length} questions</small>
                </button>
              ))}
            </div>

            <div className="panel-head">
              <div>
                <h2>{bankGameInfo.name} questions <em>{bankQuestions.length}</em></h2>
                <p className="muted">{questionBankGame === 'tilt' ? 'Each question has a LEFT answer and a RIGHT answer.' : 'Each question has four answer choices.'}</p>
              </div>
              <button className="primary" onClick={() => { setEditingQuestionId(null); setNewQuestion({ q: '', category: 'General Knowledge', options: ['', '', '', ''], answer: 0 }); setShowAdd(value => !value); }}><Plus size={16} /> Add question</button>
            </div>

            {showAdd && (
              <div className="question-form">
                <input className="text-input" value={newQuestion.q} onChange={event => setNewQuestion(q => ({ ...q, q: event.target.value }))} placeholder="Type your question" />
                <input className="text-input" value={newQuestion.category} onChange={event => setNewQuestion(q => ({ ...q, category: event.target.value }))} placeholder="Category" />

                {newQuestion.options.slice(0, questionBankGame === 'tilt' ? 2 : 4).map((option, index) => (
                  <input
                    className="text-input"
                    key={index}
                    value={option}
                    onChange={event => setNewQuestion(q => ({
                      ...q,
                      options: q.options.map((value, i) => i === index ? event.target.value : value)
                    }))}
                    placeholder={questionBankGame === 'tilt' ? (index === 0 ? 'LEFT answer' : 'RIGHT answer') : `Option ${String.fromCharCode(65 + index)}`}
                  />
                ))}

                <label>
                  Correct answer
                  <select value={newQuestion.answer} onChange={event => setNewQuestion(q => ({ ...q, answer: Number(event.target.value) }))}>
                    {newQuestion.options.slice(0, questionBankGame === 'tilt' ? 2 : 4).map((_, index) => (
                      <option key={index} value={index}>{questionBankGame === 'tilt' ? (index === 0 ? 'LEFT' : 'RIGHT') : `Option ${String.fromCharCode(65 + index)}`}</option>
                    ))}
                  </select>
                </label>

                <div className="form-actions">
                  <button className="primary" onClick={addQuestion}>{editingQuestionId ? 'Update question' : 'Save question'}</button>
                  <button className="secondary" onClick={() => { setShowAdd(false); setEditingQuestionId(null); }}>Cancel</button>
                </div>
              </div>
            )}

            <div className="question-list">
              {bankQuestions.length === 0 ? (
                <div className="empty-questions" style={{ padding: 24, textAlign: 'center' }}>
                  <BookOpen size={28} />
                  <h3>No {bankGameInfo.name} questions yet</h3>
                  <p className="muted">Add questions here. They will be saved only to {bankGameInfo.name}.</p>
                </div>
              ) : bankQuestions.map((question, index) => (
                <article className="bank-question" key={question.id}>
                  <div className="bank-question-title">
                    <span className="q-number">{String(index + 1).padStart(2, '0')}</span>
                    <div>
                      <b>{question.q}</b>
                      <small>{question.category} · {question.difficulty}</small>
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                      <button className="secondary" type="button" onClick={() => { setEditingQuestionId(question.id); setNewQuestion({ q: question.q, category: question.category || 'General Knowledge', options: [...question.options, '', '', '', ''].slice(0, 4), answer: Number(question.answer) || 0 }); setShowAdd(true); }}>Edit</button>
                      <button className="secondary" type="button" onClick={() => setQuestionBanks(previous => ({ ...previous, [questionBankGame]: (previous[questionBankGame] || []).filter(item => item.id !== question.id) }))}>Delete</button>
                    </div>
                  </div>

                  <div className="bank-options">
                    {question.options.map((option, optionIndex) => (
                      <div className={optionIndex === question.answer ? 'bank-option correct-answer' : 'bank-option'} key={optionIndex}>
                        <b>{questionBankGame === 'tilt' ? (optionIndex === 0 ? 'LEFT.' : 'RIGHT.') : `${String.fromCharCode(65 + optionIndex)}.`}</b> {option}
                        {optionIndex === question.answer && <span><Check size={13} /> CORRECT</span>}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </main>
      )}

      {view === 'question-bank' && !isHost && (
        <main className="wrap narrow">
          <section className="panel">
            <h2>Host access only</h2>
            <p>Only the room host can open the question bank.</p>
            <button className="primary" onClick={() => setView('lobby')}>Back to lobby</button>
          </section>
        </main>
      )}

      {view === 'game' && activeGame === 'tug' && (
        <TugOfWar
          room={room}
          players={players}
          currentUserId={currentUserId}
          isHost={isHost}
          questions={questions}
          rounds={rounds}
          onExit={() => {
            setActiveGame(null);
            setView('lobby');
          }}
        />
      )}

      {view === 'game' && activeGame === 'tilt' && (
        <HeadTiltGame
          room={room}
          players={players}
          currentUserId={currentUserId}
          isHost={isHost}
          questions={questionBanks.tilt || []}
          rounds={rounds}
          previewMode={headTiltPreview}
          onExit={() => { setHeadTiltPreview(false); setActiveGame(null); setView('lobby'); }}
        />
      )}

      {view === 'game' && activeGame !== 'tug' && activeGame !== 'tilt' && (
        <main className="wrap">
          <section className="panel" style={{ marginTop: 40, padding: 30, textAlign: 'center' }}>
            <h1>Game coming next!</h1>
            <p>Mine Detection is coming next. Head Tilt Quiz and Tug of War are available now.</p>
            <button className="primary" onClick={() => setView('lobby')}><ArrowLeft size={16} /> Return to lobby</button>
          </section>
        </main>
      )}

      {showSettings && (
        <div
          role="presentation"
          onClick={() => setShowSettings(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(15, 12, 25, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            overflowY: 'auto'
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            onClick={event => event.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 460,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#fff',
              color: '#171717',
              border: '3px solid #171717',
              borderRadius: 18,
              padding: 24,
              boxShadow: '8px 8px 0 #171717'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
              <div>
                <div className="eyebrow">MAKE IT YOURS</div>
                <h2 id="settings-title" style={{ margin: '5px 0 0', fontSize: 28 }}>Settings</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close settings"
                title="Close settings"
                onClick={() => setShowSettings(false)}
              >
                ×
              </button>
            </div>

            <label htmlFor="settings-display-name" style={{ display: 'block', fontWeight: 800, marginBottom: 8 }}>
              DISPLAY NAME
            </label>
            <input
              id="settings-display-name"
              className="text-input"
              type="text"
              maxLength={24}
              value={settingsName}
              onChange={event => setSettingsName(event.target.value)}
              placeholder="Enter your display name"
              style={{ width: '100%', boxSizing: 'border-box', marginBottom: 20 }}
            />

            <div style={{ fontWeight: 800, marginBottom: 10 }}>CHOOSE YOUR EMOJI</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 8, marginBottom: 22 }}>
              {['😀', '😎', '🤩', '🥳', '🤪', '😂', '😈', '👻', '🤖', '🐸', '🐼', '🦄'].map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setPlayerEmoji(emoji)}
                  aria-label={`Choose ${emoji}`}
                  aria-pressed={playerEmoji === emoji}
                  style={{
                    minHeight: 48,
                    border: playerEmoji === emoji ? '3px solid #7c3aed' : '2px solid #d4d4d4',
                    borderRadius: 10,
                    background: playerEmoji === emoji ? '#f1eaff' : '#fff',
                    fontSize: 25,
                    cursor: 'pointer'
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div style={{ fontWeight: 800, marginBottom: 10 }}>SOUND SETTINGS</div>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderTop: '1px solid #e5e5e5', cursor: 'pointer' }}>
              <span>
                <b style={{ display: 'block' }}>Sound effects</b>
                <small style={{ color: '#666' }}>Hover, clicks and game sound effects</small>
              </span>
              <input
                type="checkbox"
                checked={soundEffectsOn}
                onChange={event => setSoundEffectsOn(event.target.checked)}
                style={{ width: 20, height: 20, accentColor: '#7c3aed' }}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderTop: '1px solid #e5e5e5', borderBottom: '1px solid #e5e5e5', cursor: 'pointer' }}>
              <span>
                <b style={{ display: 'block' }}>Background music</b>
                <small style={{ color: '#666' }}>Lobby and game background music</small>
              </span>
              <input
                type="checkbox"
                checked={backgroundMusicOn}
                onChange={event => setBackgroundMusicOn(event.target.checked)}
                style={{ width: 20, height: 20, accentColor: '#7c3aed' }}
              />
            </label>

            <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
              <button
                type="button"
                className="primary"
                onClick={savePlayerSettings}
                disabled={settingsSaving}
                style={{ flex: 1 }}
              >
                {settingsSaving ? 'Saving...' : 'Save settings'}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setShowSettings(false)}
                disabled={settingsSaving}
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      )}

      <footer>
        <span>DEG REMOTE GAMES © 2026</span>
        <span>THREE GAMES. TWO TEAMS. ONE EPIC EXPERIENCE.</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);