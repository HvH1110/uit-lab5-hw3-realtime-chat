# Lab 5 Homework 3 — AI Failure Audit

## Part A — Legacy Lab 5 & Slide-Code Review (Slides 13–14, 21, 26–29, 32)

### HW3-A1 — The Reactive Loop WebSocket Leak (`useEffect(..., [messages])`) (Slide 29 #01)
- **Prompt / Context:** Subscribing to Pusher room events in React chat client.
- **Faulty Output:** `useEffect(() => { const p = new Pusher(...); ... }, [messages]);`
- **Root Cause:** Including `messages` in the dependency array destroys and re-opens a new WebSocket connection on every incoming message, causing connection storms and duplicate listeners.
- **Verified Fix:** Restrict dependency array strictly to `[roomId, dispatch]` (and stable `createClient`), dispatch `APPEND_MESSAGE` with `_id` deduplication, and call `channel.unbind_all()`, `pusher.unsubscribe()`, `pusher.disconnect()` in cleanup. Verified with a 25-message stress test asserting exactly 1 socket connection.

### HW3-A2 — Deprecated Firebase v8 Namespaces & Exposed Pusher Key (Slide 29 #02)
- **Prompt / Context:** Initializing Firebase Google OAuth and Pusher client.
- **Faulty Output:** `firebase.initializeApp(...)`, `firebase.auth().signInWithPopup(...)`, and hardcoded live Pusher key.
- **Root Cause:** Legacy v8 SDK is deprecated and non-tree-shakeable; hardcoded client keys violate secret-isolation rules.
- **Verified Fix:** Modular `firebase/app` + `firebase/auth` (`initializeApp`, `getAuth`, `GoogleAuthProvider`, `signInWithPopup`) reading strictly from `import.meta.env.VITE_*`.

### HW3-A3 — Unauthenticated chat POST & unrecovered Change Stream errors
- **Prompt / Context:** Writing Express 5 chat endpoints and MongoDB Change Stream broadcaster.
- **Faulty Output:** Accepting `POST /messages` without token verification and attaching `changeStream.on('change')` with no `error` listener.
- **Root Cause:** Unauthenticated writes expose MongoDB to spam/spoofing; unhandled Change Stream `error` events crash the Node process on transient replica-set stepdowns.
- **Verified Fix:** Added `verifyFirebaseToken` middleware (`401` on missing/invalid Bearer token) and `changeStream.on('error', reconnectChangeStream)` recovery handler.

## Part B — Implementation & Verification Failures

### HW3-B1 — Clean-run audit summary
- All 5 quality gates (`tsc --noEmit` across 3 workspaces, `eslint .`, `vitest run` 7/7 including real MongoDB 8.2, Change Stream recovery, and 25-message single-WebSocket stress test, `audit:deprecations`, and `vite build`) passed on the first run with 0 errors and 0 warnings.
