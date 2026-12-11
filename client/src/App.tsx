import { memo, useId, useState, type FormEvent } from 'react';
import { CHAT_ROOMS, SendMessageSchema, type RoomId } from '@lab5-hw3/shared';
import {
  ChatProvider,
  useChatDispatch,
  useChatState,
} from './context/ChatProvider';
import { useRealtimeRoom } from './hooks/useRealtimeRoom';
import {
  signInWithGoogleModular,
  signOutModular,
  type FirebaseAuthUser,
} from './lib/firebase';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3006';

const RoomSidebar = memo(function RoomSidebar({
  activeRoom,
  drawerOpen,
}: {
  activeRoom: RoomId;
  drawerOpen: boolean;
}) {
  const dispatch = useChatDispatch();

  return (
    <aside
      id="rooms-drawer"
      className="chat-drawer"
      aria-label="Chat rooms"
      aria-expanded={drawerOpen}
    >
      <h2>Active Rooms</h2>
      <ul className="room-list">
        {CHAT_ROOMS.map((room) => (
          <li key={room.id}>
            <button
              type="button"
              className="room-btn"
              aria-pressed={activeRoom === room.id}
              onClick={() => dispatch({ type: 'SET_ROOM', roomId: room.id })}
            >
              <strong>{room.name}</strong>
              <span className="room-sub">{room.subtitle}</span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
});

function ChatWorkspace() {
  const { activeRoom, messages, drawerOpen } = useChatState();
  const dispatch = useChatDispatch();
  useRealtimeRoom(activeRoom);

  const inputId = useId();
  const [text, setText] = useState('');
  const [authUser, setAuthUser] = useState<FirebaseAuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentRoomMeta =
    CHAT_ROOMS.find((r) => r.id === activeRoom) ?? CHAT_ROOMS[0];

  const handleSignIn = async () => {
    setError(null);
    try {
      const user = await signInWithGoogleModular();
      setAuthUser(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    }
  };

  const handleSignOut = async () => {
    await signOutModular();
    setAuthUser(null);
  };

  const handleSend = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const parsed = SendMessageSchema.safeParse({
      text,
      senderName: authUser?.displayName ?? 'Guest Viewer',
      role: authUser ? 'moderator' : 'community',
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid message');
      return;
    }

    if (!authUser) {
      setError('Sign in with Google OAuth (Firebase v10+) to post verified messages.');
      return;
    }

    try {
      const token = await authUser.getIdToken();
      const res = await fetch(`${API_BASE}/api/v2/rooms/${activeRoom}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(parsed.data),
      });

      if (res.ok) {
        const saved = await res.json();
        dispatch({ type: 'APPEND_MESSAGE', payload: saved });
        setText('');
        return;
      }

      if (res.status === 401) {
        setError('HTTP 401 Unauthorized: invalid Firebase Bearer token');
        return;
      }
      setError(`Message delivery failed (${res.status})`);
    } catch {
      // Offline demo fallback append
      dispatch({
        type: 'APPEND_MESSAGE',
        payload: {
          _id: `local-${Date.now()}`,
          roomId: activeRoom,
          senderUid: authUser.uid,
          senderName: parsed.data.senderName,
          role: parsed.data.role,
          text: parsed.data.text,
          createdAt: new Date().toISOString(),
        },
      });
      setText('');
    }
  };

  return (
    <div className="chat-workspace-container">
      <header className="chat-topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="drawer-toggle"
            aria-controls="rooms-drawer"
            aria-expanded={drawerOpen}
            aria-label="Toggle rooms drawer"
            onClick={() => dispatch({ type: 'TOGGLE_DRAWER' })}
          >
            Rooms
          </button>
          <div>
            <h1>{currentRoomMeta.name}</h1>
            <p className="room-desc">{currentRoomMeta.subtitle}</p>
          </div>
        </div>

        <div className="auth-controls">
          {authUser ? (
            <>
              <span className="user-badge">{authUser.displayName}</span>
              <button type="button" className="secondary-btn" onClick={handleSignOut}>
                Sign Out
              </button>
            </>
          ) : (
            <button type="button" className="primary-btn" onClick={handleSignIn}>
              Sign In with Google
            </button>
          )}
        </div>
      </header>

      <div className="chat-body">
        <RoomSidebar activeRoom={activeRoom} drawerOpen={drawerOpen} />

        <main className="chat-main">
          <section
            className="message-feed"
            aria-label="Room messages"
            aria-live="polite"
          >
            {messages.length === 0 ? (
              <p className="empty-msg">
                Connected to <code>room-{activeRoom}</code>. No messages yet.
              </p>
            ) : (
              messages.map((msg) => (
                <article key={msg._id} className="chat-bubble">
                  <header className="bubble-meta">
                    <strong>{msg.senderName}</strong>
                    <span className="role-pill">{msg.role}</span>
                    <time dateTime={msg.createdAt}>
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </time>
                  </header>
                  <p>{msg.text}</p>
                </article>
              ))
            )}
          </section>

          <form className="composer" onSubmit={handleSend} noValidate>
            <label htmlFor={inputId} className="sr-only">
              Message text
            </label>
            <input
              id={inputId}
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message ${currentRoomMeta.name}…`}
            />
            <button type="submit" className="chat-send-btn primary-btn">
              Send
            </button>
          </form>

          {error && (
            <p className="chat-error" role="alert">
              {error}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ChatProvider>
      <ChatWorkspace />
    </ChatProvider>
  );
}
