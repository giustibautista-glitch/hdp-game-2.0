import { useState, useEffect, useRef, useCallback } from 'react';
import { getSocket } from '../hooks/useSocket';

const EMOJIS = ['😂', '🔥', '💀', '🤮', '👏'];

function BlackCard({ card }) {
  if (!card) return null;
  return (
    <div className="bg-black border-2 border-zinc-700 rounded-2xl p-6 shadow-2xl shadow-black/50 min-h-[140px] flex flex-col justify-between">
      <p className="text-white text-xl font-black leading-snug">{card.text}</p>
      {card.pick > 1 && (
        <span className="text-zinc-500 text-xs font-mono uppercase tracking-widest mt-4 self-end">
          Elige {card.pick} cartas
        </span>
      )}
    </div>
  );
}

function WhiteCard({ card, selected, onClick, disabled }) {
  return (
    <div
      onClick={!disabled ? onClick : undefined}
      className={`bg-white rounded-xl p-4 cursor-pointer shadow-md transition-all select-none
        ${selected ? 'ring-4 ring-red-500 scale-95 shadow-red-500/30' : 'hover:scale-105 hover:shadow-lg'}
        ${disabled ? 'cursor-default opacity-80' : ''}
      `}
    >
      <p className="text-black font-bold text-sm leading-snug">{card.text}</p>
    </div>
  );
}

function SubmissionCard({ submission, index, onPick, onReact, reactions, isJudge, picked, judgePhase }) {
  return (
    <div
      className={`relative bg-white rounded-2xl p-5 shadow-xl transition-all
        ${isJudge && judgePhase && !picked ? 'cursor-pointer hover:scale-105 hover:shadow-2xl hover:shadow-white/20' : ''}
        ${picked ? 'ring-4 ring-yellow-400 scale-105 shadow-yellow-400/40' : ''}
      `}
      onClick={isJudge && judgePhase && !picked ? () => onPick(index) : undefined}
    >
      <div className="flex flex-col gap-2 mb-4">
        {submission.cards.map((c, i) => (
          <p key={i} className="text-black font-bold text-base leading-snug">{c.text}</p>
        ))}
      </div>
      {picked && (
        <div className="absolute -top-3 -right-3 bg-yellow-400 text-black text-xs font-black px-3 py-1 rounded-full">
          ¡GANADORA! 🏆
        </div>
      )}
      <div className="flex gap-2 flex-wrap">
        {EMOJIS.map(emoji => (
          <button
            key={emoji}
            onClick={e => { e.stopPropagation(); onReact(index, emoji); }}
            className="text-sm bg-zinc-100 hover:bg-zinc-200 rounded-full px-2 py-1 transition-all flex items-center gap-1"
          >
            {emoji}
            {reactions[`${index}_${emoji}`] > 0 && (
              <span className="text-xs font-bold text-zinc-600">{reactions[`${index}_${emoji}`]}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function Chat({ messages, onSend, playerName }) {
  const [msg, setMsg] = useState('');
  const bottomRef = useRef();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function send() {
    if (!msg.trim()) return;
    onSend(msg.trim());
    setMsg('');
  }

  return (
    <div className="flex flex-col h-full">
      <h3 className="text-zinc-400 text-xs font-mono uppercase tracking-widest mb-3 px-1">Chat</h3>
      <div className="flex-1 overflow-y-auto flex flex-col gap-1 mb-3 max-h-48 md:max-h-full">
        {messages.map((m, i) => (
          <div key={i} className="text-sm">
            <span className={`font-bold ${m.playerName === playerName ? 'text-red-400' : 'text-zinc-300'}`}>
              {m.playerName}
            </span>
            <span className="text-zinc-500">: </span>
            <span className="text-zinc-300">{m.message}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="flex gap-2">
        <input
          className="flex-1 bg-zinc-800 text-white border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-red-500"
          placeholder="Mensaje..."
          value={msg}
          onChange={e => setMsg(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          maxLength={120}
        />
        <button
          onClick={send}
          className="bg-zinc-700 hover:bg-zinc-600 text-white px-3 py-2 rounded-lg text-sm font-bold transition-all"
        >→</button>
      </div>
    </div>
  );
}

function Scoreboard({ players }) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return (
    <div>
      <h3 className="text-zinc-400 text-xs font-mono uppercase tracking-widest mb-3 px-1">Puntuación</h3>
      <div className="flex flex-col gap-2">
        {sorted.map((p, i) => (
          <div key={p.id} className={`flex items-center justify-between px-3 py-2 rounded-xl ${p.isJudge ? 'bg-purple-950 border border-purple-800' : 'bg-zinc-800'}`}>
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 text-xs font-mono w-4">{i + 1}</span>
              <div className={`w-2 h-2 rounded-full ${p.connected !== false ? 'bg-green-400' : 'bg-zinc-600'}`} />
              <span className="text-white text-sm font-bold truncate max-w-[100px]">{p.name}</span>
              {p.isJudge && <span className="text-purple-400 text-xs">⚖</span>}
            </div>
            <span className="text-white font-black text-lg">{p.score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function History({ history }) {
  if (!history?.length) return (
    <div>
      <h3 className="text-zinc-400 text-xs font-mono uppercase tracking-widest mb-3">Historial</h3>
      <p className="text-zinc-600 text-sm font-mono">Sin rondas aún</p>
    </div>
  );
  return (
    <div>
      <h3 className="text-zinc-400 text-xs font-mono uppercase tracking-widest mb-3">Historial</h3>
      <div className="flex flex-col gap-3 max-h-64 overflow-y-auto">
        {[...history].reverse().map((h, i) => (
          <div key={i} className="bg-zinc-800 rounded-xl p-3 border border-zinc-700">
            <p className="text-zinc-500 text-xs font-mono mb-1">Ronda {h.round} • 🏆 {h.winner}</p>
            <p className="text-zinc-400 text-xs mb-1 italic">"{h.blackCard?.text}"</p>
            {h.winningCards?.map((c, j) => (
              <p key={j} className="text-white text-sm font-bold">→ {c.text}</p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Game({ roomCode, player, onLeave }) {
  const socket = getSocket();
  const [phase, setPhase] = useState('submitting');
  const [round, setRound] = useState(1);
  const [maxRounds] = useState(30);
  const [pointsToWin] = useState(6);
  const [blackCard, setBlackCard] = useState(null);
  const [judge, setJudge] = useState(null);
  const [hand, setHand] = useState([]);
  const [selected, setSelected] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [pickedIndex, setPickedIndex] = useState(null);
  const [players, setPlayers] = useState([]);
  const [reactions, setReactions] = useState({});
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);
  const [roundWinner, setRoundWinner] = useState(null);
  const [gameOver, setGameOver] = useState(null);
  const [submittedCount, setSubmittedCount] = useState(0);
  const [usedRandom, setUsedRandom] = useState(false);
  const [timer, setTimer] = useState(null);
  const [sidePanel, setSidePanel] = useState('score'); // score | chat | history
  const [showMobilePanel, setShowMobilePanel] = useState(false);
  const timerRef = useRef();

  const isJudge = judge?.id === player?.id;
  const isHost = players.find(p => p.id === player?.id)?.isHost;

  function startTimer(seconds) {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimer(seconds);
    timerRef.current = setInterval(() => {
      setTimer(t => {
        if (t <= 1) { clearInterval(timerRef.current); return 0; }
        return t - 1;
      });
    }, 1000);
  }

  useEffect(() => {
    socket.on('roundStart', ({ round, blackCard, judge, pointsToWin }) => {
      setRound(round);
      setBlackCard(blackCard);
      setJudge(judge);
      setPhase('submitting');
      setSubmitted(false);
      setSelected([]);
      setSubmissions([]);
      setPickedIndex(null);
      setRoundWinner(null);
      setSubmittedCount(0);
      setReactions({});
      startTimer(40);
    });

    socket.on('handUpdate', ({ hand }) => setHand(hand));

    socket.on('submissionAck', ({ submittedCount }) => setSubmittedCount(submittedCount));

    socket.on('cardsReceived', ({ submissions, blackCard }) => {
      setSubmissions(submissions);
      setBlackCard(blackCard);
      setPhase('judging');
      startTimer(30);
    });

    socket.on('roundWinner', ({ winner, submissionIndex, history }) => {
      setPickedIndex(submissionIndex);
      setRoundWinner(winner);
      setHistory(history || []);
      setPhase('roundEnd');
      if (timerRef.current) clearInterval(timerRef.current);
      setTimer(null);
    });

    socket.on('scoreUpdate', ({ players }) => setPlayers(players));
    socket.on('roomUpdate', ({ players }) => setPlayers(players));

    socket.on('reactionUpdate', ({ submissionIndex, emoji, count }) => {
      setReactions(r => ({ ...r, [`${submissionIndex}_${emoji}`]: count }));
    });

    socket.on('newMessage', (msg) => setMessages(m => [...m, msg]));

    socket.on('gameEnd', ({ winner, isTie, players, history }) => {
      setPlayers(players);
      setHistory(history || []);
      setGameOver({ winner, isTie });
      if (timerRef.current) clearInterval(timerRef.current);
    });

    socket.on('playerLeft', () => {});

    return () => {
      socket.off('roundStart');
      socket.off('handUpdate');
      socket.off('submissionAck');
      socket.off('cardsReceived');
      socket.off('roundWinner');
      socket.off('scoreUpdate');
      socket.off('roomUpdate');
      socket.off('reactionUpdate');
      socket.off('newMessage');
      socket.off('gameEnd');
      socket.off('playerLeft');
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function toggleCard(card) {
    if (submitted || isJudge) return;
    const pick = blackCard?.pick || 1;
    setSelected(s => {
      if (s.find(c => c.id === card.id)) return s.filter(c => c.id !== card.id);
      if (s.length >= pick) return [...s.slice(1), card];
      return [...s, card];
    });
  }

  function submitCards() {
    if (submitted || selected.length !== (blackCard?.pick || 1)) return;
    socket.emit('submitCard', { code: roomCode, cardIds: selected.map(c => c.id) });
    setSubmitted(true);
  }

  function handleJudgePick(index) {
    if (!isJudge || phase !== 'judging') return;
    socket.emit('judgePick', { code: roomCode, submissionIndex: index });
  }

  function handleReact(index, emoji) {
    socket.emit('reactCard', { code: roomCode, submissionIndex: index, emoji });
  }

  function sendMessage(msg) {
    socket.emit('sendMessage', { code: roomCode, message: msg });
  }

  function handleNextRound() {
    socket.emit('nextRound', { code: roomCode });
  }

  function handleRandomCard() {
    if (usedRandom) return;
    socket.emit('useRandomCard', { code: roomCode });
    setUsedRandom(true);
    socket.once('randomCardUsed', () => {});
  }

  function handleLeave() {
    socket.emit('leaveRoom', { code: roomCode });
    onLeave();
  }

  const nonJudgePlayers = players.filter(p => !p.isJudge && p.connected !== false);
  const pick = blackCard?.pick || 1;

  // Game Over screen
  if (gameOver) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-4 text-center">
        <div className="text-8xl mb-6">{gameOver.isTie ? '🤝' : '🏆'}</div>
        <h1 className="text-5xl font-black text-white mb-2">
          {gameOver.isTie ? '¡Empate!' : `¡${gameOver.winner?.name} gana!`}
        </h1>
        {!gameOver.isTie && gameOver.winner && (
          <p className="text-red-400 text-2xl font-bold mb-6">{gameOver.winner.score} puntos</p>
        )}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-sm mb-8">
          <h3 className="text-zinc-400 text-xs font-mono uppercase tracking-widest mb-4">Resultados</h3>
          {[...players].sort((a, b) => b.score - a.score).map((p, i) => (
            <div key={p.id} className="flex justify-between items-center py-2 border-b border-zinc-800 last:border-0">
              <span className="text-white font-bold">{i + 1}. {p.name}</span>
              <span className="text-white font-black text-xl">{p.score}</span>
            </div>
          ))}
        </div>
        <button onClick={handleLeave} className="bg-red-600 hover:bg-red-500 text-white font-black px-8 py-4 rounded-xl text-lg transition-all">
          Volver al inicio
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      {/* Header */}
      <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-4">
          <span className="text-white font-black text-lg">HDP<span className="text-red-500">.</span></span>
          <span className="text-zinc-500 text-xs font-mono">
            Ronda <span className="text-white font-bold">{round}</span>/<span className="text-zinc-400">{maxRounds}</span>
          </span>
          <span className="text-zinc-500 text-xs font-mono hidden sm:inline">
            Ganar: <span className="text-red-400 font-bold">{pointsToWin}pts</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          {timer !== null && (
            <div className={`font-mono font-black text-lg ${timer <= 10 ? 'text-red-400 animate-pulse' : 'text-zinc-300'}`}>
              ⏱ {timer}s
            </div>
          )}
          <button
            onClick={() => setShowMobilePanel(v => !v)}
            className="md:hidden bg-zinc-800 text-white px-3 py-2 rounded-lg text-sm font-bold"
          >
            ≡
          </button>
          <button onClick={handleLeave} className="text-zinc-500 hover:text-white text-xs font-mono transition-colors">
            Salir
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Main game area */}
        <div className="flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-5 max-w-2xl mx-auto w-full">

          {/* Status bar */}
          <div className={`rounded-xl px-4 py-3 border text-sm font-mono flex items-center gap-2 ${
            isJudge
              ? 'bg-purple-950 border-purple-800 text-purple-300'
              : submitted
              ? 'bg-green-950 border-green-800 text-green-300'
              : 'bg-zinc-900 border-zinc-800 text-zinc-400'
          }`}>
            {isJudge && phase === 'submitting' && `⚖ Eres el juez. Espera a que todos envíen sus cartas... (${submittedCount}/${nonJudgePlayers.length})`}
            {isJudge && phase === 'judging' && '⚖ Eres el juez. ¡Elige la más graciosa!'}
            {!isJudge && phase === 'submitting' && !submitted && `🎴 Elige ${pick > 1 ? pick + ' cartas' : 'una carta'}`}
            {!isJudge && phase === 'submitting' && submitted && `✓ Carta enviada. Esperando a los demás... (${submittedCount}/${nonJudgePlayers.length})`}
            {!isJudge && phase === 'judging' && '👁 El juez está eligiendo...'}
            {phase === 'roundEnd' && roundWinner && `🏆 Ronda ${round} ganada por ${roundWinner.name}!`}
            <span className="ml-auto text-xs text-zinc-600">
              Juez: {judge?.name}
            </span>
          </div>

          {/* Black card */}
          <BlackCard card={blackCard} />

          {/* Submissions (judging phase) */}
          {(phase === 'judging' || phase === 'roundEnd') && submissions.length > 0 && (
            <div>
              <p className="text-zinc-500 text-xs font-mono uppercase tracking-widest mb-3">
                {isJudge && phase === 'judging' ? 'Elige la ganadora:' : 'Respuestas:'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {submissions.map((sub, i) => (
                  <SubmissionCard
                    key={i}
                    submission={sub}
                    index={i}
                    onPick={handleJudgePick}
                    onReact={handleReact}
                    reactions={reactions}
                    isJudge={isJudge}
                    picked={pickedIndex === i}
                    judgePhase={phase === 'judging'}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Next round button */}
          {phase === 'roundEnd' && isHost && (
            <button
              onClick={handleNextRound}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-4 rounded-xl text-lg transition-all active:scale-95"
            >
              Siguiente ronda →
            </button>
          )}

          {/* Hand */}
          {!isJudge && phase === 'submitting' && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-zinc-500 text-xs font-mono uppercase tracking-widest">Tu mano</p>
                <div className="flex gap-2">
                  {!usedRandom && (
                    <button
                      onClick={handleRandomCard}
                      className="text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1"
                    >
                      🎲 Carta Random
                    </button>
                  )}
                  {selected.length === pick && !submitted && (
                    <button
                      onClick={submitCards}
                      className="text-xs font-black bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded-lg transition-all animate-pulse"
                    >
                      Enviar ✓
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {hand.map(card => (
                  <WhiteCard
                    key={card.id}
                    card={card}
                    selected={!!selected.find(c => c.id === card.id)}
                    onClick={() => toggleCard(card)}
                    disabled={submitted}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Side panel — desktop */}
        <div className="hidden md:flex flex-col w-72 bg-zinc-900 border-l border-zinc-800 p-5 gap-5">
          <div className="flex gap-1 bg-zinc-800 rounded-xl p-1">
            {['score', 'chat', 'history'].map(tab => (
              <button
                key={tab}
                onClick={() => setSidePanel(tab)}
                className={`flex-1 text-xs font-mono py-2 rounded-lg transition-all ${
                  sidePanel === tab ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {tab === 'score' ? '📊' : tab === 'chat' ? '💬' : '📜'}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-hidden flex flex-col">
            {sidePanel === 'score' && <Scoreboard players={players} />}
            {sidePanel === 'chat' && <Chat messages={messages} onSend={sendMessage} playerName={player?.name} />}
            {sidePanel === 'history' && <History history={history} />}
          </div>
        </div>
      </div>

      {/* Mobile side panel overlay */}
      {showMobilePanel && (
        <div
          className="md:hidden fixed inset-0 bg-black/80 z-50 flex flex-col"
          onClick={() => setShowMobilePanel(false)}
        >
          <div
            className="mt-auto bg-zinc-900 border-t border-zinc-800 p-5 rounded-t-2xl max-h-[80vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex gap-1 bg-zinc-800 rounded-xl p-1 mb-5">
              {['score', 'chat', 'history'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setSidePanel(tab)}
                  className={`flex-1 text-xs font-mono py-2 rounded-lg transition-all ${
                    sidePanel === tab ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {tab === 'score' ? '📊 Puntos' : tab === 'chat' ? '💬 Chat' : '📜 Historial'}
                </button>
              ))}
            </div>
            {sidePanel === 'score' && <Scoreboard players={players} />}
            {sidePanel === 'chat' && <Chat messages={messages} onSend={sendMessage} playerName={player?.name} />}
            {sidePanel === 'history' && <History history={history} />}
          </div>
        </div>
      )}
    </div>
  );
}
