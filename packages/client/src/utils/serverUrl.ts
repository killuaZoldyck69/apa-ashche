import { normalizeRoomCode } from '@apa-ashche/shared';

const DEFAULT_WS_URL = 'ws://localhost:2567';

export function toWsUrl(rawUrl: string): string {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  if (!cleaned) {
    return DEFAULT_WS_URL;
  }
  if (cleaned.startsWith('https://')) {
    return `wss://${cleaned.slice('https://'.length)}`;
  }
  if (cleaned.startsWith('http://')) {
    return `ws://${cleaned.slice('http://'.length)}`;
  }
  return cleaned;
}

export function toHttpHealthUrl(rawUrl: string): string {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  const base = cleaned || DEFAULT_WS_URL;
  if (base.startsWith('wss://')) {
    return `https://${base.slice('wss://'.length)}/health`;
  }
  if (base.startsWith('ws://')) {
    return `http://${base.slice('ws://'.length)}/health`;
  }
  return `${base}/health`;
}

export function getWsServerUrl(): string {
  return toWsUrl(import.meta.env.VITE_SERVER_URL || DEFAULT_WS_URL);
}

export function getHttpHealthUrl(): string {
  return toHttpHealthUrl(import.meta.env.VITE_SERVER_URL || DEFAULT_WS_URL);
}

export function parseRoomCodeFromSearch(search: string): string {
  const params = new URLSearchParams(search);
  const raw = params.get('room');
  if (!raw) {
    return '';
  }
  return normalizeRoomCode(raw);
}

export function buildInviteUrl(origin: string, roomCode: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/?room=${normalizeRoomCode(roomCode)}`;
}
