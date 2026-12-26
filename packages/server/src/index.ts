import { ROOM_CONSTANTS } from '@apa-ashche/shared';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { defineRoom, defineServer } from 'colyseus';
import cors from 'cors';
import express from 'express';
import { WardRoom } from './rooms/WardRoom.js';

const port = Number(process.env.PORT) || ROOM_CONSTANTS.DEFAULT_PORT;

const server = defineServer({
  transport: new WebSocketTransport(),
  rooms: {
    ward_room: defineRoom(WardRoom).filterBy(['roomCode']),
  },
  express: (app) => {
    app.use(cors());
    app.use(express.json());

    app.get('/health', (_req, res) => {
      res.status(200).json({
        status: 'ok',
        service: 'apa-ashche-server',
        room: 'ward_room',
        port,
      });
    });
  },
});

server.listen(port).then(() => {
  console.log(`Apa Ashche! server listening on http://localhost:${port}`);
});
