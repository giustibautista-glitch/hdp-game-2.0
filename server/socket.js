const {
  createGameState, dealCards, startRound,
  submitCard, allSubmitted, shuffleSubmissions,
  judgePickWinner, useRandomCard,
} = require('./gameLogic');
const { createRoom, getRoom, addPlayer, removePlayer, getPublicPlayers } = require('./rooms');

const SUBMIT_TIMEOUT = 40000;
const JUDGE_TIMEOUT = 30000;

module.exports = (io) => {
  const timers = {};

  function clearTimer(code) {
    if (timers[code]) { clearTimeout(timers[code]); delete timers[code]; }
  }

  function broadcastRoom(io, room) {
    io.to(room.code).emit('roomUpdate', {
      players: getPublicPlayers(room.players),
      phase: room.game?.phase || 'waiting',
      round: room.game?.round || 0,
      code: room.code,
    });
  }

  function startSubmitTimer(io, room) {
    clearTimer(room.code);
    timers[room.code] = setTimeout(() => {
      const game = room.game;
      if (!game || game.phase !== 'submitting') return;
      // Auto-submit random card for players who haven't submitted
      room.players.filter(p => !p.isJudge && p.connected !== false && !game.submissions[p.id]).forEach(p => {
        if (p.hand.length > 0) {
          const pick = game.currentBlackCard.pick || 1;
          const cardIds = p.hand.slice(0, pick).map(c => c.id);
          submitCard(game, room.players, p.id, cardIds);
        }
      });
      triggerJudging(io, room);
    }, SUBMIT_TIMEOUT);
  }

  function triggerJudging(io, room) {
    const game = room.game;
    const anon = shuffleSubmissions(game);
    io.to(room.code).emit('cardsReceived', {
      submissions: anon,
      blackCard: game.currentBlackCard,
    });
    broadcastRoom(io, room);

    // Judge timer
    clearTimer(room.code);
    timers[room.code] = setTimeout(() => {
      if (!game || game.phase !== 'judging') return;
      const randomIndex = Math.floor(Math.random() * game.shuffledSubmissions.length);
      resolveJudgePick(io, room, randomIndex);
    }, JUDGE_TIMEOUT);
  }

  function resolveJudgePick(io, room, submissionIndex) {
    clearTimer(room.code);
    const game = room.game;
    const result = judgePickWinner(game, room.players, submissionIndex);
    if (result.error) return;

    io.to(room.code).emit('roundWinner', {
      winner: { id: result.winner.id, name: result.winner.name },
      submissionIndex,
      winningCards: game.shuffledSubmissions[submissionIndex].cards,
      blackCard: game.currentBlackCard,
      allSubmissions: game.shuffledSubmissions,
      history: game.roundHistory,
    });
    io.to(room.code).emit('scoreUpdate', { players: getPublicPlayers(room.players) });

    if (result.gameOver) {
      io.to(room.code).emit('gameEnd', {
        winner: result.gameWinner ? { id: result.gameWinner.id, name: result.gameWinner.name, score: result.gameWinner.score } : null,
        isTie: result.isTie,
        players: getPublicPlayers(room.players),
        history: game.roundHistory,
      });
    }
  }

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('createRoom', ({ name }) => {
      const room = createRoom();
      const player = { id: socket.id, name, isHost: true, score: 0, hand: [], connected: true };
      addPlayer(room, player);
      socket.join(room.code);
      socket.emit('roomCreated', { code: room.code, player: { id: socket.id, name, isHost: true } });
      broadcastRoom(io, room);
    });

    socket.on('joinRoom', ({ name, code }) => {
      const room = getRoom(code?.toUpperCase());
      if (!room) return socket.emit('error', { message: 'Sala no encontrada' });
      if (room.game && room.game.phase !== 'waiting') return socket.emit('error', { message: 'Partida en curso' });

      const player = { id: socket.id, name, isHost: false, score: 0, hand: [], connected: true };
      addPlayer(room, player);
      socket.join(code.toUpperCase());
      socket.emit('roomJoined', { code: room.code, player: { id: socket.id, name, isHost: false } });
      broadcastRoom(io, room);
    });

    socket.on('leaveRoom', ({ code }) => {
      const room = getRoom(code);
      if (!room) return;
      const player = removePlayer(room, socket.id);
      socket.leave(code);
      if (room.players.length > 0) {
        // Assign new host if needed
        const connected = room.players.filter(p => p.connected !== false);
        if (connected.length > 0 && !connected.some(p => p.isHost)) {
          connected[0].isHost = true;
        }
        io.to(code).emit('playerLeft', { playerId: socket.id, playerName: player?.name });
        broadcastRoom(io, room);
      }
    });

    socket.on('startGame', ({ code }) => {
      const room = getRoom(code);
      if (!room) return;
      const host = room.players.find(p => p.id === socket.id && p.isHost);
      if (!host) return socket.emit('error', { message: 'Solo el host puede iniciar' });
      if (room.players.filter(p => p.connected !== false).length < 2) return socket.emit('error', { message: 'Se necesitan al menos 2 jugadores' });

      room.game = createGameState();
      dealCards(room.game, room.players);
      startRound(room.game, room.players);

      io.to(code).emit('gameStart', { players: getPublicPlayers(room.players) });
      io.to(code).emit('roundStart', {
        round: room.game.round,
        maxRounds: room.game.maxRounds,
        blackCard: room.game.currentBlackCard,
        judge: getPublicPlayers(room.players).find(p => p.isJudge),
        pointsToWin: room.game.pointsToWin,
      });

      room.players.forEach(p => {
        io.to(p.id).emit('handUpdate', { hand: p.hand });
      });

      broadcastRoom(io, room);
      startSubmitTimer(io, room);
    });

    socket.on('submitCard', ({ code, cardIds }) => {
      const room = getRoom(code);
      if (!room || !room.game) return;
      const result = submitCard(room.game, room.players, socket.id, cardIds);
      if (result.error) return socket.emit('error', { message: result.error });

      const player = room.players.find(p => p.id === socket.id);
      socket.emit('handUpdate', { hand: player.hand });
      io.to(code).emit('submissionAck', { playerId: socket.id, submittedCount: Object.keys(room.game.submissions).length });

      if (allSubmitted(room.game, room.players.filter(p => p.connected !== false))) {
        clearTimer(code);
        triggerJudging(io, room);
      }
    });

    socket.on('judgePick', ({ code, submissionIndex }) => {
      const room = getRoom(code);
      if (!room || !room.game) return;
      const judge = room.players.find(p => p.id === socket.id && p.isJudge);
      if (!judge) return socket.emit('error', { message: 'No eres el juez' });
      if (room.game.phase !== 'judging') return;
      resolveJudgePick(io, room, submissionIndex);
    });

    socket.on('nextRound', ({ code }) => {
      const room = getRoom(code);
      if (!room || !room.game) return;
      const host = room.players.find(p => p.id === socket.id && p.isHost);
      if (!host) return;
      if (room.game.phase !== 'roundEnd') return;

      startRound(room.game, room.players);
      io.to(code).emit('roundStart', {
        round: room.game.round,
        maxRounds: room.game.maxRounds,
        blackCard: room.game.currentBlackCard,
        judge: getPublicPlayers(room.players).find(p => p.isJudge),
        pointsToWin: room.game.pointsToWin,
      });
      room.players.forEach(p => {
        io.to(p.id).emit('handUpdate', { hand: p.hand });
      });
      broadcastRoom(io, room);
      startSubmitTimer(io, room);
    });

    socket.on('sendMessage', ({ code, message }) => {
      const room = getRoom(code);
      if (!room) return;
      const player = room.players.find(p => p.id === socket.id);
      if (!player) return;
      const msg = { playerId: socket.id, playerName: player.name, message, time: Date.now() };
      room.chat.push(msg);
      if (room.chat.length > 100) room.chat.shift();
      io.to(code).emit('newMessage', msg);
    });

    socket.on('reactCard', ({ code, submissionIndex, emoji }) => {
      const room = getRoom(code);
      if (!room) return;
      const key = `${submissionIndex}_${emoji}`;
      room.reactions[key] = (room.reactions[key] || 0) + 1;
      io.to(code).emit('reactionUpdate', { submissionIndex, emoji, count: room.reactions[key] });
    });

    socket.on('useRandomCard', ({ code }) => {
      const room = getRoom(code);
      if (!room || !room.game) return;
      const result = useRandomCard(room.game, room.players, socket.id);
      if (result.error) return socket.emit('error', { message: result.error });
      const player = room.players.find(p => p.id === socket.id);
      socket.emit('handUpdate', { hand: player.hand });
      socket.emit('randomCardUsed', { newCard: result.newCard });
    });

    socket.on('disconnect', () => {
      // Find room this socket is in
      const { rooms } = require('./rooms');
      Object.values(rooms || {}).forEach(room => {
        const player = room.players.find(p => p.id === socket.id && p.connected !== false);
        if (player) {
          player.connected = false;
          io.to(room.code).emit('playerLeft', { playerId: socket.id, playerName: player.name });
          broadcastRoom(io, room);

          // If judge disconnected during judging, auto-pick
          if (room.game && room.game.phase === 'judging' && player.isJudge) {
            const randomIndex = Math.floor(Math.random() * (room.game.shuffledSubmissions.length || 1));
            setTimeout(() => resolveJudgePick(io, room, randomIndex), 2000);
          }
        }
      });
    });
  });
};
