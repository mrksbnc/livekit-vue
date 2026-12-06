import { flushPromises } from '@vue/test-utils';
import {
	ParticipantEvent,
	Room,
	Track,
	type AudioCaptureOptions,
	type LocalTrackPublication,
} from 'livekit-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { useTrackToggle } from '#/composables/useTrackToggle.ts';
import * as roomContext from '#/context/room.context.ts';

import { runInScope, stopScopes } from '../../test/scope.ts';

vi.mock('#/context/room.context.ts');

function inRoom(room: Room): void {
	vi.mocked(roomContext.useMaybeRoomContext).mockReturnValue(shallowRef(room));
}

describe('useTrackToggle', () => {
	afterEach(() => {
		stopScopes();
		vi.restoreAllMocks();
	});

	it('follows the publication of its source', () => {
		const room = new Room();
		const publication = { source: Track.Source.Microphone } as unknown as LocalTrackPublication;
		const getTrackPublication = vi
			.spyOn(room.localParticipant, 'getTrackPublication')
			.mockReturnValue(undefined);
		inRoom(room);
		const { result } = runInScope(() => useTrackToggle({ source: Track.Source.Microphone }));

		expect(result.track.value).toBeUndefined();

		getTrackPublication.mockReturnValue(publication);
		room.localParticipant.emit(ParticipantEvent.LocalTrackPublished, publication);
		expect(result.track.value).toBe(publication);

		getTrackPublication.mockReturnValue(undefined);
		room.localParticipant.emit(ParticipantEvent.LocalTrackUnpublished, publication);
		expect(result.track.value).toBeUndefined();
	});

	it('toggles with the room it has at the time of the call', async () => {
		const first = new Room();
		const second = new Room();
		const current = shallowRef<Room>(first);
		const setFirst = vi
			.spyOn(first.localParticipant, 'setCameraEnabled')
			.mockResolvedValue(undefined);
		const setSecond = vi
			.spyOn(second.localParticipant, 'setCameraEnabled')
			.mockResolvedValue(undefined);
		vi.mocked(roomContext.useMaybeRoomContext).mockReturnValue(current);
		const { result } = runInScope(() => useTrackToggle({ source: Track.Source.Camera }));

		current.value = second;
		await result.toggle?.(true);

		expect(setFirst).not.toHaveBeenCalled();
		expect(setSecond).toHaveBeenCalledWith(true, undefined, undefined);
	});

	it('sets the initial state once, and not again for new capture options', async () => {
		const room = new Room();
		const setMicrophone = vi
			.spyOn(room.localParticipant, 'setMicrophoneEnabled')
			.mockResolvedValue(undefined);
		const options = shallowRef<AudioCaptureOptions>({ deviceId: 'mic-a' });
		inRoom(room);
		const { result } = runInScope(() =>
			useTrackToggle({
				source: Track.Source.Microphone,
				initialState: true,
				get captureOptions() {
					return options.value;
				},
			}),
		);
		await flushPromises();
		expect(setMicrophone).toHaveBeenCalledExactlyOnceWith(true, { deviceId: 'mic-a' }, undefined);

		options.value = { deviceId: 'mic-b' };
		await flushPromises();

		expect(setMicrophone).toHaveBeenCalledOnce();

		await result.toggle?.(false);

		expect(setMicrophone).toHaveBeenLastCalledWith(false, { deviceId: 'mic-b' }, undefined);
	});

	it('does not set the initial state on a room that replaces the first one', async () => {
		const first = new Room();
		const second = new Room();
		const current = shallowRef<Room>(first);
		const setFirst = vi
			.spyOn(first.localParticipant, 'setCameraEnabled')
			.mockResolvedValue(undefined);
		const setSecond = vi
			.spyOn(second.localParticipant, 'setCameraEnabled')
			.mockResolvedValue(undefined);
		vi.mocked(roomContext.useMaybeRoomContext).mockReturnValue(current);
		runInScope(() => useTrackToggle({ source: Track.Source.Camera, initialState: true }));
		await flushPromises();

		current.value = second;
		await flushPromises();

		expect(setFirst).toHaveBeenCalledOnce();
		expect(setSecond).not.toHaveBeenCalled();
	});
});
