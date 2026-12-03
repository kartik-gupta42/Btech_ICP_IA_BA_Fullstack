# Focus Mode - PS-14 Distraction Lockdown Dashboard

A full-stack productivity dashboard with a consent-first local Electron companion. It helps the signed-in user focus on their own Windows computer without giving a web page direct OS control.

## Features

- JWT authentication, hashed passwords, protected routes and seeded admin
- Local-only six-digit agent pairing and live status
- Explicit session confirmation, 25/50/60/custom timers and automatic end
- Windows minimize/restore focus implementation with agent tray emergency exit
- Protected allow-list, session history, schedules and analytics
- Admin user and preset management

## Architecture

React uses the authenticated Express API for accounts/data and `ws://127.0.0.1:4545` only for the user-run agent. The agent is visible in the tray and is the sole OS integration point. It never listens beyond localhost. See [SPEC.md](SPEC.md).

## Setup

Requirements: Node 20+, MongoDB (local or Atlas), and Windows for the fully implemented focus behavior.

```powershell
cd focus-mode
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
npm install
npm run seed -w server
npm run dev
```

Open `http://localhost:5173`, then start the agent (`npm run dev -w agent` if not using the combined command). The agent shows a pairing code in its status window. Pair it under Devices before starting a focus session.

## Demo credentials

After `npm run seed -w server`:

`admin@demo.com` / `Admin@123`

## Test and build

```powershell
npm test
npm run build
```

## Windows focus behavior

After the user has confirmed a session, the agent uses a PowerShell/User32 call to minimize visible windows whose title does not match the browser, agent, system-critical applications, or user allow-list. It saves the handles it minimized and restores them on manual end, expiry, the tray escape action, or agent exit. It does not terminate processes or operate invisibly.

## Deployment

Deploy `client` to Vercel/Netlify and `server` to Render/Railway, setting `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL`. Package the agent on Windows with `npm run build -w agent`. The production app needs HTTPS API hosting, MongoDB Atlas and the authenticated local-agent pairing relay described in `SPEC.md`.

## Known limitations

Schedules are stored and evaluated safely, but a remote server cannot directly wake a local agent; a relay is needed for automatic execution. macOS has the controller boundary but no native focus action yet. These constraints are intentionally disclosed rather than simulated as complete.
