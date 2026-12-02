import { useEvents } from '@/composables/useEvents';
import { useSequentialRoomConnectDisconnect } from '@/composables/useSequentialRoomConnectDisconnect';
import { useTranscriptions } from '@/composables/useTranscriptions';
import { TypedEmitter } from '@/internal';
import type { TextStreamData } from '@livekit/components-core';
import * as componentsCore from '@livekit/components-core';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';
import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';

vi.mock('@livekit/components-core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@livekit/components-core')>();
  return { ...actual, setupTextStream: vi.fn() };
});

function connectedRoom(): Room {
  const room = new Room();
  Object.defineProperty(room, 'state', { value: ConnectionState.Connected, configurable: true });
  return room;
}

function stream(identity: string, trackSid: string, text: string): TextStreamData {
  return {
    text,
    participantInfo: { identity },
    streamInfo: {
      id: `${identity}-${text}`,
      topic: 'lk.transcription',
      timestamp: 0,
      attributes: { 'lk.transcribed_track_id': trackSid },
    },
  } as unknown as TextStreamData;
}

describe('TypedEmitter', () => {
  it('calls a once listener a single time', () => {
    const emitter = new TypedEmitter<{ ping: (n: number) => void }>();
    const listener = vi.fn();
    emitter.once('ping', listener);
    expect(emitter.emit('ping', 1)).toBe(true);
    expect(emitter.emit('ping', 2)).toBe(false);
    expect(listener).toHaveBeenCalledExactlyOnceWith(1);
  });
});

describe('useEvents', () => {
  it('listens on the emitter under internal and stops with the scope', () => {
    const emitter = new TypedEmitter<{ ping: (n: number) => void }>();
    const handler = vi.fn();
    const scope = effectScope();
    scope.run(() => useEvents({ internal: { emitter } }, 'ping', handler));

    emitter.emit('ping', 1);
    scope.stop();
    emitter.emit('ping', 2);
    expect(handler).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('moves to a new emitter when the target changes', async () => {
    const first = new TypedEmitter<{ ping: () => void }>();
    const second = new TypedEmitter<{ ping: () => void }>();
    const target = shallowRef<TypedEmitter<{ ping: () => void }> | null>(first);
    const handler = vi.fn();
    effectScope().run(() => useEvents(target, 'ping', handler));

    target.value = second;
    await nextTick();
    first.emit('ping');
    second.emit('ping');
    expect(handler).toHaveBeenCalledOnce();
  });
});

describe('useTranscriptions', () => {
  it('filters the transcriptions by participant and track', async () => {
    const subject = new BehaviorSubject<TextStreamData[]>([
      stream('agent', 'TR_a', 'hello'),
      stream('user', 'TR_u', 'hi'),
      stream('agent', 'TR_b', 'again'),
    ]);
    vi.mocked(componentsCore.setupTextStream).mockReturnValue(subject);
    const room = connectedRoom();

    const scope = effectScope();
    const result = scope.run(() => ({
      all: useTranscriptions({ room }).transcriptions,
      agent: useTranscriptions({ room, participantIdentities: ['agent'] }).transcriptions,
      track: useTranscriptions({ room, trackSids: () => ['TR_b'] }).transcriptions,
    }))!;
    await nextTick();

    expect(result.all.value.map((s) => s.text)).toEqual(['hello', 'hi', 'again']);
    expect(result.agent.value.map((s) => s.text)).toEqual(['hello', 'again']);
    expect(result.track.value.map((s) => s.text)).toEqual(['again']);
    scope.stop();
  });
});

describe('useSequentialRoomConnectDisconnect', () => {
  it('runs the calls in the order they were made', async () => {
    const room = new Room();
    const order: string[] = [];
    let finishConnect: (() => void) | undefined;
    vi.spyOn(room, 'connect').mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishConnect = () => {
            order.push('connect');
            resolve();
          };
        }),
    );
    vi.spyOn(room, 'disconnect').mockImplementation(async () => {
      order.push('disconnect');
    });

    const { connect, disconnect } = effectScope().run(() =>
      useSequentialRoomConnectDisconnect(room),
    )!;
    const connected = connect('wss://example.test', 'token');
    const disconnected = disconnect();
    await vi.waitFor(() => expect(finishConnect).toBeDefined());
    expect(order).toEqual([]);

    finishConnect!();
    await Promise.all([connected, disconnected]);
    expect(order).toEqual(['connect', 'disconnect']);
  });

  it('rejects without a room', async () => {
    const { connect } = effectScope().run(() => useSequentialRoomConnectDisconnect(undefined))!;
    await expect(connect('wss://example.test', 'token')).rejects.toThrow('room is not set');
  });
});

describe('useEvents typing', () => {
  it('types the handler from a room event', () => {
    const room = new Room();
    const handler = vi.fn((state: ConnectionState) => state);
    const scope = effectScope();
    scope.run(() => useEvents(room, RoomEvent.ConnectionStateChanged, handler));
    room.emit(RoomEvent.ConnectionStateChanged, ConnectionState.Connecting);
    expect(handler).toHaveBeenCalledWith(ConnectionState.Connecting);
    scope.stop();
  });
});
