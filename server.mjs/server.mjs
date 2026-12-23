import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 8080;
const PVP_DELAY_MS = 10 * 60 * 1000; // 10 perc
const wss = new WebSocketServer({ port: PORT });
const rooms = new Map(); // roomName -> { startedAt, clients: Set<ws> }

wss.on('connection', (ws) => {
  let roomName = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'join') {
      roomName = String(msg.room || 'arena-1').slice(0, 24);
      if (!rooms.has(roomName)) {
        rooms.set(roomName, { startedAt: Date.now(), clients: new Set() });
      }
      const room = rooms.get(roomName);
      room.clients.add(ws);
      ws.send(JSON.stringify({ type: 'roomMeta', startedAt: room.startedAt }));
      return;
    }

    const room = roomName && rooms.get(roomName);
    if (!room) return;

    if (msg.type === 'pvpHit' && Date.now() - room.startedAt < PVP_DELAY_MS) {
      return;
    }

    for (const client of room.clients) {
      if (client !== ws && client.readyState === 1) {
        client.send(JSON.stringify(msg));
      }
    }
  });

  ws.on('close', () => {
    const room = roomName && rooms.get(roomName);
    if (!room) return;
    room.clients.delete(ws);
    if (room.clients.size === 0) rooms.delete(roomName);
  });
});

console.log('Scorpion szerver fut a ' + PORT + ' porton');
