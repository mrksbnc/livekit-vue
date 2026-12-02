import {
  ChatEntry,
  ConnectionStateToast,
  ConnectionStatus,
  formatChatMessageLinks,
  LiveKitRoom,
  ParticipantLoop,
  RoomContextProvider,
  Toast,
  TrackLoop,
} from '@/components';
import { useParticipantContext } from '@/context/participant.context';
import { useRoomContext } from '@/context/room.context';
import { useTrackRefContext } from '@/context/track_reference.context';
import type { ReceivedChatMessage, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { flushPromises, mount } from '@vue/test-utils';
import { Participant, Room, Track } from 'livekit-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';

const RoomProbe = defineComponent({
  setup() {
    const room = useRoomContext();
    return () => h('span', { class: 'probe' }, room.value === undefined ? 'none' : 'room');
  },
});

const ParticipantProbe = defineComponent({
  setup() {
    const participant = useParticipantContext();
    return () => h('span', { class: 'probe' }, participant.value.identity);
  },
});

const TrackRefProbe = defineComponent({
  setup() {
    const trackRef = useTrackRefContext();
    return () => h('span', { class: 'probe' }, trackRef.value.source);
  },
});

function participant(identity: string): Participant {
  return new Participant(`PA_${identity}`, identity);
}

describe('LiveKitRoom', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('provides a passed room and does not connect while connect is false', async () => {
    const room = new Room();
    const connect = vi.spyOn(room, 'connect').mockResolvedValue(undefined);
    vi.spyOn(room, 'disconnect').mockResolvedValue(undefined);

    const wrapper = mount(LiveKitRoom, {
      props: { room, connect: false, token: 't', serverUrl: 'wss://example' },
      slots: { default: () => h(RoomProbe) },
    });
    await flushPromises();

    expect(wrapper.get('.probe').text()).toBe('room');
    expect(wrapper.classes()).toEqual(['lk-root', 'lk-room-container']);
    expect(connect).not.toHaveBeenCalled();
  });

  it('connects once a token prop arrives', async () => {
    const room = new Room();
    const connect = vi.spyOn(room, 'connect').mockResolvedValue(undefined);
    vi.spyOn(room, 'disconnect').mockResolvedValue(undefined);

    const wrapper = mount(LiveKitRoom, { props: { room, serverUrl: 'wss://example' } });
    await flushPromises();
    expect(connect).not.toHaveBeenCalled();

    await wrapper.setProps({ token: 'late' });
    await flushPromises();
    expect(connect).toHaveBeenCalledWith('wss://example', 'late', undefined);
  });

  it('emits an error without a server URL', async () => {
    const room = new Room();
    const wrapper = mount(LiveKitRoom, { props: { room, token: 't' } });
    await flushPromises();
    expect(wrapper.emitted('error')?.[0]?.[0]).toBeInstanceOf(Error);
  });

  it('leaves out the classes when unstyled and sets the size', () => {
    const wrapper = mount(LiveKitRoom, {
      props: { room: new Room(), connect: false, unstyled: true, size: 'lg' },
    });
    expect(wrapper.classes()).toEqual([]);
    expect(wrapper.attributes('data-lk-size')).toBe('lg');
  });
});

describe('loops', () => {
  it('provides each participant to its slot', () => {
    const wrapper = mount(ParticipantLoop, {
      props: { participants: [participant('alice'), participant('bob')] },
      slots: { default: () => h(ParticipantProbe) },
    });
    expect(wrapper.findAll('.probe').map((p) => p.text())).toEqual(['alice', 'bob']);
  });

  it('provides each track reference to its slot', () => {
    const tracks: TrackReferenceOrPlaceholder[] = [
      { participant: participant('alice'), source: Track.Source.Camera },
      { participant: participant('alice'), source: Track.Source.ScreenShare },
    ];
    const wrapper = mount(TrackLoop, {
      props: { tracks },
      slots: { default: () => h(TrackRefProbe) },
    });
    expect(wrapper.findAll('.probe').map((p) => p.text())).toEqual(['camera', 'screen_share']);
  });
});

describe('connection state', () => {
  it('shows the state of the room from the context', () => {
    const wrapper = mount(RoomContextProvider, {
      props: { room: new Room() },
      slots: { default: () => [h(ConnectionStatus), h(ConnectionStateToast)] },
    });
    expect(wrapper.get('.lk-connection-status').text()).toBe('disconnected');
    expect(wrapper.get('.lk-toast').text()).toBe('Disconnected');
  });

  it('renders a toast as a status message', () => {
    const wrapper = mount(Toast, { slots: { default: () => 'Hello' } });
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.text()).toBe('Hello');
  });
});

describe('ChatEntry', () => {
  const entry: ReceivedChatMessage = {
    id: '1',
    timestamp: Date.UTC(2026, 0, 1, 12, 0),
    message: 'see livekit.io',
    from: participant('alice'),
  };

  it('renders the sender and the message', () => {
    const wrapper = mount(ChatEntry, { props: { entry } });
    expect(wrapper.get('.lk-participant-name').text()).toBe('alice');
    expect(wrapper.get('.lk-message-body').text()).toBe('see livekit.io');
    expect(wrapper.attributes('data-lk-message-origin')).toBe('remote');
  });

  it('formats links and hides the meta data on request', () => {
    const wrapper = mount(ChatEntry, {
      props: {
        entry,
        hideName: true,
        hideTimestamp: true,
        messageFormatter: formatChatMessageLinks,
      },
    });
    expect(wrapper.find('.lk-meta-data').exists()).toBe(false);
    const link = wrapper.get('a.lk-chat-link');
    expect(link.attributes('href')).toBe('https://livekit.io');
  });
});
