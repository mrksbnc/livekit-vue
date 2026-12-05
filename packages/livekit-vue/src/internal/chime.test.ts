import { Room } from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAudioOutputState } from '#/composables/useAudioOutput.ts';
import { useChime, type UseChime } from '#/internal/index.ts';

import { runInScope, stopScopes } from '../../test/scope.ts';

function createNode(): Record<string, unknown> {
	return {
		frequency: { value: 0 },
		gain: {
			setValueAtTime: vi.fn(),
			linearRampToValueAtTime: vi.fn(),
			exponentialRampToValueAtTime: vi.fn(),
		},
		connect: vi.fn((target: unknown) => target),
		start: vi.fn(),
		stop: vi.fn(),
	};
}

const contexts: FakeAudioContext[] = [];

class FakeAudioContext {
	public state = 'suspended';
	public readonly currentTime = 1;
	public readonly destination = {};
	public readonly createOscillator = vi.fn(createNode);
	public readonly createGain = vi.fn(createNode);
	public readonly setSinkId = vi.fn(() => Promise.resolve());
	public readonly close = vi.fn(() => Promise.resolve());
	public readonly resume = vi.fn(() => {
		this.state = 'running';

		return Promise.resolve();
	});

	public constructor() {
		contexts.push(this);
	}
}

async function playTwoTicks({ play }: UseChime): Promise<void> {
	play();
	await Promise.resolve();
	await vi.waitFor(() => {
		expect(contexts[0]?.resume).toHaveBeenCalled();
	});
	await Promise.resolve();
}

describe('useChime', () => {
	beforeEach(() => {
		vi.stubGlobal('AudioContext', FakeAudioContext);
	});

	afterEach(() => {
		stopScopes();
		contexts.length = 0;
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('plays two notes, and creates the context only once', async () => {
		const room = new Room();
		const { result } = runInScope(() => useChime(() => room));

		expect(contexts).toHaveLength(0);

		await playTwoTicks(result);

		expect(contexts[0]!.createOscillator).toHaveBeenCalledTimes(2);

		result.play();
		await vi.waitFor(() => {
			expect(contexts[0]!.createOscillator).toHaveBeenCalledTimes(4);
		});

		expect(contexts).toHaveLength(1);
	});

	it('plays on the speaker of the call', async () => {
		const room = new Room();
		const { result } = runInScope(() => useChime(() => room));

		vi.spyOn(room, 'getActiveDevice').mockReturnValue('headset');
		await playTwoTicks(result);

		expect(contexts[0]!.setSinkId).toHaveBeenCalledWith('headset');
	});

	it('plays on the default speaker', async () => {
		const room = new Room();
		const { result } = runInScope(() => useChime(() => room));

		vi.spyOn(room, 'getActiveDevice').mockReturnValue('default');
		await playTwoTicks(result);

		expect(contexts[0]!.setSinkId).toHaveBeenCalledWith('');
	});

	it('is silent while the audio of the call is muted', () => {
		const room = new Room();
		const { result } = runInScope(() => useChime(() => room));

		getAudioOutputState(room).value = false;
		result.play();

		expect(contexts).toHaveLength(0);
	});

	it('does not play late when the browser holds the sound back', async () => {
		const room = new Room();
		const { result } = runInScope(() => useChime(() => room));
		const now = vi.spyOn(performance, 'now').mockReturnValue(0);

		result.play();
		now.mockReturnValue(501);
		await vi.waitFor(() => {
			expect(contexts[0]!.resume).toHaveBeenCalled();
		});
		await Promise.resolve();

		expect(contexts[0]!.createOscillator).not.toHaveBeenCalled();
	});

	it('does nothing in a browser without Web Audio', () => {
		vi.stubGlobal('AudioContext', undefined);

		const room = new Room();
		const { result } = runInScope(() => useChime(() => room));

		expect(() => {
			result.play();
		}).not.toThrow();
	});

	it('closes the context with the component', async () => {
		const room = new Room();
		const { result } = runInScope(() => useChime(() => room));

		await playTwoTicks(result);
		stopScopes();

		expect(contexts[0]!.close).toHaveBeenCalledOnce();
	});
});
