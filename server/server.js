const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// Expose rooms for disconnect handler
const roomsModule = require('./rooms');
global.rooms = roomsModule;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/dist')));

app.get('/health', (req, res) => res.json({ ok: true }));

// Serve frontend for all other routes (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

require('./socket')(io);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🎴 HDP Game server running on port ${PORT}`);
});
