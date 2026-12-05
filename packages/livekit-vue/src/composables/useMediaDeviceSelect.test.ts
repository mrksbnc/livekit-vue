import * as componentsCore from '@livekit/components-core';
import { flushPromises } from '@vue/test-utils';
import { Room, RoomEvent, type LocalVideoTrack } from 'livekit-client';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive, shallowRef } from 'vue';

import {
	useMediaDeviceSelect,
	type UseMediaDeviceSelectProps,
} from '#/composables/useMediaDeviceSelect.ts';
import * as roomContext from '#/context/room.context.ts';

import { runInScope, stopScopes } from '../../test/scope.ts';

vi.mock('#/context/room.context.ts');
vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return {
		...actual,
		createMediaDeviceObserver: vi.fn(),
		setupDeviceSelector: vi.fn(actual.setupDeviceSelector),
	};
});

function device(deviceId: string, kind: MediaDeviceKind = 'audioinput'): MediaDeviceInfo {
	return { deviceId, kind, label: deviceId, groupId: 'group' } as MediaDeviceInfo;
}

/**
 * Gives the browser of the test its media devices. Make the rooms of a test before this: a room
 * that finds the media devices lists them too, on each change.
 */
function stubMediaDevices(enumerateDevices: () => Promise<MediaDeviceInfo[]>): EventTarget {
	const mediaDevices = Object.assign(new EventTarget(), { enumerateDevices });

	Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: mediaDevices });

	return mediaDevices;
}

describe('useMediaDeviceSelect', () => {
	let deviceLists: Subject<MediaDeviceInfo[]>;

	beforeEach(() => {
		deviceLists = new Subject<MediaDeviceInfo[]>();
		vi.mocked(componentsCore.createMediaDeviceObserver).mockReturnValue(deviceLists);
		vi.mocked(roomContext.useMaybeRoomContext).mockReturnValue(undefined);
	});

	afterEach(() => {
		stopScopes();
		Reflect.deleteProperty(navigator, 'mediaDevices');
		vi.restoreAllMocks();
	});

	it('starts with the active device of the room', () => {
		const room = new Room();
		vi.spyOn(room, 'getActiveDevice').mockReturnValue('mic-2');

		const { result } = runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room }));

		expect(room.getActiveDevice).toHaveBeenCalledWith('audioinput');
		expect(result.activeDeviceId.value).toBe('mic-2');
		expect(result.devices.value).toEqual([]);
	});

	it('starts with the default device in a room that has no active device', () => {
		const { result } = runInScope(() => {
			return useMediaDeviceSelect({ kind: 'videoinput', room: new Room() });
		});

		expect(result.activeDeviceId.value).toBe('default');
	});

	it('uses the room of the context, and the room of its prop over that one', () => {
		const inContext = new Room();
		const inProp = new Room();
		vi.spyOn(inContext, 'getActiveDevice').mockReturnValue('context-device');
		vi.spyOn(inProp, 'getActiveDevice').mockReturnValue('prop-device');
		vi.mocked(roomContext.useMaybeRoomContext).mockReturnValue(shallowRef(inContext));

		const fromContext = runInScope(() => useMediaDeviceSelect({ kind: 'audioinput' }));
		const fromProp = runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room: inProp }));

		expect(fromContext.result.activeDeviceId.value).toBe('context-device');
		expect(fromProp.result.activeDeviceId.value).toBe('prop-device');
	});

	it('works without a room', () => {
		const { result } = runInScope(() => useMediaDeviceSelect({ kind: 'audiooutput' }));

		expect(result.activeDeviceId.value).toBe('default');
	});

	it('lists the devices that the browser reports, each time', () => {
		const { result } = runInScope(() => {
			return useMediaDeviceSelect({ kind: 'audioinput', room: new Room() });
		});

		deviceLists.next([device('mic-1'), device('mic-2')]);
		expect(result.devices.value.map((item) => item.deviceId)).toEqual(['mic-1', 'mic-2']);

		deviceLists.next([]);
		expect(result.devices.value).toEqual([]);
	});

	it('asks for the permission only on request', () => {
		runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room: new Room() }));
		runInScope(() => {
			return useMediaDeviceSelect({
				kind: 'videoinput',
				room: new Room(),
				requestPermissions: true,
			});
		});

		expect(componentsCore.createMediaDeviceObserver).toHaveBeenNthCalledWith(
			1,
			'audioinput',
			expect.any(Function),
			undefined,
		);
		expect(componentsCore.createMediaDeviceObserver).toHaveBeenNthCalledWith(
			2,
			'videoinput',
			expect.any(Function),
			true,
		);
	});

	it('passes an error of the device list to onError', () => {
		const onError = vi.fn();
		const failure = new Error('NotAllowedError');
		runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room: new Room(), onError }));

		const report = vi.mocked(componentsCore.createMediaDeviceObserver).mock.calls[0]?.[1];
		report?.(failure);

		expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
	});

	it('takes an error of the device list without onError', () => {
		runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room: new Room() }));

		const report = vi.mocked(componentsCore.createMediaDeviceObserver).mock.calls[0]?.[1];

		expect(() => report?.(new Error('NotAllowedError'))).not.toThrow();
	});

	it('logs a failure of the device observer, and keeps its list', () => {
		const logError = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		const failure = new Error('observer failed');
		const { result } = runInScope(() => {
			return useMediaDeviceSelect({ kind: 'audioinput', room: new Room() });
		});

		deviceLists.next([device('mic-1')]);
		deviceLists.error(failure);

		expect(logError).toHaveBeenCalledWith('Error in media device observer:', failure);
		expect(result.devices.value.map((item) => item.deviceId)).toEqual(['mic-1']);
	});

	it('follows the active device of its kind', () => {
		const room = new Room();
		const { result } = runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room }));

		room.emit(RoomEvent.ActiveDeviceChanged, 'audioinput', 'mic-2');
		expect(result.activeDeviceId.value).toBe('mic-2');

		room.emit(RoomEvent.ActiveDeviceChanged, 'videoinput', 'cam-1');
		room.emit(RoomEvent.ActiveDeviceChanged, 'audiooutput', 'speaker-1');
		expect(result.activeDeviceId.value).toBe('mic-2');
	});

	it('keeps the active device when the room reports an empty id', () => {
		const room = new Room();
		const { result } = runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room }));

		room.emit(RoomEvent.ActiveDeviceChanged, 'audioinput', 'mic-2');
		room.emit(RoomEvent.ActiveDeviceChanged, 'audioinput', '');

		expect(result.activeDeviceId.value).toBe('mic-2');
	});

	it('logs a failure of the active device observer, and keeps its device', () => {
		const logError = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		const activeDevices = new Subject<string>();
		const failure = new Error('observer failed');
		vi.mocked(componentsCore.setupDeviceSelector).mockReturnValueOnce({
			className: 'lk-media-device-select',
			activeDeviceObservable: activeDevices,
			setActiveMediaDevice: vi.fn(),
		});
		const { result } = runInScope(() => {
			return useMediaDeviceSelect({ kind: 'audioinput', room: new Room() });
		});

		activeDevices.next('mic-2');
		activeDevices.error(failure);

		expect(logError).toHaveBeenCalledWith('Error in media device observer:', failure);
		expect(result.activeDeviceId.value).toBe('mic-2');
	});

	it('switches the device of the room', async () => {
		const room = new Room();
		const switchActiveDevice = vi.spyOn(room, 'switchActiveDevice').mockResolvedValue(true);
		const { result } = runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room }));

		await result.setActiveMediaDevice('mic-2');
		expect(switchActiveDevice).toHaveBeenLastCalledWith('audioinput', 'mic-2', undefined);

		await result.setActiveMediaDevice('mic-3', { exact: true });
		expect(switchActiveDevice).toHaveBeenLastCalledWith('audioinput', 'mic-3', true);
	});

	it('rejects when the room can not switch the device', async () => {
		const room = new Room();
		vi.spyOn(room, 'switchActiveDevice').mockRejectedValue(new Error('OverconstrainedError'));
		const { result } = runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room }));

		await expect(result.setActiveMediaDevice('gone')).rejects.toThrow('OverconstrainedError');
		expect(result.activeDeviceId.value).toBe('default');
	});

	it('switches the device of its track, and leaves the room alone', async () => {
		const room = new Room();
		const switchActiveDevice = vi.spyOn(room, 'switchActiveDevice').mockResolvedValue(true);
		const setDeviceId = vi.fn(() => Promise.resolve(true));
		const track = {
			setDeviceId,
			getDeviceId: () => Promise.resolve('cam-2'),
			mediaStreamTrack: { label: 'Camera 2' },
		} as unknown as LocalVideoTrack;
		const { result } = runInScope(() => {
			return useMediaDeviceSelect({ kind: 'videoinput', room, track });
		});

		await result.setActiveMediaDevice('cam-2');
		expect(setDeviceId).toHaveBeenLastCalledWith('cam-2');

		await result.setActiveMediaDevice('cam-3', { exact: true });
		expect(setDeviceId).toHaveBeenLastCalledWith({ exact: 'cam-3' });
		expect(switchActiveDevice).not.toHaveBeenCalled();
	});

	it('follows the room that its prop changes to', async () => {
		const first = new Room();
		const second = new Room();
		const switchFirst = vi.spyOn(first, 'switchActiveDevice').mockResolvedValue(true);
		const switchSecond = vi.spyOn(second, 'switchActiveDevice').mockResolvedValue(true);
		const props = reactive<{ -readonly [K in keyof UseMediaDeviceSelectProps]: unknown }>({
			kind: 'audioinput',
			room: first,
		}) as UseMediaDeviceSelectProps & { room: Room };
		const { result } = runInScope(() => useMediaDeviceSelect(props));

		props.room = second;
		await flushPromises();
		first.emit(RoomEvent.ActiveDeviceChanged, 'audioinput', 'of-first');
		expect(result.activeDeviceId.value).toBe('default');

		second.emit(RoomEvent.ActiveDeviceChanged, 'audioinput', 'of-second');
		expect(result.activeDeviceId.value).toBe('of-second');

		await result.setActiveMediaDevice('mic-2');
		expect(switchSecond).toHaveBeenCalledWith('audioinput', 'mic-2', undefined);
		expect(switchFirst).not.toHaveBeenCalled();
	});

	it('lists the devices of the browser again when they change', async () => {
		const room = new Room();
		const enumerateDevices = vi.fn(() => Promise.resolve<MediaDeviceInfo[]>([]));
		const mediaDevices = stubMediaDevices(enumerateDevices);
		const onError = vi.fn();
		runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room, onError }));

		expect(enumerateDevices).not.toHaveBeenCalled();

		mediaDevices.dispatchEvent(new Event('devicechange'));
		await flushPromises();

		expect(enumerateDevices).toHaveBeenCalledOnce();
		expect(onError).not.toHaveBeenCalled();
	});

	it('passes the error to onError when the devices can not be listed after a change', async () => {
		const room = new Room();
		const failure = new Error('NotReadableError');
		const mediaDevices = stubMediaDevices(() => Promise.reject(failure));
		const onError = vi.fn();
		runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room, onError }));

		mediaDevices.dispatchEvent(new Event('devicechange'));
		await flushPromises();

		expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
	});

	it('makes an error of a rejection that is none', async () => {
		const room = new Room();
		// A browser can reject with a value that is no error.
		// oxlint-disable-next-line prefer-promise-reject-errors
		const mediaDevices = stubMediaDevices(() => Promise.reject('denied'));
		const onError = vi.fn();
		runInScope(() => useMediaDeviceSelect({ kind: 'audioinput', room, onError }));

		mediaDevices.dispatchEvent(new Event('devicechange'));
		await flushPromises();

		expect(onError).toHaveBeenCalledOnce();
		expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error);
		expect(onError.mock.calls[0]?.[0]).toHaveProperty('message', 'denied');
	});

	it('stops listening when its scope ends', async () => {
		const room = new Room();
		const enumerateDevices = vi.fn(() => Promise.resolve<MediaDeviceInfo[]>([]));
		const mediaDevices = stubMediaDevices(enumerateDevices);
		const { result, scope } = runInScope(() => {
			return useMediaDeviceSelect({ kind: 'audioinput', room });
		});
		deviceLists.next([device('mic-1')]);

		scope.stop();
		deviceLists.next([device('mic-1'), device('mic-2')]);
		room.emit(RoomEvent.ActiveDeviceChanged, 'audioinput', 'mic-2');
		mediaDevices.dispatchEvent(new Event('devicechange'));
		await flushPromises();

		expect(deviceLists.observed).toBe(false);
		expect(result.devices.value.map((item) => item.deviceId)).toEqual(['mic-1']);
		expect(result.activeDeviceId.value).toBe('default');
		expect(enumerateDevices).not.toHaveBeenCalled();
	});
});
