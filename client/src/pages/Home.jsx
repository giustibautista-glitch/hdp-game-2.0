import { useState } from 'react';
import { getSocket } from '../hooks/useSocket';

export default function Home({ onEnterLobby }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState(null); // 'create' | 'join'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const socket = getSocket();

  function handleCreate() {
    if (!name.trim()) return setError('Ingresa tu nombre');
    setLoading(true);
    socket.emit('createRoom', { name: name.trim() });
    socket.once('roomCreated', ({ code, player }) => {
      setLoading(false);
      onEnterLobby({ code, player, name: name.trim() });
    });
    socket.once('error', (e) => { setLoading(false); setError(e.message); });
  }

  function handleJoin() {
    if (!name.trim()) return setError('Ingresa tu nombre');
    if (!code.trim()) return setError('Ingresa el código de sala');
    setLoading(true);
    socket.emit('joinRoom', { name: name.trim(), code: code.trim().toUpperCase() });
    socket.once('roomJoined', ({ code: c, player }) => {
      setLoading(false);
      onEnterLobby({ code: c, player, name: name.trim() });
    });
    socket.once('error', (e) => { setLoading(false); setError(e.message); });
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-4">
      <div className="mb-10 text-center">
        <h1 className="text-5xl md:text-7xl font-black text-white tracking-tight leading-none">
          HDP<span className="text-red-500">.</span>
        </h1>
        <p className="text-zinc-400 mt-2 text-lg font-mono tracking-widest uppercase text-sm">Cartas Sin Piedad</p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md shadow-2xl">
        <div className="mb-6">
          <label className="block text-zinc-400 text-xs font-mono uppercase tracking-widest mb-2">Tu nombre</label>
          <input
            className="w-full bg-zinc-800 text-white border border-zinc-700 rounded-xl px-4 py-3 text-lg font-bold focus:outline-none focus:border-red-500 transition-colors placeholder-zinc-600"
            placeholder="¿Cómo te llamas?"
            value={name}
            onChange={e => { setName(e.target.value); setError(''); }}
            maxLength={20}
          />
        </div>

        {!mode && (
          <div className="flex flex-col gap-3">
            <button
              onClick={() => setMode('create')}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-4 rounded-xl text-lg transition-all active:scale-95"
            >
              🎴 Crear sala
            </button>
            <button
              onClick={() => setMode('join')}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-black py-4 rounded-xl text-lg transition-all active:scale-95 border border-zinc-700"
            >
              🚪 Unirse a sala
            </button>
          </div>
        )}

        {mode === 'create' && (
          <div className="flex flex-col gap-3">
            <button
              onClick={handleCreate}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-4 rounded-xl text-lg transition-all active:scale-95 disabled:opacity-50"
            >
              {loading ? 'Creando...' : '✨ Crear sala nueva'}
            </button>
            <button onClick={() => setMode(null)} className="text-zinc-500 hover:text-zinc-300 text-sm font-mono">← Volver</button>
          </div>
        )}

        {mode === 'join' && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-zinc-400 text-xs font-mono uppercase tracking-widest mb-2">Código de sala</label>
              <input
                className="w-full bg-zinc-800 text-white border border-zinc-700 rounded-xl px-4 py-3 text-2xl font-black text-center uppercase tracking-widest focus:outline-none focus:border-red-500 transition-colors placeholder-zinc-600"
                placeholder="ABXRT"
                value={code}
                onChange={e => { setCode(e.target.value.toUpperCase()); setError(''); }}
                maxLength={5}
              />
            </div>
            <button
              onClick={handleJoin}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-4 rounded-xl text-lg transition-all active:scale-95 disabled:opacity-50"
            >
              {loading ? 'Uniéndose...' : '🚀 Unirse'}
            </button>
            <button onClick={() => setMode(null)} className="text-zinc-500 hover:text-zinc-300 text-sm font-mono">← Volver</button>
          </div>
        )}

        {error && (
          <div className="mt-4 bg-red-950 border border-red-800 text-red-400 rounded-xl px-4 py-3 text-sm font-mono">
            ⚠ {error}
          </div>
        )}
      </div>

      <p className="mt-8 text-zinc-700 text-xs font-mono">Comparte el código con tus amigos para jugar juntos</p>
    </div>
  );
}
