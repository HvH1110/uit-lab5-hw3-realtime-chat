# Lab 5 Homework 3 — Task Decomposition (Multi-Room Real-Time Chat & Production Deploy)

**Source:** `Lab 5/Lab 5 Web.pdf`, Slides 13–14, 17, 21, 25–26, 29, 32

## 1. Task Analysis
| Requirement | Source | Implementation | Verified By |
|---|---|---|---|
| Dual Rooms (`community-appeal-hub` & `hen-ho-nhung-khong-yeu`) | Slides 21, 32 | Room switcher updating `activeRoom` in pure `chatReducer`, scoped channels `room-${roomId}` | Component & API tests |
| Leak-free `useRealtimeRoom` (1 WebSocket across 20+ messages) | Slides 3, 13, 21, 26 | `useEffect(..., [roomId, dispatch])` NEVER depends on `[messages]`; cleanup calls `unbind_all`, `unsubscribe`, `disconnect` | 25-message stress test asserting `clientCreateCount === 1` |
| Split Context (`ChatStateContext` + `ChatDispatchContext`) | Slides 7, 22, 28 | Dispatch-only controls (`RoomSwitcher`, `DrawerToggle`) do not re-render when new messages append | Render-count isolation test |
| Scoped MongoDB Change Streams + reconnect recovery | Slides 14, 21, 27 | `attachMessageChangeStream(model, pusher)` watches `operationType: 'insert'`, broadcasts full `_id` to `room-${doc.roomId}`, handles `error` via `reconnectChangeStream` | Change stream unit + error-recovery test |
| Firebase v10+ Modular Auth + Express 5 `verifyFirebaseToken` | Slides 13, 21, 26, 32 | Client modular `firebase/app` + `firebase/auth` (`GoogleAuthProvider`, `signInWithPopup`, `VITE_*` env); Express 5 middleware returns `401` on missing/invalid Bearer token | Supertest `401` / `201` + real MongoDB 8.2 tests |
| CSS `@container` 600px adaptive drawer + WCAG 2.2 AA | Slides 21, 32 | `.chat-workspace-container` (`container-type: inline-size; container-name: chatWorkspace;`), `@container chatWorkspace (max-width: 600px)`, `aria-expanded`, `>= 44x44px`, `#161F30`/`#F8FAFC` contrast (`>= 4.5:1`), `aria-live="polite"` | CSS contract test + Chrome Playwright a11y audit |
