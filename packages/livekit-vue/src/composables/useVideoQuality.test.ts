import * as componentsCore from '@livekit/components-core';
import {
	RemoteParticipant,
	Room,
	RoomEvent,
	Track,
	VideoPresets,
	VideoQuality,
	RemoteVideoTrack,
	type LocalTrackPublication,
	type RemoteTrackPublication,
} from 'livekit-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';

import {
	RECEIVE_QUALITY,
	SEND_RESOLUTION,
	useVideoQuality,
	type UseVideoQuality,
} from './useVideoQuality.ts';

interface FakePublication {
	readonly source: Track.Source;
	readonly isSubscribed: boolean;
	readonly setVideoQuality: ReturnType<typeof vi.fn>;
}

function publication(source: Track.Source, isSubscribed = true): FakePublication {
	return { source, isSubscribed, setVideoQuality: vi.fn() };
}

function remoteParticipant(): RemoteParticipant {
	return new RemoteParticipant(
		// @ts-expect-error The signal client is not used by these tests.
		undefined,
		'PA_remote',
		'remote',
	);
}

function remoteTrack(): RemoteVideoTrack {
	const track: unknown = Object.create(RemoteVideoTrack.prototype);

	if (!(track instanceof RemoteVideoTrack)) {
		throw new TypeError('Expected a remote video track');
	}

	return track;
}

function withRemote(room: Room, publications: readonly FakePublication[]): void {
	const participant = remoteParticipant();

	for (const [index, item] of publications.entries()) {
		participant.videoTrackPublications.set(
			`TR_${index}`,
			item as unknown as RemoteTrackPublication,
		);
	}

	room.remoteParticipants.set('remote', participant);
}

/** A room whose camera is published and off. */
function mutedCamera(room: Room): {
	readonly publication: LocalTrackPublication;
	readonly restartTrack: ReturnType<typeof vi.fn>;
	readonly track: { isMuted: boolean };
} {
	const restartTrack = vi.fn().mockResolvedValue(undefined);
	const track = {
		isMuted: true,
		getDeviceId: vi.fn().mockResolvedValue('cam'),
		restartTrack,
	};
	const cameraPublication = {
		source: Track.Source.Camera,
		videoTrack: track,
	} as unknown as LocalTrackPublication;

	vi.spyOn(room.localParticipant, 'getTrackPublication').mockReturnValue(cameraPublication);

	return { publication: cameraPublication, restartTrack, track };
}

const scopes: ReturnType<typeof effectScope>[] = [];

function inScope(room: Room): UseVideoQuality {
	const scope = effectScope();
	scopes.push(scope);

	return scope.run(() => useVideoQuality({ room }))!;
}

function stopScopes(): void {
	for (const scope of scopes.splice(0)) {
		scope.stop();
	}
}

afterEach(() => {
	stopScopes();
	vi.restoreAllMocks();
});

describe('useVideoQuality', () => {
	it('starts at auto', () => {
		const quality = inScope(new Room());

		expect(quality.receiveQuality.value).toBe(RECEIVE_QUALITY.AUTO);
		expect(quality.sendResolution.value).toBe(SEND_RESOLUTION.AUTO);
	});

	it.each([
		[RECEIVE_QUALITY.AUTO, VideoQuality.HIGH],
		[RECEIVE_QUALITY.HIGH, VideoQuality.HIGH],
		[RECEIVE_QUALITY.MEDIUM, VideoQuality.MEDIUM],
		[RECEIVE_QUALITY.LOW, VideoQuality.LOW],
	])('limits the cameras for the receive quality %s', (receive, layer) => {
		const room = new Room();
		const camera = publication(Track.Source.Camera);
		withRemote(room, [camera]);

		inScope(room).setReceiveQuality(receive);

		expect(camera.setVideoQuality).toHaveBeenCalledExactlyOnceWith(layer);
	});

	it('applies the receive quality to subscribed remote cameras', () => {
		const room = new Room();
		const camera = publication(Track.Source.Camera);
		const screen = publication(Track.Source.ScreenShare);
		const unsubscribed = publication(Track.Source.Camera, false);
		withRemote(room, [camera, screen, unsubscribed]);

		inScope(room).setReceiveQuality(RECEIVE_QUALITY.LOW);

		expect(camera.setVideoQuality).toHaveBeenCalledWith(VideoQuality.LOW);
		expect(screen.setVideoQuality).not.toHaveBeenCalled();
		expect(unsubscribed.setVideoQuality).not.toHaveBeenCalled();
	});

	it('shares the receive quality across callers of one room', () => {
		const room = new Room();
		inScope(room).setReceiveQuality(RECEIVE_QUALITY.MEDIUM);

		expect(inScope(room).receiveQuality.value).toBe(RECEIVE_QUALITY.MEDIUM);
	});

	it('applies the receive quality to cameras subscribed later', () => {
		const room = new Room();
		const on = vi.spyOn(room, 'on');
		inScope(room).setReceiveQuality(RECEIVE_QUALITY.MEDIUM);
		const camera = publication(Track.Source.Camera);
		const onSubscribed = on.mock.lastCall?.[1] as
			| ((track: RemoteVideoTrack, pub: FakePublication, participant: RemoteParticipant) => void)
			| undefined;

		onSubscribed?.(remoteTrack(), camera, remoteParticipant());

		expect(on).toHaveBeenLastCalledWith(RoomEvent.TrackSubscribed, onSubscribed);
		expect(camera.setVideoQuality).toHaveBeenCalledWith(VideoQuality.MEDIUM);
	});

	it('keeps the receive quality after its scope stops', () => {
		const room = new Room();
		const on = vi.spyOn(room, 'on');
		inScope(room).setReceiveQuality(RECEIVE_QUALITY.LOW);
		const onSubscribed = on.mock.lastCall?.[1] as
			| ((track: RemoteVideoTrack, pub: FakePublication) => void)
			| undefined;
		stopScopes();
		const camera = publication(Track.Source.Camera);

		onSubscribed?.(remoteTrack(), camera);

		expect(room.listeners(RoomEvent.TrackSubscribed)).toContain(onSubscribed);
		expect(camera.setVideoQuality).toHaveBeenCalledExactlyOnceWith(VideoQuality.LOW);
	});

	it('listens once per room', () => {
		const room = new Room();
		const before = room.listenerCount(RoomEvent.TrackSubscribed);
		inScope(room);
		inScope(room);

		expect(room.listenerCount(RoomEvent.TrackSubscribed)).toBe(before + 1);
	});

	it('restarts the local camera at the chosen resolution', async () => {
		const room = new Room();
		const restartTrack = vi.fn().mockResolvedValue(undefined);
		vi.spyOn(room.localParticipant, 'getTrackPublication').mockReturnValue({
			videoTrack: { isMuted: false, getDeviceId: vi.fn().mockResolvedValue('cam'), restartTrack },
		} as unknown as LocalTrackPublication);
		const quality = inScope(room);

		await quality.setSendResolution(SEND_RESOLUTION.SD);

		expect(quality.sendResolution.value).toBe(SEND_RESOLUTION.SD);
		expect(room.options.videoCaptureDefaults?.resolution).toEqual(VideoPresets.h360.resolution);
		expect(restartTrack).toHaveBeenCalledWith(
			expect.objectContaining({ deviceId: 'cam', resolution: VideoPresets.h360.resolution }),
		);
	});

	it('restores the resolution of the room on auto', async () => {
		const room = new Room({ videoCaptureDefaults: { resolution: VideoPresets.h540.resolution } });
		const restartTrack = vi.fn().mockResolvedValue(undefined);
		vi.spyOn(room.localParticipant, 'getTrackPublication').mockReturnValue({
			videoTrack: { isMuted: false, getDeviceId: vi.fn().mockResolvedValue('cam'), restartTrack },
		} as unknown as LocalTrackPublication);

		await inScope(room).setSendResolution(SEND_RESOLUTION.SD);
		const later = inScope(room);
		await later.setSendResolution(SEND_RESOLUTION.AUTO);

		expect(later.sendResolution.value).toBe(SEND_RESOLUTION.AUTO);
		expect(room.options.videoCaptureDefaults?.resolution).toEqual(VideoPresets.h540.resolution);
		expect(restartTrack).toHaveBeenLastCalledWith(
			expect.objectContaining({ deviceId: 'cam', resolution: VideoPresets.h540.resolution }),
		);
	});

	it('only stores the resolution when the room has no camera yet', async () => {
		const room = new Room();
		const quality = inScope(room);

		await quality.setSendResolution(SEND_RESOLUTION.FULL_HD);

		expect(quality.sendResolution.value).toBe(SEND_RESOLUTION.FULL_HD);
		expect(room.options.videoCaptureDefaults?.resolution).toEqual(VideoPresets.h1080.resolution);
	});

	describe('with a camera that is off', () => {
		it('does not turn the camera on for a new resolution', async () => {
			const room = new Room();
			const { restartTrack } = mutedCamera(room);

			await inScope(room).setSendResolution(SEND_RESOLUTION.FULL_HD);

			expect(restartTrack).not.toHaveBeenCalled();
		});

		it('gives the camera the resolution when it comes back', async () => {
			const room = new Room();
			const { publication: camera, restartTrack, track } = mutedCamera(room);

			await inScope(room).setSendResolution(SEND_RESOLUTION.FULL_HD);
			track.isMuted = false;
			room.emit(RoomEvent.TrackUnmuted, camera, room.localParticipant);

			await vi.waitFor(() => {
				expect(restartTrack).toHaveBeenCalledExactlyOnceWith(
					expect.objectContaining({ deviceId: 'cam', resolution: VideoPresets.h1080.resolution }),
				);
			});

			// Only once: the camera has the resolution now.
			room.emit(RoomEvent.TrackUnmuted, camera, room.localParticipant);
			await Promise.resolve();

			expect(restartTrack).toHaveBeenCalledOnce();
		});

		it('leaves a camera that comes back with the resolution that it had', async () => {
			const room = new Room();
			const { publication: camera, restartTrack } = mutedCamera(room);

			inScope(room);
			room.emit(RoomEvent.TrackUnmuted, camera, room.localParticipant);
			await Promise.resolve();

			expect(restartTrack).not.toHaveBeenCalled();
		});

		it('ignores the microphone and the tracks of other participants that come back', async () => {
			const room = new Room();
			const { publication: camera, restartTrack } = mutedCamera(room);
			const microphone = { source: Track.Source.Microphone } as unknown as LocalTrackPublication;

			await inScope(room).setSendResolution(SEND_RESOLUTION.FULL_HD);
			room.emit(RoomEvent.TrackUnmuted, microphone, room.localParticipant);
			room.emit(RoomEvent.TrackUnmuted, camera, remoteParticipant());
			await Promise.resolve();

			expect(restartTrack).not.toHaveBeenCalled();
		});

		it('logs when the camera does not take the resolution', async () => {
			const warn = vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
			const room = new Room();
			const { publication: camera, restartTrack } = mutedCamera(room);

			restartTrack.mockRejectedValue(new Error('overconstrained'));
			await inScope(room).setSendResolution(SEND_RESOLUTION.FULL_HD);
			room.emit(RoomEvent.TrackUnmuted, camera, room.localParticipant);

			await vi.waitFor(() => {
				expect(warn).toHaveBeenCalledWith(
					'Failed to apply the send resolution:',
					expect.any(Error),
				);
			});
		});
	});
});
