import { useState, useEffect } from 'react';
import { getSocket } from '../hooks/useSocket';

export default function Lobby({ roomCode, player, onGameStart, onLeave }) {
  const [players, setPlayers] = useState([]);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const socket = getSocket();

  useEffect(() => {
    socket.on('roomUpdate', ({ players }) => setPlayers(players));
    socket.on('gameStart', ({ players }) => {
      setPlayers(players);
      onGameStart();
    });
    socket.on('error', e => setError(e.message));
    socket.on('playerLeft', ({ playerName }) => {
      // handled via roomUpdate
    });
    return () => {
      socket.off('roomUpdate');
      socket.off('gameStart');
      socket.off('error');
      socket.off('playerLeft');
    };
  }, []);

  function handleStart() {
    socket.emit('startGame', { code: roomCode });
  }

  function handleLeave() {
    socket.emit('leaveRoom', { code: roomCode });
    onLeave();
  }

  function copyCode() {
    navigator.clipboard.writeText(roomCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const isHost = player?.isHost;
  const connectedPlayers = players.filter(p => p.connected !== false);

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h2 className="text-white text-3xl font-black">Sala de espera</h2>
          <p className="text-zinc-500 text-sm mt-1 font-mono">Comparte el código con tus amigos</p>
        </div>

        {/* Room code */}
        <div
          onClick={copyCode}
          className="bg-zinc-900 border-2 border-dashed border-zinc-700 hover:border-red-500 rounded-2xl p-6 text-center cursor-pointer transition-all mb-6 group"
        >
          <p className="text-zinc-500 text-xs font-mono uppercase tracking-widest mb-2">Código de sala</p>
          <p className="text-white text-5xl font-black tracking-[0.3em] group-hover:text-red-400 transition-colors">{roomCode}</p>
          <p className="text-zinc-600 text-xs font-mono mt-2">{copied ? '✓ ¡Copiado!' : 'Toca para copiar'}</p>
        </div>

        {/* Players list */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-5">
          <h3 className="text-zinc-400 text-xs font-mono uppercase tracking-widest mb-4">
            Jugadores ({connectedPlayers.length})
          </h3>
          <div className="flex flex-col gap-2">
            {players.map(p => (
              <div
                key={p.id}
                className={`flex items-center justify-between px-4 py-3 rounded-xl ${
                  p.id === player?.id ? 'bg-zinc-800 border border-zinc-700' : 'bg-zinc-850'
                } ${p.connected === false ? 'opacity-40' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${p.connected !== false ? 'bg-green-400' : 'bg-zinc-600'}`} />
                  <span className="text-white font-bold">{p.name}</span>
                  {p.id === player?.id && <span className="text-zinc-500 text-xs font-mono">(tú)</span>}
                </div>
                <div className="flex gap-2">
                  {p.isHost && <span className="text-yellow-400 text-xs font-mono bg-yellow-950 px-2 py-1 rounded-lg">HOST</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-950 border border-red-800 text-red-400 rounded-xl px-4 py-3 text-sm font-mono">
            ⚠ {error}
          </div>
        )}

        <div className="flex flex-col gap-3">
          {isHost && (
            <button
              onClick={handleStart}
              disabled={connectedPlayers.length < 2}
              className="w-full bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl text-lg transition-all active:scale-95"
            >
              🎮 Iniciar partida
            </button>
          )}
          {!isHost && (
            <div className="text-center text-zinc-500 font-mono text-sm py-4 bg-zinc-900 rounded-xl border border-zinc-800">
              Esperando que el host inicie...
            </div>
          )}
          <button
            onClick={handleLeave}
            className="w-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-bold py-3 rounded-xl text-sm transition-all border border-zinc-800"
          >
            Salir de la partida
          </button>
        </div>

        {isHost && connectedPlayers.length < 2 && (
          <p className="text-center text-zinc-600 text-xs font-mono mt-4">Se necesitan al menos 2 jugadores para comenzar</p>
        )}
      </div>
    </div>
  );
}
