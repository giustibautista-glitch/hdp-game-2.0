const rooms = {};

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function createRoom() {
  let code;
  do { code = generateCode(); } while (rooms[code]);
  rooms[code] = {
    code,
    players: [],
    game: null,
    reactions: {},
    chat: [],
  };
  return rooms[code];
}

function getRoom(code) {
  return rooms[code] || null;
}

function deleteRoom(code) {
  delete rooms[code];
}

function addPlayer(room, player) {
  room.players.push(player);
}

function removePlayer(room, socketId) {
  const idx = room.players.findIndex(p => p.id === socketId);
  if (idx !== -1) {
    room.players[idx].connected = false;
    const player = room.players[idx];
    // If all disconnected, delete room
    if (room.players.every(p => !p.connected)) {
      deleteRoom(room.code);
    }
    return player;
  }
  return null;
}

function getPublicPlayers(players) {
  return players.map(p => ({
    id: p.id,
    name: p.name,
    score: p.score || 0,
    isJudge: p.isJudge || false,
    isHost: p.isHost || false,
    connected: p.connected !== false,
  }));
}

module.exports = { rooms, createRoom, getRoom, deleteRoom, addPlayer, removePlayer, getPublicPlayers };
