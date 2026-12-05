import { Track } from 'livekit-client';
import { describe, expect, it } from 'vitest';

import * as library from './index.ts';

describe('the package entry', () => {
	it('re-exports the logging and track helpers of components-core', () => {
		expect(typeof library.setLogLevel).toBe('function');
		expect(typeof library.setLogExtension).toBe('function');
		expect(
			library.isTrackReference({
				participant: undefined,
				source: Track.Source.Camera,
			}),
		).toBe(false);
	});

	it('exports the components, composables and contexts', () => {
		expect(library.LiveKitRoom).toBeDefined();
		expect(library.VideoConference).toBeDefined();
		expect(typeof library.useTracks).toBe('function');
		expect(typeof library.useProvideRoomContext).toBe('function');
	});
});
