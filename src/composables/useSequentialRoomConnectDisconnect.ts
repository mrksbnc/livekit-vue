import { log } from '@livekit/components-core';
import { Mutex, type Room } from 'livekit-client';
import { toValue, watch, type MaybeRefOrGetter } from 'vue';

const CONNECT_DISCONNECT_WARNING_THRESHOLD_QUANTITY = 2;
const CONNECT_DISCONNECT_WARNING_THRESHOLD_MS = 400;

const ROOM_CHANGE_WARNING_THRESHOLD_QUANTITY = 3;
const ROOM_CHANGE_WARNING_THRESHOLD_MS = 1000;

type ConnectArgs = Parameters<Room['connect']>;
type DisconnectArgs = Parameters<Room['disconnect']>;

type QueueItem =
  | {
      type: 'connect';
      room: Room;
      args: ConnectArgs;
      resolve: (value: void) => void;
      reject: (error: unknown) => void;
    }
  | {
      type: 'disconnect';
      room: Room;
      args: DisconnectArgs;
      resolve: (value: void) => void;
      reject: (error: unknown) => void;
    };

export type UseSequentialRoomConnectDisconnect = {
  /** Queues `room.connect`, which runs once every earlier call has settled. */
  connect: (...args: ConnectArgs) => Promise<void>;
  /** Queues `room.disconnect`, which runs once every earlier call has settled. */
  disconnect: (...args: DisconnectArgs) => Promise<void>;
};

/** Drops the times outside the window and returns how many are left. */
function countWithin(times: Date[], now: Date, windowMs: number): number {
  const kept = times.filter((time) => now.getTime() - time.getTime() < windowMs);
  times.splice(0, times.length, ...kept);
  return kept.length;
}

/**
 * Runs a room's connect and disconnect calls one at a time, in the order they were made.
 *
 * A `disconnect` in an unmount hook can still be running when the next mount calls `connect`.
 * Queued through this composable, the second call waits for the first.
 *
 * @example
 * ```ts
 * const { connect, disconnect } = useSequentialRoomConnectDisconnect(room);
 * onMounted(() => connect(serverUrl, token));
 * onBeforeUnmount(() => disconnect());
 * ```
 */
export function useSequentialRoomConnectDisconnect(
  room: MaybeRefOrGetter<Room | undefined>,
): UseSequentialRoomConnectDisconnect {
  let queue: QueueItem[] = [];
  const lock = new Mutex();

  async function processQueue(): Promise<void> {
    const unlock = await lock.lock();
    try {
      // First in, first out: a disconnect queued after a connect runs after it.
      for (let item = queue.shift(); item; item = queue.shift()) {
        try {
          if (item.type === 'connect') await item.room.connect(...item.args);
          else await item.room.disconnect(...item.args);
          item.resolve();
        } catch (error) {
          item.reject(error);
        }
      }
    } finally {
      unlock();
    }
  }

  const roomChangeTimes: Date[] = [];
  watch(
    () => toValue(room),
    () => {
      // Calls queued for the earlier room no longer apply.
      queue = [];
      const now = new Date();
      roomChangeTimes.push(now);
      if (
        countWithin(roomChangeTimes, now, ROOM_CHANGE_WARNING_THRESHOLD_MS) >
        ROOM_CHANGE_WARNING_THRESHOLD_QUANTITY
      ) {
        log.warn(
          `useSequentialRoomConnectDisconnect: the room changed more than ${ROOM_CHANGE_WARNING_THRESHOLD_QUANTITY} times in ${ROOM_CHANGE_WARNING_THRESHOLD_MS}ms.`,
        );
      }
    },
  );

  const enqueueTimes: Date[] = [];
  function enqueue(item: Omit<QueueItem, 'room' | 'resolve' | 'reject'>): Promise<void> {
    const current = toValue(room);
    if (!current) {
      return Promise.reject(new Error(`Called ${item.type}(), but the room is not set`));
    }

    const now = new Date();
    enqueueTimes.push(now);
    if (
      countWithin(enqueueTimes, now, CONNECT_DISCONNECT_WARNING_THRESHOLD_MS) >
      CONNECT_DISCONNECT_WARNING_THRESHOLD_QUANTITY
    ) {
      log.warn(
        `useSequentialRoomConnectDisconnect: more than ${CONNECT_DISCONNECT_WARNING_THRESHOLD_QUANTITY} connects or disconnects in ${CONNECT_DISCONNECT_WARNING_THRESHOLD_MS}ms. A watcher that fires on every change can cause this.`,
      );
    }

    return new Promise<void>((resolve, reject) => {
      queue.push({ ...item, room: current, resolve, reject } as QueueItem);
      void processQueue();
    });
  }

  return {
    connect: (...args) => enqueue({ type: 'connect', args }),
    disconnect: (...args) => enqueue({ type: 'disconnect', args }),
  };
}
