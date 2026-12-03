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

### Local environment

Create each local file from its example and set only values for your own machine. At minimum the server needs a local or Atlas `MONGO_URI`, a long random `JWT_SECRET`, and a comma-separated `CLIENT_URL`. The client needs `VITE_API_URL` and `VITE_AGENT_URL=ws://127.0.0.1:4545`; the agent can use `AGENT_PORT=4545`. Do not commit any `.env` file.

### Pairing and recovery

The visible agent creates a new six-digit code when it starts. A pairing is local-only and must be initiated from the Devices page. The agent retains a non-secret local device identifier, so pairing the same running installation again updates its existing device record instead of creating a new one. Existing duplicate records are never removed automatically: use **Unpair** only after checking that the duplicate is not needed.

## Demo credentials

After `npm run seed -w server`:

`admin@demo.com` / `Admin@123`

## Test and build

```powershell
npm test
npm run build
```

The build command packages the Electron agent as well as producing the frontend bundle. For a quicker development check, run `npm run build -w client`, `npm test`, and `npm run test -w agent`.

## API reference

All API endpoints are rooted at `/api/v1`. Protected calls use `Authorization: Bearer <accessToken>` and return `{ success, data, message? }` or a consistent error object.

| Area | Endpoints |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH /auth/me`, `PATCH /auth/password` |
| Devices | `GET /devices`, `POST /devices/pair`, `DELETE /devices/:id` |
| Sessions | `GET/POST /sessions`, `PATCH /sessions/:id` |
| User configuration | `GET/PUT /allowlist`, `GET/POST /schedules`, `PATCH/DELETE /schedules/:id`, `GET /insights` |
| Administration | `GET/PATCH /admin/users`, `GET/POST/DELETE /admin/presets`, `GET /admin/insights` |
|Health | `GET /health`, `GET /api/v1/health` (public, returns status, uptime and database state) |

## Requirement status

The Windows agent, pairing, localhost live status, consent flow, focus start/end, timed restoration, session storage, protected allow-list, analytics, user settings, and administration flows are implemented. macOS has the same `FocusController` boundary but no native implementation yet. Schedules are persisted and evaluated while the server runs; unattended automatic focus start remains intentionally unavailable until an authenticated local relay is added, so an offline agent is never remotely or silently controlled.

## Windows focus behavior

After the user has confirmed a session, the agent uses a PowerShell/User32 call to minimize visible windows whose title does not match the browser, agent, system-critical applications, or user allow-list. It saves the handles it minimized and restores them on manual end, expiry, the tray escape action, or agent exit. It does not terminate processes or operate invisibly.

Before starting focus, confirm the browser and Focus Mode Agent are visibly available. The red **End focus and restore normal use** action in the agent window and its tray menu is the emergency exit. A focus session requires explicit confirmation and should be tested with a short duration before relying on it for regular work.

## Deployment

Deploy `client` to Vercel/Netlify and `server` to Render/Railway, setting `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL`. Package the agent on Windows with `npm run build -w agent`. The production app needs HTTPS API hosting, MongoDB Atlas and the authenticated local-agent pairing relay described in `SPEC.md`.

## Known limitations

Schedules are stored and evaluated safely, but a remote server cannot directly wake a local agent; a relay is needed for automatic execution. macOS has the controller boundary but no native focus action yet. These constraints are intentionally disclosed rather than simulated as complete.
