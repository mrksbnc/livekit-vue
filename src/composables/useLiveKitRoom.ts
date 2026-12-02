import { useMaybeRoomContext } from '@/context/room.context';
import type { LiveKitRoomProps } from '@/types/livekit_room.types';
import { roomOptionsStringifyReplacer } from '@/utils/room.utils';
import { DisconnectReason, MediaDeviceFailure, Room, RoomEvent } from 'livekit-client';
import {
  getCurrentInstance,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
  watchEffect,
  type Ref,
  type ShallowRef,
} from 'vue';

export enum ConnectionState {
  Disconnected = 'disconnected',
  Connecting = 'connecting',
  Connected = 'connected',
  Failed = 'failed',
}

export type UseLiveKitRoom = {
  room: ShallowRef<Room | undefined>;
  connectionState: Ref<ConnectionState>;
};

/**
 * Creates or reuses a room, and connects it while `connect` is true and both `serverUrl` and
 * `token` are set.
 *
 * The props are read inside effects, so passing the reactive props of a component keeps the room
 * in step with them: the room connects once a token arrives and disconnects when `connect` turns
 * false. A room passed in `room`, or provided by `useProvideRoomContext`, is used instead of a new
 * one; `options` then has no effect.
 */
export function useLiveKitRoom(props: LiveKitRoomProps): UseLiveKitRoom {
  const contextRoom = useMaybeRoomContext();

  const connectionState = ref<ConnectionState>(ConnectionState.Disconnected);
  const room = shallowRef<Room | undefined>(undefined);
  const shouldConnect = ref<boolean>(false);

  watch(
    () => [props.room, JSON.stringify(props.options ?? {}, roomOptionsStringifyReplacer)],
    () => {
      room.value = props.room ?? contextRoom?.value ?? new Room(props.options);
    },
    { immediate: true },
  );

  if (props.options && (props.room || contextRoom?.value)) {
    console.warn(
      'useLiveKitRoom: options are ignored for a room created outside. Set them when you create the room.',
    );
  }

  function setupEventHandlers(r: Room): () => void {
    const onSignalConnected = (): void => {
      const localP = r.localParticipant;
      if (!localP) return;

      const audio = props.audio ?? false;
      const video = props.video ?? false;
      const screen = props.screen ?? false;

      Promise.all([
        localP.setMicrophoneEnabled(!!audio, typeof audio !== 'boolean' ? audio : undefined),
        localP.setCameraEnabled(!!video, typeof video !== 'boolean' ? video : undefined),
        localP.setScreenShareEnabled(!!screen, typeof screen !== 'boolean' ? screen : undefined),
      ]).catch((e: unknown) => {
        console.warn(e);
        props.onError?.(e as Error);
      });
    };

    const handleMediaDeviceError = (e: Error): void => {
      props.onMediaDeviceFailure?.(MediaDeviceFailure.getFailure(e));
    };

    const handleEncryptionError = (e: Error): void => {
      props.onEncryptionError?.(e);
    };

    const handleDisconnected = (reason?: DisconnectReason): void => {
      connectionState.value = ConnectionState.Disconnected;
      props.onDisconnected?.(reason);
    };

    const handleConnected = (): void => {
      connectionState.value = ConnectionState.Connected;
      props.onConnected?.();
    };

    r.on(RoomEvent.SignalConnected, onSignalConnected)
      .on(RoomEvent.MediaDevicesError, handleMediaDeviceError)
      .on(RoomEvent.EncryptionError, handleEncryptionError)
      .on(RoomEvent.Disconnected, handleDisconnected)
      .on(RoomEvent.Connected, handleConnected);

    return (): void => {
      r.off(RoomEvent.SignalConnected, onSignalConnected)
        .off(RoomEvent.MediaDevicesError, handleMediaDeviceError)
        .off(RoomEvent.EncryptionError, handleEncryptionError)
        .off(RoomEvent.Disconnected, handleDisconnected)
        .off(RoomEvent.Connected, handleConnected);
    };
  }

  watchEffect((onCleanup) => {
    if (!room.value) {
      return;
    }

    onCleanup(setupEventHandlers(room.value));
  });

  watchEffect((onCleanup) => {
    const currentRoom = room.value;
    if (!currentRoom) {
      return;
    }

    const effectState = { canceled: false };
    const connect = props.connect ?? true;
    const token = props.token;
    const serverUrl = props.serverUrl;
    const connectOptions = props.connectOptions;

    if (props.simulateParticipants) {
      currentRoom.simulateParticipants({
        participants: { count: props.simulateParticipants },
        publish: { audio: true, useRealTracks: true },
      });
      return;
    }

    if (!connect) {
      shouldConnect.value = false;
      currentRoom
        .disconnect()
        .catch(() => undefined)
        .finally(() => {
          if (!effectState.canceled) {
            connectionState.value = ConnectionState.Disconnected;
          }
        });
      onCleanup(() => {
        effectState.canceled = true;
      });
      return;
    }

    if (!token) {
      // The token often arrives later; the effect runs again then.
      connectionState.value = ConnectionState.Disconnected;
      return;
    }

    if (!serverUrl) {
      connectionState.value = ConnectionState.Failed;
      props.onError?.(new Error('no livekit url provided'));
      return;
    }

    shouldConnect.value = true;
    connectionState.value = ConnectionState.Connecting;

    currentRoom.connect(serverUrl, token, connectOptions).then(
      () => {
        if (!effectState.canceled && shouldConnect.value) {
          connectionState.value = ConnectionState.Connected;
        }
      },
      (e: unknown) => {
        if (!effectState.canceled && shouldConnect.value) {
          console.warn('Connection error:', e);
          connectionState.value = ConnectionState.Failed;
          props.onError?.(e as Error);
        }
      },
    );

    onCleanup(() => {
      effectState.canceled = true;
      if (shouldConnect.value) {
        shouldConnect.value = false;
        currentRoom.disconnect().catch(() => undefined);
      }
    });
  });

  if (getCurrentInstance()) {
    onBeforeUnmount(() => {
      room.value?.disconnect().catch((e) => {
        console.warn('Error during disconnection:', e);
      });
    });
  }

  return { room, connectionState };
}
