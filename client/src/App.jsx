import { useState } from 'react';
import Home from './pages/Home';
import Lobby from './pages/Lobby';
import Game from './pages/Game';

export default function App() {
  const [screen, setScreen] = useState('home'); // home | lobby | game
  const [session, setSession] = useState(null); // { code, player, name }

  function handleEnterLobby(data) {
    setSession(data);
    setScreen('lobby');
  }

  function handleGameStart() {
    setScreen('game');
  }

  function handleLeave() {
    setSession(null);
    setScreen('home');
  }

  if (screen === 'home') return <Home onEnterLobby={handleEnterLobby} />;
  if (screen === 'lobby') return (
    <Lobby
      roomCode={session.code}
      player={session.player}
      onGameStart={handleGameStart}
      onLeave={handleLeave}
    />
  );
  if (screen === 'game') return (
    <Game
      roomCode={session.code}
      player={session.player}
      onLeave={handleLeave}
    />
  );
}
