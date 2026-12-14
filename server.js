import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';

const app = express();
app.use(cors({ origin: '*' }));
app.get('/', (_req, res) => res.send('Field Observation 04 — Socket.io server is running.'));
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

const growth = [];
const visitors = new Set();

io.on('connection', (socket) => {
  visitors.add(socket.id);
  socket.emit('world-state', { growth, online: visitors.size });
  io.emit('online-count', visitors.size);

  socket.on('slap', (data) => {
    const event = {
      id: String(data?.id || `${Date.now()}-${Math.random().toString(16).slice(2)}`),
      organismId: String(data?.organismId || ''),
      kind: data?.kind === 'human' ? 'human' : 'mosquito',
      x: Math.max(2, Math.min(98, Number(data?.x) || 50)),
      zone: data?.zone === 'bottom' ? 'bottom' : 'top',
      stage: 'blood'
    };

    growth.push(event);
    if (growth.length > 100) growth.shift();
    socket.broadcast.emit('life-ended', event);

    setTimeout(() => {
      event.stage = 'acorn';
      io.emit('growth-stage', { id: event.id, stage: 'acorn' });
    }, 1400);

    setTimeout(() => {
      event.stage = 'tree';
      io.emit('growth-stage', { id: event.id, stage: 'tree' });
    }, 11400);
  });

  socket.on('disconnect', () => {
    visitors.delete(socket.id);
    io.emit('online-count', visitors.size);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Field Observation 04 server listening on ${PORT}`));
