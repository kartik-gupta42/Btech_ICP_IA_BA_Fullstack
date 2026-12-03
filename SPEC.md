# PS-14 Focus Mode - Implementation Specification

## Scope delivered

P0: JWT signup/login/logout, protected and role-aware React routes, MongoDB models, device pairing records, a local WebSocket Electron agent, session start/end/history, fixed/custom timers, consent modal, protected allow-list, visible focus status, tray escape hatch, and Windows focus restoration.

P1: schedules are persisted and evaluated by server cron (they are only actionable while the agent is running), analytics with daily data, completion rate and streak, and disconnect-aware UI state. macOS is isolated behind the same `FocusController` interface and documented as a follow-up implementation.

## Safety model

The browser has no OS control. It opens `ws://127.0.0.1:4545` only. The Electron agent has a visible status window and tray menu, generates the pairing code, and accepts `enterFocus` only after pairing. On Windows it minimizes currently visible, non-allow-listed windows after explicit consent and stores handles only for the windows it minimized. `exitFocus`, expiry, the tray action, and app quit restore those handles. It does not kill processes, install persistence, expose a network listener, or control a remote machine.

## System boundaries

```text
React dashboard -- REST/JWT --> Express API --> MongoDB
       |                                  |
       +-- localhost WebSocket --> visible Electron agent --> user's Windows UI
```

## API

All endpoints are under `/api/v1`, use JSON and return `{ success, data }` or `{ success:false, error }`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`; `GET/PATCH /auth/me`, `PATCH /auth/password` |
| Devices | `GET /devices`, `POST /devices/pair`, `DELETE /devices/:id` |
| Sessions | `GET/POST /sessions`, `PATCH /sessions/:id` |
| Config | `GET/PUT /allowlist`, `GET/POST /schedules`, `PATCH/DELETE /schedules/:id` |
| Analytics | `GET /insights` |
| Admin | `GET/PATCH /admin/users`, `GET/POST/DELETE /admin/presets`, `GET /admin/insights` |

## Known limitations

- The dashboard-to-agent protocol is local and the present pairing confirmation is performed by both the dashboard and visibly running agent; production would add a signed per-device proof, expiry and server-side pairing-token verification.
- Server cron records due schedules; a production deployment needs an authenticated local agent relay to safely start an agent-held schedule.
- Windows behavior is tested conceptually as visible-window minimize/restore. macOS uses the same interface but needs an AppleScript implementation before being called complete.
