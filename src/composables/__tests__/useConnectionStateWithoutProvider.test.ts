import type { UseConnectionState } from '@/composables/useConnectionState';
import { useConnectionState } from '@/composables/useConnectionState';
import { useProvideRoomContext } from '@/context/room.context';
import { mount } from '@vue/test-utils';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';

describe('useConnectionState without a connection state provider', () => {
  it('follows the room instead of throwing', async () => {
    const room = new Room();
    let result: UseConnectionState | undefined;

    const Child = defineComponent({
      setup() {
        result = useConnectionState();
        return () => null;
      },
    });
    const wrapper = mount(
      defineComponent({
        setup() {
          useProvideRoomContext(room);
          return () => h(Child);
        },
      }),
    );

    expect(result!.isDisconnected.value).toBe(true);
    room.emit(RoomEvent.ConnectionStateChanged, ConnectionState.Connected);
    await nextTick();
    expect(result!.connectionState.value).toBe(ConnectionState.Connected);
    expect(result!.isConnected.value).toBe(true);
    wrapper.unmount();
  });
});
