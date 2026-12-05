import * as componentsCore from '@livekit/components-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import { usePersistentUserChoices } from '#/composables/usePersistentUserChoices.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return {
		...actual,
		loadUserChoices: vi.fn(actual.loadUserChoices),
		saveUserChoices: vi.fn(actual.saveUserChoices),
	};
});

describe('usePersistentUserChoices', () => {
	afterEach(() => {
		localStorage.clear();
	});

	it('starts from the defaults', () => {
		const { result } = runInScope(() =>
			usePersistentUserChoices({ defaults: { username: 'Ada' }, preventLoad: true }),
		);

		expect(result.userChoices.value).toEqual({
			...componentsCore.defaultUserChoices,
			username: 'Ada',
		});
	});

	it('saves each choice, and loads it again', async () => {
		const first = runInScope(() => usePersistentUserChoices());

		first.result.saveUsername('Ada');
		first.result.saveAudioInputEnabled(false);
		first.result.saveVideoInputEnabled(false);
		first.result.saveAudioInputDeviceId('mic-2');
		first.result.saveVideoInputDeviceId('cam-2');
		await nextTick();

		const second = runInScope(() => usePersistentUserChoices());

		expect(second.result.userChoices.value).toEqual({
			username: 'Ada',
			audioEnabled: false,
			videoEnabled: false,
			audioDeviceId: 'mic-2',
			videoDeviceId: 'cam-2',
		});
	});

	it('keeps what another writer saved since it loaded the choices', async () => {
		const { result } = runInScope(() => usePersistentUserChoices());
		await nextTick();

		// The room remembers that the microphone was muted, outside of this composable.
		componentsCore.saveUserChoices({ ...componentsCore.loadUserChoices(), audioEnabled: false });

		result.saveAudioInputDeviceId('mic-2');
		await nextTick();

		expect(componentsCore.loadUserChoices()).toMatchObject({
			audioEnabled: false,
			audioDeviceId: 'mic-2',
		});
		expect(result.userChoices.value.audioEnabled).toBe(false);
	});

	it('does not save when saving is prevented', async () => {
		const { result } = runInScope(() => usePersistentUserChoices({ preventSave: true }));

		result.saveUsername('Ada');
		await nextTick();

		expect(componentsCore.saveUserChoices).toHaveBeenLastCalledWith(
			expect.objectContaining({ username: 'Ada' }),
			true,
		);
		expect(runInScope(() => usePersistentUserChoices()).result.userChoices.value.username).toBe('');
	});

	it('falls back to the defaults and logs when loading fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		vi.mocked(componentsCore.loadUserChoices).mockImplementationOnce(() => {
			throw new Error('corrupt');
		});

		const { result } = runInScope(() =>
			usePersistentUserChoices({ defaults: { videoEnabled: true } }),
		);

		expect(result.userChoices.value.videoEnabled).toBe(true);
		expect(logSpy).toHaveBeenCalledWith('Error loading user choices:', expect.any(Error));
	});

	it('logs when saving fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		vi.mocked(componentsCore.saveUserChoices).mockImplementationOnce(() => {
			throw new Error('quota');
		});

		runInScope(() => usePersistentUserChoices());

		expect(logSpy).toHaveBeenCalledWith('Error saving user choices:', expect.any(Error));
	});
});
