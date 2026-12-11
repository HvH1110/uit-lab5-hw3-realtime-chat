# AGENTS.md — Lab 5 Homework 3 (`uit-lab5-hw3-realtime-chat`)

## Approved Stack
- Frontend: React 19 (`createRoot`), TypeScript strict mode, Split Context (`AppStateContext` / `AppDispatchContext`) + pure `useReducer`, leak-free `useRealtimeRoom` (`pusher-js`), Firebase v10+ Modular SDK, CSS `@container` 600px drawer
- Backend: Express 5 (`verifyFirebaseToken` Bearer guard returning `401`), Mongoose 8 (`Message` schema + MongoDB Change Stream watcher with reconnect recovery)

## Mandatory Verification Pipeline
1. `npm run typecheck` — 0 errors
2. `npm run lint` — 0 errors
3. `npm test` — all unit, 25-message single-WebSocket stress test, Change Stream & real MongoDB 8.2 tests pass
4. `npm run audit:deprecations` — 0 banned API violations
5. `npm run build` — clean production bundle

## Strictly Forbidden Patterns
- DO NOT put `[messages]` in `useRealtimeRoom`'s `useEffect` dependency array — restrict strictly to `[roomId, dispatch]`
- DO NOT omit `channel.unbind_all()`, `pusher.unsubscribe()`, `pusher.disconnect()` on unmount
- DO NOT use Firebase v8 `firebase/compat` or `firebase.auth()`
- DO NOT commit `.env` or hardcode Firebase/Pusher/MongoDB secrets
