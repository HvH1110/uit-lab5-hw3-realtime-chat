import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { memo } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessageDto } from '@lab5-hw3/shared';
import {
  ChatProvider,
  useChatDispatch,
  useChatState,
} from '../context/ChatProvider';
import {
  useRealtimeRoom,
  type PusherClientLike,
} from '../hooks/useRealtimeRoom';
import App from '../App';

function createTrackedPusherFactory() {
  let createCount = 0;
  let activeHandler: ((data: unknown) => void) | null = null;
  const unbindAll = vi.fn();
  const unsubscribe = vi.fn();
  const disconnect = vi.fn();

  const createClient = (): PusherClientLike => {
    createCount += 1;
    const channel = {
      bind: vi.fn((event: string, cb: (data: unknown) => void) => {
        if (event === 'chat-message') activeHandler = cb;
      }),
      unbind_all: unbindAll,
    };
    return {
      subscribe: vi.fn(() => channel),
      unsubscribe,
      disconnect,
    };
  };

  return {
    createClient,
    getCreateCount: () => createCount,
    emitMessage: (msg: ChatMessageDto) => activeHandler?.(msg),
    unbindAll,
    unsubscribe,
    disconnect,
  };
}

describe('Lab 5 HW3 — Single-WebSocket Stress Test, Split Context & @container Drawer', () => {
  it('maintains exactly 1 WebSocket connection across 25 incoming messages and isolates dispatch-only renders', () => {
    const tracker = createTrackedPusherFactory();
    let dispatchControlRenders = 0;

    const DispatchOnlyControl = memo(function DispatchOnlyControl() {
      dispatchControlRenders += 1;
      const dispatch = useChatDispatch();
      return (
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_DRAWER' })}
        >
          Toggle Drawer
        </button>
      );
    });

    function MessageCounter() {
      const { activeRoom, messages } = useChatState();
      useRealtimeRoom(activeRoom, tracker.createClient);
      return <span data-testid="count">{messages.length}</span>;
    }

    const { unmount } = render(
      <ChatProvider>
        <DispatchOnlyControl />
        <MessageCounter />
      </ChatProvider>
    );

    expect(tracker.getCreateCount()).toBe(1);
    const rendersBeforeBurst = dispatchControlRenders;

    act(() => {
      for (let i = 1; i <= 25; i += 1) {
        tracker.emitMessage({
          _id: `msg-${i}`,
          roomId: 'community-appeal-hub',
          senderUid: 'uid-1',
          senderName: 'Analyst',
          role: 'community',
          text: `Live frame update #${i}`,
          createdAt: new Date(1_765_440_000_000 + i * 1000).toISOString(),
        });
      }
      // Duplicate _id should not add a 26th entry
      tracker.emitMessage({
        _id: 'msg-25',
        roomId: 'community-appeal-hub',
        senderUid: 'uid-1',
        senderName: 'Analyst',
        role: 'community',
        text: 'Live frame update #25',
        createdAt: new Date(1_765_440_025_000).toISOString(),
      });
    });

    expect(screen.getByTestId('count')).toHaveTextContent('25');
    expect(tracker.getCreateCount()).toBe(1);
    expect(dispatchControlRenders).toBe(rendersBeforeBurst);

    unmount();
    expect(tracker.unbindAll).toHaveBeenCalledTimes(1);
    expect(tracker.unsubscribe).toHaveBeenCalledWith('room-community-appeal-hub');
    expect(tracker.disconnect).toHaveBeenCalledTimes(1);
  });

  it('switches between both rooms and toggles aria-expanded on the adaptive drawer', async () => {
    const user = userEvent.setup();
    render(<App />);

    const drawerBtn = screen.getByRole('button', { name: /rooms drawer/i });
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(drawerBtn);
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'true');

    await user.click(
      screen.getByRole('button', { name: /Hen Ho Nhung Khong Yeu/i })
    );
    expect(
      screen.getByRole('heading', { name: /Hen Ho Nhung Khong Yeu/i })
    ).toBeInTheDocument();
  });

  it('verifies CSS @container 600px drawer, WCAG touch targets, bubble contrast & Firebase v10+ modular imports', () => {
    const css = readFileSync(
      join(process.cwd(), 'src', 'styles', 'ChatWorkspace.css'),
      'utf8'
    );
    expect(css).toMatch(/container-type:\s*inline-size/);
    expect(css).toMatch(/container-name:\s*chatWorkspace/);
    expect(css).toMatch(/@container\s+chatWorkspace\s*\(\s*max-width:\s*600px\s*\)/);
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/#161F30/i);
    expect(css).toMatch(/#F8FAFC/i);

    const fb = readFileSync(join(process.cwd(), 'src', 'lib', 'firebase.ts'), 'utf8');
    expect(fb).toMatch(/from ['"]firebase\/app['"]/);
    expect(fb).toMatch(/from ['"]firebase\/auth['"]/);
    expect(fb).toMatch(/GoogleAuthProvider/);
    expect(fb).toMatch(/signInWithPopup/);
  });
});
