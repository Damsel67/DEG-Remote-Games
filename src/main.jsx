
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
import TugArena from './games/tug/TugArena.jsx';

const initialQuestions = [
  { id: 1, category: 'Mathematics', difficulty: 'Easy', q: 'What is 8 × 7?', options: ['54', '56', '64', '48'], answer: 1 },
  { id: 2, category: 'Science', difficulty: 'Easy', q: 'Which planet is known as the Red Planet?', options: ['Venus', 'Jupiter', 'Mars', 'Mercury'], answer: 2 },
  { id: 3, category: 'English', difficulty: 'Medium', q: 'Which word is an adjective?', options: ['Quickly', 'Beautiful', 'Run', 'Happiness'], answer: 1 },
  { id: 4, category: 'General Knowledge', difficulty: 'Easy', q: 'How many days are in a leap year?', options: ['364', '365', '366', '367'], answer: 2 },
  { id: 5, category: 'Geography', difficulty: 'Medium', q: 'What is the capital of Ghana?', options: ['Lagos', 'Accra', 'Kumasi', 'Abuja'], answer: 1 },
  { id: 6, category: 'Mathematics', difficulty: 'Easy', q: 'What is 12 × 5?', options: ['50', '55', '60', '65'], answer: 2 },
  { id: 7, category: 'Science', difficulty: 'Easy', q: 'What gas do plants absorb?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen'], answer: 1 },
  { id: 8, category: 'General Knowledge', difficulty: 'Easy', q: 'How many continents are there?', options: ['Five', 'Six', 'Seven', 'Eight'], answer: 2 },
  { id: 9, category: 'English', difficulty: 'Medium', q: 'What is the plural of child?', options: ['Childs', 'Children', 'Childes', 'Childrens'], answer: 1 },
  { id: 10, category: 'Geography', difficulty: 'Easy', q: 'Which is the largest ocean?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3 }
];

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
   LOCAL TUG OF WAR PREVIEW
========================================= */

function TugOfWarPreview({ questions, onExit }) {
  const previewQuestions = questions.slice(0, 5);
  const [round, setRound] = useState(1);
  const [rope, setRope] = useState(50);
  const [scores, setScores] = useState({ red: 0, blue: 0 });
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('Choose an answer before time runs out!');
  const [finished, setFinished] = useState(false);
  const [winner, setWinner] = useState(null);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [deadline, setDeadline] = useState(Date.now() + ROUND_TIME * 1000);
  const [phase, setPhase] = useState('question');
  const [lastResult, setLastResult] = useState(null);

  const question = previewQuestions[round - 1];

  useEffect(() => {
    if (finished || phase !== 'question') return;

    const tick = () => {
      setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    };

    tick();
    const timer = window.setInterval(tick, 150);
    return () => window.clearInterval(timer);
  }, [deadline, finished, phase]);

  // Calculate the result when the 10-second timer expires.
  // Do not add points here. Points are committed once in the reveal effect.
  useEffect(() => {
    if (finished || phase !== 'question' || timeLeft !== 0) return;

    const team = round % 2 === 1 ? 'red' : 'blue';
    const correct = selected !== null && selected === question?.answer;

    const redCorrect = correct && team === 'red' ? 1 : 0;
    const blueCorrect = correct && team === 'blue' ? 1 : 0;

    if (correct) {
      setRope(previous =>
        Math.max(0, Math.min(100, previous + (team === 'red' ? -8 : 8)))
      );
    }

    setLastResult({
      redCorrect,
      blueCorrect,
      correctAnswer: question?.options?.[question.answer],
      wasCorrect: correct,
      team
    });

    setMessage('Time is up! Here are the results.');
    playGameSound('timeout');
    setPhase('reveal');
  }, [timeLeft, phase, finished, selected, question, round]);

  useEffect(() => {
    if (phase !== 'reveal' || finished) return;

    const timer = window.setTimeout(() => {
      const nextScores = {
        red: scores.red + (lastResult?.redCorrect || 0),
        blue: scores.blue + (lastResult?.blueCorrect || 0)
      };

      const roundWinner =
        nextScores.red >= WINNING_SCORE || rope <= 0
          ? 'red'
          : nextScores.blue >= WINNING_SCORE || rope >= 100
            ? 'blue'
            : null;

      if (roundWinner) {
        setScores(nextScores);
        setWinner(roundWinner);
        setFinished(true);
        playGameSound('win');
        return;
      }

      if (round >= previewQuestions.length) {
        setScores(nextScores);
        setWinner(
          nextScores.red > nextScores.blue
            ? 'red'
            : nextScores.blue > nextScores.red
              ? 'blue'
              : 'draw'
        );
        setFinished(true);
        playGameSound('win');
        return;
      }

      setScores(nextScores);
      setRound(value => value + 1);
      setSelected(null);
      setLastResult(null);
      setPhase('question');
      setTimeLeft(ROUND_TIME);
      setDeadline(Date.now() + ROUND_TIME * 1000);
      setMessage('New question! Everyone has 10 seconds.');
    }, REVEAL_TIME);

    return () => window.clearTimeout(timer);
  }, [phase, finished, scores, rope, lastResult, round, previewQuestions.length]);

  function answerQuestion(index) {
    if (selected !== null || finished || phase !== 'question' || !question || timeLeft <= 0) return;

    setSelected(index);
    setMessage('Answer submitted! The timer continues.');
  }

  function resetPreview() {
    setRound(1);
    setRope(50);
    setScores({ red: 0, blue: 0 });
    setSelected(null);
    setMessage('Choose an answer before time runs out!');
    setFinished(false);
    setWinner(null);
    setTimeLeft(ROUND_TIME);
    setDeadline(Date.now() + ROUND_TIME * 1000);
    setPhase('question');
    setLastResult(null);
  }

  return (
    <main className="wrap" style={{ paddingTop: 25, paddingBottom: 60 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <button className="back" onClick={onExit}><ArrowLeft size={16} /> Back</button>
        <span className="room-pill">GAME PREVIEW · NOT MULTIPLAYER</span>
      </div>

      <div style={{ textAlign: 'center', margin: '30px 0' }}>
        <div className="eyebrow">PREVIEW MODE</div>
        <h1 style={{ fontSize: 'clamp(30px, 5vw, 48px)' }}>🪢 TUG OF WAR</h1>
        <p>Try out the game before starting a real multiplayer session.</p>
      </div>

      <section className="panel" style={{ padding: 22, marginBottom: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ color: '#d83b43', textAlign: 'center' }}>
            <b>TEAM RED</b>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{scores.red}</div>
            <small>AMINA · DAVID</small>
          </div>

          <div style={{ textAlign: 'center' }}>
            <Clock size={22} />
            <div className={timeLeft <= 3 && phase === 'question' ? 'countdown-urgent' : ''} style={{ fontSize: 25, fontWeight: 900 }}>
              {round}/{previewQuestions.length}
            </div>
            <small>ROUND</small>
          </div>

          <div style={{ color: '#2764ce', textAlign: 'center' }}>
            <b>TEAM BLUE</b>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{scores.blue}</div>
            <small>JAMES · GRACE</small>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 900 }}>TIME REMAINING</div>
          <div className={timeLeft <= 3 && phase === 'question' ? 'countdown-urgent' : ''} style={{ fontSize: 38, fontWeight: 900, color: timeLeft <= 3 ? '#d83b43' : 'inherit' }}>
            {phase === 'reveal' ? 'RESULTS' : `${timeLeft}s`}
          </div>
        </div>

        <TugArena
          rope={rope}
          redScore={scores.red}
          blueScore={scores.blue}
          timeLeft={timeLeft}
          phase={phase}
          winner={winner === 'draw' ? null : winner}
          redPlayers={[
            { id: 'preview-red-1', name: 'AMINA' },
            { id: 'preview-red-2', name: 'DAVID' }
          ]}
          bluePlayers={[
            { id: 'preview-blue-1', name: 'JAMES' },
            { id: 'preview-blue-2', name: 'GRACE' }
          ]}
        />

        <p style={{ textAlign: 'center', fontWeight: 900, marginTop: 12 }}>
          {rope < 50 ? '🔴 RED IS PULLING AHEAD!' : rope > 50 ? '🔵 BLUE IS PULLING AHEAD!' : '⚡ THE ROPE IS BALANCED!'}
        </p>
      </section>

      {finished ? (
        <section className="panel" style={{ padding: 30, textAlign: 'center' }}>
          <div style={{ fontSize: 65 }}>🏆</div>
          <div className="eyebrow">PREVIEW COMPLETE</div>
          <h2 style={{ fontSize: 32 }}>
            {winner === 'red' ? 'TEAM RED WINS!' : winner === 'blue' ? 'TEAM BLUE WINS!' : "IT'S A DRAW!"}
          </h2>
          <p>Final score: Team Red {scores.red} – {scores.blue} Team Blue</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginTop: 20 }}>
            <button className="primary" onClick={resetPreview}><Play size={16} /> Play preview again</button>
            <button className="secondary" onClick={onExit}><ArrowLeft size={16} /> Back</button>
          </div>
        </section>
      ) : phase === 'reveal' ? (
        <section className="panel result-reveal" style={{ padding: 25, textAlign: 'center' }}>
          <div className="eyebrow">TIME'S UP · ROUND RESULTS</div>
          <h2 style={{ fontSize: 27 }}>HERE'S HOW THE TEAMS DID!</h2>

          <div style={{ display: 'flex', gap: 12, margin: '20px 0', flexWrap: 'wrap' }}>
            <div className="result-team-card red">
              TEAM RED
              <strong>+{lastResult?.redCorrect || 0}</strong>
              <small>Correct answers</small>
            </div>
            <div className="result-team-card blue">
              TEAM BLUE
              <strong>+{lastResult?.blueCorrect || 0}</strong>
              <small>Correct answers</small>
            </div>
          </div>

          <p><b>Correct answer:</b> {lastResult?.correctAnswer}</p>
          <p>Next question starting automatically...</p>
        </section>
      ) : (
        <section className="panel" style={{ padding: 25 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12, fontWeight: 900 }}>
            <span>QUESTION {round}</span>
            <span>{question?.category?.toUpperCase()}</span>
          </div>

          <h2 style={{ fontSize: 'clamp(22px, 4vw, 32px)', margin: '24px 0' }}>{question?.q}</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {question?.options.map((option, index) => {
              const isSelected = selected === index;

              return (
                <button
                  key={index}
                  disabled={selected !== null || timeLeft <= 0}
                  onClick={() => answerQuestion(index)}
                  style={{
                    minHeight: 65,
                    padding: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    border: '2px solid #171717',
                    borderRadius: 12,
                    background: isSelected ? '#d8f5df' : '#f8f7f2',
                    color: '#171717',
                    fontWeight: 800,
                    textAlign: 'left',
                    cursor: selected !== null || timeLeft <= 0 ? 'default' : 'pointer'
                  }}
                >
                  <span style={{ display: 'grid', placeItems: 'center', width: 30, height: 30, flexShrink: 0, border: '2px solid #171717', borderRadius: 8 }}>
                    {String.fromCharCode(65 + index)}
                  </span>
                  {option}
                  {isSelected && <Check size={18} />}
                </button>
              );
            })}
          </div>

          <p style={{ textAlign: 'center', marginTop: 20, fontWeight: 800 }}>{message}</p>
        </section>
      )}

      <p style={{ textAlign: 'center', fontSize: 12, opacity: 0.7, marginTop: 20 }}>
        This is a local preview. No players or room data will be changed.
      </p>
    </main>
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

      if (nextScores.blue >= WINNING_SCORE || nextRope >= 100) {
        winner = winner === 'red'
          ? (nextScores.red > nextScores.blue ? 'red' : nextScores.blue > nextScores.red ? 'blue' : 'draw')
          : 'blue';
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
          winner={gameState.pendingWinner === 'draw' ? null : gameState.pendingWinner}
          onHeave={() => playGameSound('reveal')}
          redPlayers={players.filter(player => player.team === 'red')}
          bluePlayers={players.filter(player => player.team === 'blue')}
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
  const [questions, setQuestions] = useState(initialQuestions);
  const [selectedGame, setSelectedGame] = useState('tug');
  const [activeGame, setActiveGame] = useState(null);
  const [notice, setNotice] = useState('Your game room is ready to customise.');
  const [newQuestion, setNewQuestion] = useState({
    q: '',
    category: 'General Knowledge',
    options: ['', '', '', ''],
    answer: 0
  });
  const [showAdd, setShowAdd] = useState(false);
  const [rounds, setRounds] = useState(5);
  const [joinPin, setJoinPin] = useState(() =>
    new URLSearchParams(window.location.search).get('room') || ''
  );
  const [joinName, setJoinName] = useState('');
  const [musicOn, setMusicOn] = useState(true);
  const [effectsOn, setEffectsOn] = useState(true);
  const [audioReady, setAudioReady] = useState(false);
  const announcedPlayersRef = useRef(new Set());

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

  useEffect(() => {
    sounds.setMusicEnabled(musicOn);
    sounds.setEffectsEnabled(effectsOn);
  }, [musicOn, effectsOn]);

  useEffect(() => {
    if (view === 'lobby') sounds.startMusic('lobby');
    else if (view === 'game') sounds.startMusic('game');
    else sounds.stopMusic();
  }, [view, musicOn]);

  async function enableAudio() {
    await sounds.unlockAudio();
    setAudioReady(true);
    if (view === 'lobby') sounds.startMusic('lobby');
    else if (view === 'game') sounds.startMusic('game');
  }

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

  async function createRoom() {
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

  async function distributeTeams(shuffle = false) {
    if (!room?.id || !isHost || isAssigning) return;

    const participants = players.filter(player => !hostPlayer(player));
    if (!participants.length) {
      setNotice('Waiting for at least one player before assigning teams.');
      return;
    }
    if (shuffle && participants.length < 2) {
      setNotice('At least two players are needed to shuffle teams.');
      return;
    }
    if (!shuffle && participants.every(player => player.team)) {
      setNotice('Everyone already has a team. Use Shuffle Teams to rearrange them.');
      return;
    }

    setIsAssigning(true);
    setNotice(shuffle ? 'Shuffling the teams...' : 'The team draw is starting...');
    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    let remaining = [...shuffled];
    setOrbitPlayers(remaining);

    try {
      let redCount = 0;
      let blueCount = 0;
      for (let index = 0; index < shuffled.length; index++) {
        await new Promise(resolve => window.setTimeout(resolve, 650));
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

        setPlayers(previous => previous.map(player =>
          player.id === selected.id ? { ...player, team } : player
        ));
        remaining = remaining.filter(player => player.id !== selected.id);
        setOrbitPlayers(remaining);
        setNotice(`${selected.name} has joined Team ${team === 'red' ? 'Red' : 'Blue'}!`);
      }

      await loadRoomPlayers(room.id);
      setNotice(shuffle ? 'Teams have been shuffled!' : 'Everyone has been assigned. Teams are ready!');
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
          if (
            payload.eventType === 'INSERT' &&
            payload.new?.id &&
            payload.new.user_id !== currentUserId &&
            !announcedPlayersRef.current.has(payload.new.id)
          ) {
            announcedPlayersRef.current.add(payload.new.id);
            sounds.announceJoin(payload.new.display_name || 'A player');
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
            payload.new.active_game === 'tug' &&
            ['playing', 'finished'].includes(payload.new.status)
          ) {
            setActiveGame('tug');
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

    const participants = players.filter(player => !hostPlayer(player));
    const everyoneAssigned =
      participants.length >= 2 && participants.every(player => player.team);

    if (!everyoneAssigned) {
      setNotice('Assign everyone to a team before starting the game.');
      return;
    }

    if (id !== 'tug') {
      setNotice('Tug of War is being built first. The other games are coming next.');
      return;
    }

    if (!questions.length) {
      setNotice('Add at least one question before starting.');
      setView('question-bank');
      return;
    }

    const selectedQuestions = questions.slice(0, rounds);

    const initialState = {
      status: 'playing',
      phase: 'question',
      round: 1,
      rope: 50,
      scores: { red: 0, blue: 0 },
      questions: selectedQuestions,
      deadline: Date.now() + ROUND_TIME * 1000,
      revealUntil: null,
      pendingWinner: null,
      winner: null,
      lastResult: null
    };

    setBusy(true);

    try {
      const { error } = await supabase
        .from('game_rooms')
        .update({
          active_game: 'tug',
          game_state: initialState,
          current_round: 1,
          status: 'playing'
        })
        .eq('id', room.id);

      if (error) throw error;

      setActiveGame('tug');
      setView('game');
    } catch (error) {
      console.error('Could not start game:', error);
      setNotice(error.message || 'Could not start Tug of War.');
    } finally {
      setBusy(false);
    }
  }

  function addQuestion() {
    const questionText = newQuestion.q.trim();

    if (!questionText || newQuestion.options.some(option => !option.trim())) {
      setNotice('Enter a question and all four answer options before saving.');
      return;
    }

    setQuestions(previous => [
      ...previous,
      {
        ...newQuestion,
        q: questionText,
        options: newQuestion.options.map(option => option.trim()),
        id: Date.now(),
        difficulty: 'Medium'
      }
    ]);

    setNewQuestion({
      q: '',
      category: 'General Knowledge',
      options: ['', '', '', ''],
      answer: 0
    });

    setShowAdd(false);
    setNotice('Question saved to this browser session.');
  }

  const assignedPlayers = players.filter(player => !hostPlayer(player) && player.team);

  const allParticipantsAssigned =
    players.filter(player => !hostPlayer(player)).length >= 2 &&
    players.filter(player => !hostPlayer(player)).every(player => player.team);

  const selectedGameInfo = games.find(game => game.id === selectedGame);

  function openGameCard(game) {
    if (game.id === 'tug') {
      setView('preview');
      return;
    }

    setNotice(`${game.name} is coming soon. Tug of War is ready to preview.`);
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => setView(room ? 'lobby' : 'home')}>
          <span className="brand-mark">D!</span>
          <span>DEG <b>REMOTE GAMES</b></span>
        </button>

        <div className="top-right">
          <span className="live-dot" />
          <span>GAME NIGHT MODE</span>
          <button className="icon-btn sound-control" onClick={enableAudio} title="Enable browser audio" aria-label="Enable sound">
            {audioReady ? 'SOUND ON' : 'ENABLE SOUND'}
          </button>
          <button className="icon-btn sound-control" onClick={() => setMusicOn(value => !value)} title="Toggle background music">
            {musicOn ? 'MUSIC ON' : 'MUSIC OFF'}
          </button>
          <button className="icon-btn sound-control" onClick={() => setEffectsOn(value => !value)} title="Toggle sound effects">
            {effectsOn ? 'SFX ON' : 'SFX OFF'}
          </button>
          <button className="icon-btn" title="Settings"><Settings size={18} /></button>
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
                  onClick={() => openGameCard(game)}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      openGameCard(game);
                    }
                  }}
                  title={game.id === 'tug' ? 'Open Tug of War preview' : 'Coming soon'}
                >
                  <div className="game-emoji">{game.emoji}</div>
                  <span className="game-tag">{game.tag}</span>
                  <h3>{game.name}</h3>
                  <p>{game.desc}</p>
                  <span className="card-arrow">↗</span>
                  {game.id === 'tug' && (
                    <small style={{ display: 'inline-block', marginTop: 12, fontWeight: 900 }}>
                      CLICK TO PREVIEW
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
                    onClick={() => distributeTeams(false)}
                    disabled={busy || isAssigning || players.filter(p => !hostPlayer(p)).length < 1}
                  >
                    <Users size={16} /> {isAssigning ? 'Assigning players...' : 'Assign to Team'}
                  </button>

                  <button
                    className="secondary"
                    onClick={() => distributeTeams(true)}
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
                    <input type="range" min="3" max="10" value={rounds} onChange={event => setRounds(Number(event.target.value))} />
                  </div>

                  <div className="game-control-actions">
                    <button className="primary full" onClick={() => startGame(selectedGame)} disabled={busy || isAssigning || !allParticipantsAssigned}>
                      <Play size={17} fill="currentColor" /> Start game
                    </button>
                    <button className="secondary full" onClick={() => setView('preview')}>
                      <Play size={16} /> Preview Tug of War
                    </button>
                    <button className="secondary full question-bank-link" onClick={() => setView('question-bank')}>
                      <BookOpen size={16} /> Question Bank ({questions.length})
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
            <p>Manage the questions and correct answers used during your games.</p>
          </div>

          <section className="panel question-panel standalone-question-panel">
            <div className="panel-head">
              <h2>Saved questions <em>{questions.length}</em></h2>
              <button className="primary" onClick={() => setShowAdd(value => !value)}><Plus size={16} /> Add question</button>
            </div>

            {showAdd && (
              <div className="question-form">
                <input className="text-input" value={newQuestion.q} onChange={event => setNewQuestion(q => ({ ...q, q: event.target.value }))} placeholder="Type your question" />
                <input className="text-input" value={newQuestion.category} onChange={event => setNewQuestion(q => ({ ...q, category: event.target.value }))} placeholder="Category" />

                {newQuestion.options.map((option, index) => (
                  <input
                    className="text-input"
                    key={index}
                    value={option}
                    onChange={event => setNewQuestion(q => ({
                      ...q,
                      options: q.options.map((value, i) => i === index ? event.target.value : value)
                    }))}
                    placeholder={`Option ${String.fromCharCode(65 + index)}`}
                  />
                ))}

                <label>
                  Correct answer
                  <select value={newQuestion.answer} onChange={event => setNewQuestion(q => ({ ...q, answer: Number(event.target.value) }))}>
                    {newQuestion.options.map((_, index) => (
                      <option key={index} value={index}>Option {String.fromCharCode(65 + index)}</option>
                    ))}
                  </select>
                </label>

                <div className="form-actions">
                  <button className="primary" onClick={addQuestion}>Save question</button>
                  <button className="secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                </div>
              </div>
            )}

            <div className="question-list">
              {questions.map((question, index) => (
                <article className="bank-question" key={question.id}>
                  <div className="bank-question-title">
                    <span className="q-number">{String(index + 1).padStart(2, '0')}</span>
                    <div>
                      <b>{question.q}</b>
                      <small>{question.category} · {question.difficulty}</small>
                    </div>
                  </div>

                  <div className="bank-options">
                    {question.options.map((option, optionIndex) => (
                      <div className={optionIndex === question.answer ? 'bank-option correct-answer' : 'bank-option'} key={optionIndex}>
                        <b>{String.fromCharCode(65 + optionIndex)}.</b> {option}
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

      {view === 'preview' && (
        <TugOfWarPreview
          questions={questions}
          onExit={() => setView(room ? 'lobby' : 'home')}
        />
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

      {view === 'game' && activeGame !== 'tug' && (
        <main className="wrap">
          <section className="panel" style={{ marginTop: 40, padding: 30, textAlign: 'center' }}>
            <h1>Game coming next!</h1>
            <p>We're building Tug of War first. Mine Detection and Head Tilt Quiz will follow.</p>
            <button className="primary" onClick={() => setView('lobby')}><ArrowLeft size={16} /> Return to lobby</button>
          </section>
        </main>
      )}

      <footer>
        <span>DEG REMOTE GAMES © 2026</span>
        <span>THREE GAMES. TWO TEAMS. ONE EPIC EXPERIENCE.</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
