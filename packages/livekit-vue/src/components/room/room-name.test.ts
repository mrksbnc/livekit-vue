import { mount } from '@vue/test-utils';
import type { Room } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import RoomName from '#/components/room/RoomName.vue';
import { useRoomInfo, type RoomInfo } from '#/composables/useRoomInfo.ts';

vi.mock('#/composables/useRoomInfo.ts', () => ({ useRoomInfo: vi.fn() }));

describe('RoomName', () => {
	const info = ref<RoomInfo>({ name: 'standup', metadata: undefined });

	beforeEach(() => {
		info.value = { name: 'standup', metadata: undefined };
		vi.mocked(useRoomInfo).mockReturnValue({ info });
	});

	it('renders the name of the room', () => {
		const span = mount(RoomName).get('span');

		expect(span.text()).toBe('standup');
		expect(span.classes()).toContain('lk-room-name');
	});

	it('reads the info of the room it receives', () => {
		const room = { name: 'standup' } as unknown as Room;

		mount(RoomName, { props: { room } });

		expect(useRoomInfo).toHaveBeenCalledWith({ room });
	});

	it('renders the slot before the name by default, or after it', () => {
		const before = mount(RoomName, { slots: { default: () => 'Room: ' } });
		const after = mount(RoomName, {
			props: { childrenPosition: 'after' },
			slots: { default: () => ' (live)' },
		});

		expect(before.text()).toBe('Room: standup');
		expect(after.text()).toBe('standup (live)');
	});

	it('follows a new name', async () => {
		const wrapper = mount(RoomName);

		info.value = { name: 'retro', metadata: undefined };
		await wrapper.vm.$nextTick();

		expect(wrapper.text()).toBe('retro');
	});

	it('renders without its class when unstyled', () => {
		expect(
			mount(RoomName, { props: { unstyled: true } })
				.get('span')
				.classes(),
		).not.toContain('lk-room-name');
	});
});
