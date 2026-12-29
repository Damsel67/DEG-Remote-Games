import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../supabase.js';
import HeadTiltCamera from './HeadTiltCamera.jsx';

const TEAM_KEYS = ['red', 'blue'];
const TEAM_LABEL = { red: 'RED', blue: 'BLUE' };
const shuffle = items => [...items].sort(() => Math.random() - 0.5);
const formatAnswer = value => {
  const answer = String(value ?? '');
  return answer ? answer.charAt(0).toUpperCase() + answer.slice(1) : '';
};

function answerCardStyle(direction, detectedDirection, submitted) {
  const active = detectedDirection === direction;
  return {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 18,
    padding: '20px 16px',
    color: '#fff8df',
    background: active
      ? 'linear-gradient(145deg, #5c3b08 0%, #bd861d 48%, #f4ce69 100%)'
      : 'linear-gradient(145deg, #29251d 0%, #51401f 55%, #75551b 100%)',
    border: active ? '2px solid #ffe59a' : '1px solid rgba(231,183,75,.48)',
    transform: active ? 'translateY(-6px) scale(1.045)' : 'translateY(0) scale(.975)',
    opacity: detectedDirection && !active ? .62 : 1,
    boxShadow: active
      ? '0 0 0 2px rgba(255,218,115,.32), 0 0 22px 8px rgba(255,190,48,.78), 0 0 48px 14px rgba(255,174,24,.42), inset 0 0 22px rgba(255,238,177,.25)'
      : '0 8px 22px rgba(0,0,0,.24), inset 0 1px 0 rgba(255,230,160,.12)',
    transition: 'transform 460ms cubic-bezier(.2,.85,.25,1), box-shadow 460ms ease, opacity 380ms ease, background 380ms ease, border-color 380ms ease',
    animation: active && submitted ? 'tiltGoldLock 720ms cubic-bezier(.2,.85,.25,1)' : 'none',
    willChange: 'transform, box-shadow, opacity'
  };
}

function speak(text) {
  return new Promise(resolve => {
    if (!('speechSynthesis' in window)) return resolve();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    // Browser speech volume is capped at 1.0; use a slightly slower,
    // steadier delivery so the player name is easier to hear.
    utterance.rate = 0.88;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    utterance.onend = resolve;
    utterance.onerror = resolve;
    window.speechSynthesis.speak(utterance);
    // Do not leave the game waiting indefinitely if speech is unavailable.
    window.setTimeout(resolve, 5000);
  });
}

export default function HeadTiltGame({ room, players = [], currentUserId, isHost, questions = [], rounds, onExit }) {
  const [gameState, setGameState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('menu'); // menu | multiplayer | practice | solo
  const [soloIndex, setSoloIndex] = useState(0);
  const [soloScore, setSoloScore] = useState(0);
  const [soloDone, setSoloDone] = useState(false);
  const [cameraStatus, setCameraStatus] = useState('Camera is not on yet.');
  const [cameraError, setCameraError] = useState('');
  const [detectedDirection, setDetectedDirection] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const busyRef = useRef(false);
  const announcedRef = useRef('');
  const roomId = room?.id;
  const participantPlayers = useMemo(() => players.filter(player => player.userId !== room?.hostId), [players, room?.hostId]);
  const myPlayer = participantPlayers.find(player => player.userId === currentUserId);
  const myTeam = myPlayer?.team;
  const phase = gameState?.phase || 'menu';
  const round = gameState?.round || 1;
  const question = gameState?.questions?.[round - 1];
  const scores = gameState?.scores || { red: 0, blue: 0 };
  const finished = gameState?.status === 'finished';
  const selectedPlayer = participantPlayers.find(player => player.id === gameState?.selectedPlayerId);
  const isSelectedPlayer = Boolean(myPlayer && gameState?.selectedPlayerId === myPlayer.id);
  const soloQuestions = questions.filter(item => item && item.q && Array.isArray(item.options) && item.options.length >= 2);
  const soloQuestion = soloQuestions[soloIndex];

  async function writeState(next) {
    const { error } = await supabase.from('game_rooms').update({
      game_state: next,
      current_round: next.round || 1,
      active_game: 'tilt',
      status: next.status === 'finished' ? 'finished' : 'playing'
    }).eq('id', roomId);
    if (error) throw error;
    setGameState(next);
  }

  useEffect(() => {
    if (!roomId) { setLoading(false); return; }
    let mounted = true;
    async function load() {
      try {
        const { data, error } = await supabase.from('game_rooms').select('game_state').eq('id', roomId).single();
        if (error) throw error;
        if (mounted && data?.game_state?.status) {
          setGameState(data.game_state);
          setMode('multiplayer');
        }
      } catch (error) { console.error('Could not load Head Tilt:', error); }
      finally { if (mounted) setLoading(false); }
    }
    load();
    const channel = supabase.channel(`tilt-state-${roomId}`).on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'game_rooms', filter: `id=eq.${roomId}`
    }, payload => {
      if (mounted && payload.new?.game_state?.status) {
        setGameState(payload.new.game_state);
        setMode('multiplayer');
      }
    }).subscribe();
    return () => { mounted = false; supabase.removeChannel(channel); };
  }, [roomId]);

  useEffect(() => {
    setSubmitted(false);
    setDetectedDirection(null);
    setCameraError('');
  }, [round, phase, soloIndex]);

  useEffect(() => {
    if (!gameState?.deadline || phase !== 'question') { setTimeLeft(0); return; }
    const tick = () => setTimeLeft(Math.max(0, Math.ceil((gameState.deadline - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [gameState?.deadline, phase]);

  // The host speaks the chosen player's name first. The 10-second answer clock
  // is created only after the announcement has finished.
  useEffect(() => {
    if (!isHost || phase !== 'announce' || !gameState?.selectedPlayerId) return;
    const announcementKey = `${gameState.round}:${gameState.selectedPlayerId}`;
    if (announcedRef.current === announcementKey) return;
    announcedRef.current = announcementKey;
    let cancelled = false;
    (async () => {
      const name = selectedPlayer?.name || 'Selected player';
      await speak(`${name} from team ${TEAM_LABEL[gameState.selectedTeam]}.`);
      if (cancelled) return;
      const { data, error } = await supabase.from('game_rooms').select('game_state').eq('id', roomId).single();
      if (error) { console.error(error); return; }
      const latest = data?.game_state;
      if (latest?.phase !== 'announce' || latest?.selectedPlayerId !== gameState.selectedPlayerId) return;
      await writeState({ ...latest, phase: 'question', deadline: Date.now() + 10000 });
    })();
    return () => { cancelled = true; };
  }, [isHost, phase, gameState?.round, gameState?.selectedPlayerId]);

  async function chooseNextPlayer(latest) {
    const membersByTeam = Object.fromEntries(TEAM_KEYS.map(team => [team, participantPlayers.filter(player => player.team === team)]));
    const availableTeams = TEAM_KEYS.filter(team => membersByTeam[team].length > 0);
    if (!availableTeams.length) throw new Error('Assign players to both teams before starting.');
    const team = availableTeams[Math.floor(Math.random() * availableTeams.length)];
    const used = { ...(latest.usedPlayers || { red: [], blue: [] }) };
    let available = membersByTeam[team].filter(player => !used[team]?.includes(player.id));
    if (!available.length) {
      used[team] = [];
      available = membersByTeam[team];
    }
    const player = available[Math.floor(Math.random() * available.length)];
    used[team] = [...(used[team] || []), player.id];
    const nextRound = (latest.round || 0) + 1;
    const questionCount = latest.questions?.length || 0;
    if (questionCount && nextRound > questionCount) {
      const winner = latest.scores.red > latest.scores.blue ? 'red' : latest.scores.blue > latest.scores.red ? 'blue' : 'draw';
      await writeState({ ...latest, usedPlayers: used, phase: 'finished', status: 'finished', winner });
      return;
    }
    await writeState({ ...latest, round: nextRound, phase: 'announce', selectedTeam: team, selectedPlayerId: player.id, usedPlayers: used, deadline: null, lastResult: null });
  }

  async function startMultiplayer() {
    if (!isHost || !participantPlayers.length) return;
    const gameQuestions = (questions || []).filter(item => item && item.q && Array.isArray(item.options) && item.options.length >= 2);
    if (!gameQuestions.length) { setCameraError('Add Head Tilt questions in the central Question Bank first.'); return; }
    const count = Math.min(Number(rounds) || gameQuestions.length, gameQuestions.length);
    const selectedQuestions = shuffle(gameQuestions).slice(0, count).map(item => ({ ...item, options: item.options.slice(0, 2), answer: Number(item.answer) === 1 ? 1 : 0 }));
    const initial = { status: 'playing', phase: 'announce', round: 1, scores: { red: 0, blue: 0 }, questions: selectedQuestions, selectedTeam: null, selectedPlayerId: null, usedPlayers: { red: [], blue: [] }, deadline: null, winner: null, lastResult: null };
    try {
      const members = Object.fromEntries(TEAM_KEYS.map(team => [team, participantPlayers.filter(player => player.team === team)]));
      if (!members.red.length || !members.blue.length) { setCameraError('Both Red and Blue teams need at least one player.'); return; }
      const firstTeam = TEAM_KEYS[Math.floor(Math.random() * 2)];
      const firstPlayer = members[firstTeam][Math.floor(Math.random() * members[firstTeam].length)];
      initial.selectedTeam = firstTeam;
      initial.selectedPlayerId = firstPlayer.id;
      initial.usedPlayers[firstTeam] = [firstPlayer.id];
      await writeState(initial);
      announcedRef.current = '';
    } catch (error) { console.error(error); setCameraError(error.message || 'Could not start Head Tilt.'); }
  }

  async function submitDirection(direction) {
    if (busyRef.current || submitted) return;
    if (mode === 'solo') {
      if (soloDone || !soloQuestion) return;
      const selected = direction === 'left' ? 0 : 1;
      const correct = selected === Number(soloQuestion.answer);
      setSubmitted(true);
      setDetectedDirection(direction);
      if (correct) setSoloScore(score => score + 1);
      window.setTimeout(() => {
        if (soloIndex + 1 >= soloQuestions.length) setSoloDone(true);
        else setSoloIndex(index => index + 1);
      }, 900);
      return;
    }
    if (!isSelectedPlayer || phase !== 'question' || timeLeft <= 0) return;
    busyRef.current = true;
    setSubmitted(true);
    setDetectedDirection(direction);
    const option = direction === 'left' ? 0 : 1;
    const correct = option === Number(question?.answer);
    try {
      const { data, error } = await supabase.from('game_rooms').select('game_state').eq('id', roomId).single();
      if (error) throw error;
      const latest = data.game_state;
      if (latest?.phase !== 'question' || latest.selectedPlayerId !== myPlayer.id || Date.now() > latest.deadline) return;
      const nextScores = { ...latest.scores, [latest.selectedTeam]: Number(latest.scores?.[latest.selectedTeam] || 0) + (correct ? 1 : 0) };
      await writeState({ ...latest, scores: nextScores, phase: 'reveal', deadline: Date.now() + 2500, lastResult: { playerId: myPlayer.id, team: latest.selectedTeam, direction, correct } });
      setCameraStatus(correct ? 'Correct answer! +1 point.' : 'Not quite.');
    } catch (error) { console.error('Head Tilt answer failed:', error); setSubmitted(false); setCameraStatus('Could not submit. Try again.'); }
    finally { busyRef.current = false; }
  }

  async function advanceAfterTurn() {
    if (!isHost || phase !== 'reveal') return;
    try {
      const { data, error } = await supabase.from('game_rooms').select('game_state').eq('id', roomId).single();
      if (error) throw error;
      const latest = data.game_state;
      if (latest.phase !== 'reveal') return;
      const scoreReached = latest.scores.red >= 5 || latest.scores.blue >= 5;
      if (scoreReached) {
        const winner = latest.scores.red > latest.scores.blue ? 'red' : latest.scores.blue > latest.scores.red ? 'blue' : 'draw';
        await writeState({ ...latest, phase: 'finished', status: 'finished', winner });
      } else await chooseNextPlayer(latest);
    } catch (error) { console.error('Could not advance Head Tilt:', error); }
  }

  useEffect(() => {
    if (!isHost || phase !== 'question' || timeLeft !== 0 || !gameState?.deadline) return;
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase.from('game_rooms').select('game_state').eq('id', roomId).single();
        if (error || cancelled) return;
        const latest = data.game_state;
        if (latest?.phase !== 'question' || Date.now() < latest.deadline) return;
        await writeState({ ...latest, phase: 'reveal', deadline: Date.now() + 2500, lastResult: { playerId: latest.selectedPlayerId, team: latest.selectedTeam, correct: false, timeout: true } });
      } catch (error) { console.error('Head Tilt timeout handling failed:', error); }
    })();
    return () => { cancelled = true; };
  }, [isHost, phase, timeLeft, gameState?.round]);

  useEffect(() => {
    if (!isHost || phase !== 'reveal' || !gameState?.deadline) return;
    const timer = window.setTimeout(advanceAfterTurn, Math.max(0, gameState.deadline - Date.now()));
    return () => window.clearTimeout(timer);
  }, [isHost, phase, gameState?.deadline]);

  async function returnToLobby() {
    if (isHost && roomId) {
      const { error } = await supabase.from('game_rooms').update({ status: 'waiting', active_game: null, game_state: {}, current_round: 0 }).eq('id', roomId);
      if (error) console.error('Could not return to lobby:', error);
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    onExit?.();
  }

  if (loading) return <main className="wrap"><section className="panel" style={{ marginTop: 40, padding: 35, textAlign: 'center' }}><h1>🤪 Preparing Head Tilt...</h1></section></main>;

  if (mode === 'menu') return <main className="wrap" style={{ paddingTop: 30 }}><section className="panel" style={{ maxWidth: 760, margin: 'auto', padding: 28, textAlign: 'center' }}><button className="back" onClick={returnToLobby}>← Lobby</button><div style={{ fontSize: 56 }}>🤪</div><h1>HEAD TILT QUIZ</h1><p>Choose how you want to play.</p><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 14, marginTop: 24 }}><button className="primary" onClick={() => setMode('practice')}>📷 Camera Practice</button><button className="primary" onClick={() => { setMode('solo'); setSoloIndex(0); setSoloScore(0); setSoloDone(false); }}>🎯 Solo Quiz</button><button className="primary" onClick={() => { setMode('multiplayer'); if (isHost) startMultiplayer(); }}>👥 Multiplayer</button></div><p style={{ marginTop: 18, opacity: .7 }}>Solo modes use the existing Head Tilt question bank.</p></section></main>;

  if (mode === 'practice') return <main className="wrap" style={{ paddingTop: 25 }}><section className="panel" style={{ maxWidth: 700, margin: 'auto', padding: 25, textAlign: 'center' }}><button className="back" onClick={() => { setMode('menu'); setCameraError(''); }}>← Back</button><h1>📷 CAMERA PRACTICE</h1><p>Tilt your head left and right. No questions, scores or other players.</p><HeadTiltCamera active submitted={false} onDirection={setDetectedDirection} onStatusChange={setCameraStatus} onError={setCameraError} onDetectedDirection={setDetectedDirection} /><h2 style={{ fontSize: 30 }}>{detectedDirection ? detectedDirection.toUpperCase() : 'READY'}</h2><p>{cameraStatus}</p>{cameraError && <p style={{ color: '#b33' }}>{cameraError}</p>}</section></main>;

  if (mode === 'solo') return <main className="wrap" style={{ paddingTop: 25 }}><section className="panel" style={{ maxWidth: 760, margin: 'auto', padding: 25, textAlign: 'center' }}><button className="back" onClick={() => setMode('menu')}>← Back</button><h1>🎯 SOLO QUIZ</h1>{soloDone || !soloQuestions.length ? <><h2>{soloQuestions.length ? 'QUIZ COMPLETE!' : 'NO QUESTIONS YET'}</h2><p>Your score: {soloScore} / {soloQuestions.length}</p><button className="primary" onClick={() => { setSoloIndex(0); setSoloScore(0); setSoloDone(false); }}>Play again</button></> : <><p>QUESTION {soloIndex + 1} / {soloQuestions.length} · SCORE {soloScore}</p><h2>{soloQuestion?.q}</h2><style>{`@keyframes tiltGoldLock { 0% { filter: brightness(1); } 35% { filter: brightness(1.65); } 100% { filter: brightness(1); } }`}</style><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, margin: '18px 0 22px', perspective: 900 }}><div style={answerCardStyle('left', detectedDirection, submitted)}><div style={{ fontSize: 25, marginBottom: 8 }}>‹</div><b style={{ letterSpacing: 2, fontSize: 12, color: '#ffe4a0' }}>TILT LEFT</b><p style={{ fontSize: 19, fontWeight: 1000, lineHeight: 1.35, marginBottom: 0, color: '#FFFFFF', textShadow: '0 1px 2px rgba(0,0,0,.85), 0 0 10px rgba(255,220,130,.35)' }}>{formatAnswer(soloQuestion?.options?.[0])}</p></div><div style={answerCardStyle('right', detectedDirection, submitted)}><div style={{ fontSize: 25, marginBottom: 8 }}>›</div><b style={{ letterSpacing: 2, fontSize: 12, color: '#ffe4a0' }}>TILT RIGHT</b><p style={{ fontSize: 19, fontWeight: 1000, lineHeight: 1.35, marginBottom: 0, color: '#FFFFFF', textShadow: '0 1px 2px rgba(0,0,0,.85), 0 0 10px rgba(255,220,130,.35)' }}>{formatAnswer(soloQuestion?.options?.[1])}</p></div></div><HeadTiltCamera active={!submitted} submitted={submitted} onDirection={submitDirection} onStatusChange={setCameraStatus} onError={setCameraError} onDetectedDirection={setDetectedDirection} /><p>{cameraStatus}</p>{cameraError && <p style={{ color: '#b33' }}>{cameraError}</p>}</>}</section></main>;

  if (!gameState || gameState.status !== 'playing') return <main className="wrap"><section className="panel" style={{ marginTop: 40, padding: 30, textAlign: 'center' }}><h1>HEAD TILT QUIZ</h1><p>{cameraError || 'Waiting for the host to start multiplayer.'}</p>{isHost && <button className="primary" onClick={startMultiplayer}>Start Multiplayer</button>}<button className="secondary" onClick={returnToLobby}>Lobby</button></section></main>;

  if (finished || phase === 'finished') return <main className="wrap"><section className="panel" style={{ marginTop: 40, padding: 35, textAlign: 'center' }}><div style={{ fontSize: 64 }}>🏆</div><h1>{gameState.winner === 'draw' ? "IT'S A DRAW!" : `TEAM ${TEAM_LABEL[gameState.winner] || '—'} WINS!`}</h1><p>Red: {scores.red} points · Blue: {scores.blue} points</p>{isHost ? <button className="primary" onClick={returnToLobby}>Return to lobby</button> : <p>Waiting for the host to return to the lobby.</p>}</section></main>;

  return <main className="wrap" style={{ paddingTop: 25, paddingBottom: 50 }}><section className="panel" style={{ padding: 22, marginTop: 18 }}><div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}><button className="back" onClick={returnToLobby}>← Lobby</button><b>TURN {round} / {gameState.questions?.length || 0}</b></div><div style={{ textAlign: 'center', margin: '20px 0' }}><div className="eyebrow">RANDOM PLAYER · TWO CHOICES</div><h1 style={{ fontSize: 'clamp(30px,5vw,48px)' }}>🤪 HEAD TILT QUIZ</h1><p>Team Red: {scores.red} points · Team Blue: {scores.blue} points</p></div>
    {phase === 'vote' && <div style={{ textAlign: 'center', padding: 24 }}><h2>Ready for random player selection?</h2><p>The old representative-voting round is replaced by random team and player selection.</p>{isHost && <button className="primary" onClick={startMultiplayer}>Start random selection</button>}</div>}
    {phase === 'announce' && <div style={{ textAlign: 'center', padding: 24 }}><div style={{ fontSize: 56 }}>🎤</div><p style={{ fontWeight: 900, letterSpacing: 2 }}>UP NEXT</p><h2 style={{ fontSize: 'clamp(30px,6vw,52px)' }}>{selectedPlayer?.name || 'Selecting player...'}</h2><h3 style={{ color: gameState.selectedTeam === 'red' ? '#d33' : '#3478df' }}>TEAM {TEAM_LABEL[gameState.selectedTeam]}</h3><p>Listen for your name. Your 10-second timer starts after the announcement.</p>{isHost && <button className="secondary" onClick={() => speak(`${selectedPlayer?.name || 'Player'} from team ${TEAM_LABEL[gameState.selectedTeam]}.`)}>🔊 Repeat announcement</button>}</div>}
    {phase === 'question' && <div style={{ maxWidth: 760, margin: 'auto', textAlign: 'center' }}><div style={{ fontSize: 26, fontWeight: 1000, margin: '10px 0', color: timeLeft <= 3 ? '#d33' : 'inherit' }}>⏱ {timeLeft}s</div><div style={{ fontSize: 20, fontWeight: 900 }}>{selectedPlayer?.name} · TEAM {TEAM_LABEL[gameState.selectedTeam]}</div><h2 style={{ fontSize: 'clamp(22px,4vw,34px)' }}>{question?.q}</h2><style>{`@keyframes tiltGoldLock { 0% { filter: brightness(1); } 35% { filter: brightness(1.65); } 100% { filter: brightness(1); } }`}</style><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, margin: '18px 0 22px', perspective: 900 }}><div style={answerCardStyle('left', detectedDirection, submitted)}><div style={{ fontSize: 25, marginBottom: 8 }}>‹</div><b style={{ letterSpacing: 2, fontSize: 12, color: '#ffe4a0' }}>TILT LEFT</b><p style={{ fontSize: 19, fontWeight: 1000, lineHeight: 1.35, marginBottom: 0, color: '#FFFFFF', textShadow: '0 1px 2px rgba(0,0,0,.85), 0 0 10px rgba(255,220,130,.35)' }}>{formatAnswer(question?.options?.[0])}</p></div><div style={answerCardStyle('right', detectedDirection, submitted)}><div style={{ fontSize: 25, marginBottom: 8 }}>›</div><b style={{ letterSpacing: 2, fontSize: 12, color: '#ffe4a0' }}>TILT RIGHT</b><p style={{ fontSize: 19, fontWeight: 1000, lineHeight: 1.35, marginBottom: 0, color: '#FFFFFF', textShadow: '0 1px 2px rgba(0,0,0,.85), 0 0 10px rgba(255,220,130,.35)' }}>{formatAnswer(question?.options?.[1])}</p></div></div>{isSelectedPlayer ? <><p><b>You're up! Tilt your head to select your answer.</b></p><HeadTiltCamera active={!submitted && timeLeft > 0} submitted={submitted || timeLeft <= 0} onDirection={submitDirection} onStatusChange={setCameraStatus} onError={setCameraError} onDetectedDirection={setDetectedDirection} /><p>{cameraStatus}</p>{detectedDirection && <p>Detected: {detectedDirection.toUpperCase()}</p>}</> : <p>{myPlayer ? `Waiting for ${selectedPlayer?.name || 'the selected player'} to answer.` : 'The selected player is answering.'}</p>}{cameraError && <p style={{ color: '#b33' }}>{cameraError}</p>}</div>}
    {phase === 'reveal' && <div style={{ textAlign: 'center', padding: 24 }}><div style={{ fontSize: 48 }}>{gameState.lastResult?.correct ? '🎉' : gameState.lastResult?.timeout ? '⏰' : '🤔'}</div><h2>{gameState.lastResult?.timeout ? 'TIME IS UP!' : gameState.lastResult?.correct ? 'CORRECT ANSWER!' : 'NOT QUITE!'}</h2><p>{gameState.lastResult?.playerId === selectedPlayer?.id ? selectedPlayer?.name : 'Player'} · Team {TEAM_LABEL[gameState.lastResult?.team]}</p><p>{gameState.lastResult?.correct ? 'Your team earns 1 point!' : 'No point this turn.'}</p><p>Red: {scores.red} · Blue: {scores.blue}</p>{isHost && <button className="primary" onClick={advanceAfterTurn}>Next player</button>}</div>}
  </section></main>;
}
