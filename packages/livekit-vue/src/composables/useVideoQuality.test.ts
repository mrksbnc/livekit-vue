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

	it('only stores the resolution when the camera is off', async () => {
		const room = new Room();
		const quality = inScope(room);

		await quality.setSendResolution(SEND_RESOLUTION.FULL_HD);

		expect(quality.sendResolution.value).toBe(SEND_RESOLUTION.FULL_HD);
		expect(room.options.videoCaptureDefaults?.resolution).toEqual(VideoPresets.h1080.resolution);
	});
});
