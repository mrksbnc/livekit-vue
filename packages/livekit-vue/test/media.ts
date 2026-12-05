import { vi } from 'vitest';

type FakeTrackKind = 'audio' | 'video';

/** The part of a `MediaStreamTrack` that the client uses before it publishes the track. */
export class FakeMediaStreamTrack extends EventTarget {
	public readonly id = 'fake-track';
	public readonly label = 'Fake device';
	public readonly kind: FakeTrackKind;
	public enabled = true;
	public muted = false;
	public readyState: MediaStreamTrackState = 'live';

	public constructor(kind: FakeTrackKind) {
		super();
		this.kind = kind;
	}

	public stop(): void {
		this.readyState = 'ended';
	}

	public getSettings(): MediaTrackSettings {
		return { deviceId: 'default', width: 640, height: 480 };
	}

	public getConstraints(): MediaTrackConstraints {
		return {};
	}

	public applyConstraints(): Promise<void> {
		return Promise.resolve();
	}
}

/** The part of a `MediaStream` that the client uses for the tracks of a capture. */
export class FakeMediaStream {
	private readonly tracks: FakeMediaStreamTrack[];

	public constructor(tracks: FakeMediaStreamTrack[] = []) {
		this.tracks = [...tracks];
	}

	public getTracks(): FakeMediaStreamTrack[] {
		return this.tracks;
	}

	public getAudioTracks(): FakeMediaStreamTrack[] {
		return this.tracks.filter((track) => {
			return track.kind === 'audio';
		});
	}

	public getVideoTracks(): FakeMediaStreamTrack[] {
		return this.tracks.filter((track) => {
			return track.kind === 'video';
		});
	}
}

function enumerateDevices(): Promise<MediaDeviceInfo[]> {
	return Promise.resolve([]);
}

/**
 * Gives the browser a microphone and a camera that capture fake tracks. Each capture waits for
 * `ready`. The list has the tracks that the browser gave, in order.
 *
 * A test that calls this removes it again with `removeUserMedia`.
 */
export function stubUserMedia(ready: Promise<void> = Promise.resolve()): FakeMediaStreamTrack[] {
	const captured: FakeMediaStreamTrack[] = [];

	async function getUserMedia(constraints: MediaStreamConstraints): Promise<FakeMediaStream> {
		await ready;

		const wantsAudio = constraints.audio !== undefined && constraints.audio !== false;
		const track = new FakeMediaStreamTrack(wantsAudio ? 'audio' : 'video');

		captured.push(track);

		return new FakeMediaStream([track]);
	}

	vi.stubGlobal('MediaStream', FakeMediaStream);
	vi.stubGlobal('MediaStreamTrack', FakeMediaStreamTrack);
	Object.defineProperty(navigator, 'mediaDevices', {
		configurable: true,
		value: Object.assign(new EventTarget(), { getUserMedia, enumerateDevices }),
	});

	return captured;
}

export function removeUserMedia(): void {
	Reflect.deleteProperty(navigator, 'mediaDevices');
	vi.unstubAllGlobals();
}
