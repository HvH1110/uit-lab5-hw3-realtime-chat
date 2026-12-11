import {
  createContext,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { ChatMessageDto, RoomId } from '@lab5-hw3/shared';

export interface ChatState {
  activeRoom: RoomId;
  messages: ChatMessageDto[];
  drawerOpen: boolean;
}

export type ChatAction =
  | { type: 'SET_ROOM'; roomId: RoomId }
  | { type: 'SET_MESSAGES'; messages: ChatMessageDto[] }
  | { type: 'APPEND_MESSAGE'; payload: ChatMessageDto }
  | { type: 'TOGGLE_DRAWER' }
  | { type: 'CLOSE_DRAWER' };

const initialState: ChatState = {
  activeRoom: 'community-appeal-hub',
  messages: [],
  drawerOpen: false,
};

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'SET_ROOM':
      return {
        ...state,
        activeRoom: action.roomId,
        messages: [],
        drawerOpen: false,
      };
    case 'SET_MESSAGES':
      return { ...state, messages: action.messages };
    case 'APPEND_MESSAGE':
      if (state.messages.some((m) => m._id === action.payload._id)) {
        return state;
      }
      return {
        ...state,
        messages: [...state.messages, action.payload],
      };
    case 'TOGGLE_DRAWER':
      return { ...state, drawerOpen: !state.drawerOpen };
    case 'CLOSE_DRAWER':
      return { ...state, drawerOpen: false };
    default:
      return state;
  }
}

const ChatStateContext = createContext<ChatState | null>(null);
const ChatDispatchContext = createContext<Dispatch<ChatAction> | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  return (
    <ChatStateContext.Provider value={state}>
      <ChatDispatchContext.Provider value={dispatch}>
        {children}
      </ChatDispatchContext.Provider>
    </ChatStateContext.Provider>
  );
}

export function useChatState(): ChatState {
  const ctx = useContext(ChatStateContext);
  if (!ctx) throw new Error('useChatState must be used inside ChatProvider');
  return ctx;
}

export function useChatDispatch(): Dispatch<ChatAction> {
  const ctx = useContext(ChatDispatchContext);
  if (!ctx) throw new Error('useChatDispatch must be used inside ChatProvider');
  return ctx;
}
