# Apa Ashche! (আপা আসছে!)

2D top-down multiplayer social deduction party game set in Dhaka Ward 10 (React 19 + Vite + Tailwind v4 + Phaser 4 + Colyseus).

## Local Development
- `npm install` (use `npm.cmd install --legacy-peer-deps` on npm 12 if git peer dep `uWebSockets.js` is blocked)
- `npm run dev` — starts Colyseus server (`:2567`) and Vite client (`:5173`)
- `npm run typecheck && npm run build` — full workspace verification

## Deploy (Free Tier)
- **Server (Render)**: Blueprint via `render.yaml`; set `CLIENT_ORIGIN` to your Vercel URL (e.g., `https://apa-ashche.vercel.app`).
- **Client (Vercel)**: Import repo root (`vercel.json` preconfigured); set `VITE_SERVER_URL=wss://<your-render-service>.onrender.com`.
- Share invites with `https://<your-vercel-app>/?room=WARD10`.
