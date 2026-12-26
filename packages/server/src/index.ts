import { ROOM_CONSTANTS } from '@apa-ashche/shared';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { defineRoom, defineServer, matchMaker } from 'colyseus';
import cors from 'cors';
import express from 'express';
import { WardRoom } from './rooms/WardRoom.js';

const port = Number(process.env.PORT) || ROOM_CONSTANTS.DEFAULT_PORT;
const host = '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';

const allowedOrigins = (process.env.CLIENT_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter((origin) => origin.length > 0);

function isOriginAllowed(origin: string | null | undefined): boolean {
  if (!origin) {
    return true;
  }
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.length > 0) {
    return allowedOrigins.includes(normalized);
  }
  return !isProduction;
}

if (isProduction && allowedOrigins.length === 0) {
  console.warn(
    '[Apa Ashche!] CLIENT_ORIGIN is not set in production — cross-origin browser requests will be blocked until configured.',
  );
}

// Enforce the same origin allowlist on Colyseus matchmaking & transport CORS headers
const { 'Access-Control-Allow-Origin': _defaultOrigin, ...safeCorsDefaults } =
  matchMaker.controller.DEFAULT_CORS_HEADERS;
matchMaker.controller.DEFAULT_CORS_HEADERS =
  safeCorsDefaults as typeof matchMaker.controller.DEFAULT_CORS_HEADERS;

matchMaker.controller.getCorsHeaders = (headers): Record<string, string> => {
  const origin = headers.get('origin');
  if (!origin) {
    return {};
  }
  if (isOriginAllowed(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      Vary: 'Origin',
    };
  }
  return {};
};

const server = defineServer({
  transport: new WebSocketTransport(),
  rooms: {
    ward_room: defineRoom(WardRoom).filterBy(['roomCode']),
  },
  express: (app) => {
    app.use(
      cors({
        origin: (origin, callback) => {
          callback(null, isOriginAllowed(origin));
        },
        credentials: true,
      }),
    );
    app.use(express.json());

    app.get('/health', (_req, res) => {
      res.status(200).json({
        status: 'ok',
        service: 'apa-ashche-server',
        uptimeSec: Math.floor(process.uptime()),
      });
    });
  },
});

server.listen(port, host).then(() => {
  console.log(`Apa Ashche! server listening on http://${host}:${port}`);
});
