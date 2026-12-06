import * as componentsCore from '@livekit/components-core';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import type * as livekitClient from 'livekit-client';
import { createLocalTracks } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MediaDeviceMenu, PreJoin } from '#/components/index.ts';

vi.mock('livekit-client', async (importOriginal) => {
	const actual = await importOriginal<typeof livekitClient>();

	return { ...actual, createLocalTracks: vi.fn() };
});

function mountPreJoin(): VueWrapper {
	return mount(PreJoin, {
		props: {
			persistUserChoices: false,
			defaults: { username: 'ada', audioDeviceId: 'mic-a', videoDeviceId: 'cam-a' },
		},
	});
}

/** The user selects a device in the menu of its kind. */
function selectDevice(wrapper: VueWrapper, kind: MediaDeviceKind, deviceId: string): void {
	const menu = wrapper.findAllComponents(MediaDeviceMenu).find((candidate) => {
		return candidate.props('kind') === kind;
	});

	menu?.vm.$emit('activeDeviceChange', kind, deviceId);
}

async function clickCamera(wrapper: VueWrapper): Promise<void> {
	await wrapper.get('[data-lk-source="camera"]').trigger('click');
	await flushPromises();
}

describe('PreJoin: the devices of its preview tracks', () => {
	beforeEach(() => {
		localStorage.clear();
		// The test browser has no media devices to list.
		vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		vi.mocked(createLocalTracks).mockReset().mockResolvedValue([]);
	});

	it('starts the preview on the devices of the defaults', async () => {
		mountPreJoin();
		await flushPromises();

		expect(createLocalTracks).toHaveBeenCalledExactlyOnceWith({
			audio: { deviceId: 'mic-a' },
			video: { deviceId: 'cam-a', processor: undefined },
		});
	});

	it('makes no new tracks for a device that the user selects', async () => {
		const wrapper = mountPreJoin();
		await flushPromises();

		selectDevice(wrapper, 'audioinput', 'mic-b');
		selectDevice(wrapper, 'videoinput', 'cam-b');
		await flushPromises();

		expect(createLocalTracks).toHaveBeenCalledOnce();
	});

	it('keeps the microphone that the user selected when the camera is turned off', async () => {
		const wrapper = mountPreJoin();
		await flushPromises();
		selectDevice(wrapper, 'audioinput', 'mic-b');
		await flushPromises();

		await clickCamera(wrapper);

		expect(createLocalTracks).toHaveBeenLastCalledWith({
			audio: { deviceId: 'mic-b' },
			video: false,
		});
	});

	it('turns the camera on again with the camera that the user selected', async () => {
		const wrapper = mountPreJoin();
		await flushPromises();
		selectDevice(wrapper, 'videoinput', 'cam-b');
		await flushPromises();

		await clickCamera(wrapper);
		await clickCamera(wrapper);

		expect(createLocalTracks).toHaveBeenCalledTimes(3);
		expect(createLocalTracks).toHaveBeenLastCalledWith({
			audio: { deviceId: 'mic-a' },
			video: { deviceId: 'cam-b', processor: undefined },
		});
	});

	it('uses a device that the user selects in the same tick as the camera is turned off', async () => {
		const wrapper = mountPreJoin();
		await flushPromises();

		selectDevice(wrapper, 'audioinput', 'mic-b');
		await clickCamera(wrapper);

		expect(createLocalTracks).toHaveBeenLastCalledWith({
			audio: { deviceId: 'mic-b' },
			video: false,
		});
	});

	it('submits the devices that the user selected', async () => {
		const wrapper = mountPreJoin();
		await flushPromises();
		selectDevice(wrapper, 'audioinput', 'mic-b');
		selectDevice(wrapper, 'videoinput', 'cam-b');

		await wrapper.get('form').trigger('submit');

		expect(wrapper.emitted('submit')?.[0]?.[0]).toMatchObject({
			audioDeviceId: 'mic-b',
			videoDeviceId: 'cam-b',
		});
	});
});
