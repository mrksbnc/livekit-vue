import { ParticipantEvent, Room } from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import { RAISED_HAND_ATTRIBUTE } from '#/composables/useRaisedHand.ts';
import {
	DEFAULT_LOWER_HAND_AFTER_SPEAKING,
	useRaiseHandToggle,
} from '#/composables/useRaiseHandToggle.ts';

import { addRemote, allowRaisedHand, lowerHandOf, raiseHandOf } from '../../test/raised-hand.ts';
import { runInScope, stopScopes } from '../../test/scope.ts';

function speak(room: Room, isSpeaking: boolean): void {
	room.localParticipant.isSpeaking = isSpeaking;
	room.localParticipant.emit(ParticipantEvent.IsSpeakingChanged, isSpeaking);
}

async function raiseIn(room: Room, lowerAfterSpeaking?: number): Promise<() => boolean> {
	allowRaisedHand(room);

	const { result } = runInScope(() => useRaiseHandToggle({ room, lowerAfterSpeaking }));

	await result.raise();
	await nextTick();

	return () => result.isRaised.value;
}

describe('useRaiseHandToggle', () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: 1_700_000_000_000 });
	});

	afterEach(() => {
		stopScopes();
		vi.useRealTimers();
	});

	it('raises and lowers the hand', async () => {
		const room = new Room();
		const setAttributes = allowRaisedHand(room);
		const { result } = runInScope(() => useRaiseHandToggle({ room }));

		await result.toggle();

		expect(setAttributes).toHaveBeenLastCalledWith({ [RAISED_HAND_ATTRIBUTE]: '1700000000000' });
		expect(result.isRaised.value).toBe(true);

		await result.toggle();

		expect(setAttributes).toHaveBeenLastCalledWith({ [RAISED_HAND_ATTRIBUTE]: '' });
		expect(result.isRaised.value).toBe(false);
	});

	it('raises the hand after a hand that is already up', async () => {
		const room = new Room();
		const setAttributes = allowRaisedHand(room);

		raiseHandOf(room, addRemote(room, 'ada'), 1_700_000_005_000);

		const { result } = runInScope(() => useRaiseHandToggle({ room }));

		await result.raise();

		expect(setAttributes).toHaveBeenCalledWith({ [RAISED_HAND_ATTRIBUTE]: '1700000005001' });
	});

	it('shows the new state at once and ignores a second change until the answer', async () => {
		const room = new Room();
		const setAttributes = allowRaisedHand(room);
		const { result } = runInScope(() => useRaiseHandToggle({ room }));
		const raising = result.raise();

		expect(result.isRaised.value).toBe(true);
		expect(result.isPending.value).toBe(true);

		await result.toggle();

		expect(setAttributes).toHaveBeenCalledOnce();

		await raising;

		expect(result.isRaised.value).toBe(true);
		expect(result.isPending.value).toBe(false);
	});

	it('does nothing when the hand is already there', async () => {
		const room = new Room();
		const setAttributes = allowRaisedHand(room);
		const { result } = runInScope(() => useRaiseHandToggle({ room }));

		await result.lower();

		expect(setAttributes).not.toHaveBeenCalled();
	});

	it('goes back and reports the error when the server does not accept the change', async () => {
		const room = new Room();
		const error = new Error('no permission');
		const onError = vi.fn();

		allowRaisedHand(room).mockRejectedValueOnce(error);

		const { result } = runInScope(() => useRaiseHandToggle({ room, onError }));

		await result.raise();

		expect(onError).toHaveBeenCalledExactlyOnceWith(error);
		expect(result.isRaised.value).toBe(false);
		expect(result.isPending.value).toBe(false);
	});

	it('follows a hand that the server lowers', async () => {
		const room = new Room();

		allowRaisedHand(room);

		const { result } = runInScope(() => useRaiseHandToggle({ room }));

		await result.raise();
		lowerHandOf(room, room.localParticipant);

		expect(result.isRaised.value).toBe(false);
	});

	it('needs the permission to change the attributes', async () => {
		const room = new Room();
		const { result } = runInScope(() => useRaiseHandToggle({ room }));

		expect(result.canRaise.value).toBe(false);

		allowRaisedHand(room);
		room.localParticipant.emit(ParticipantEvent.ParticipantPermissionsChanged, undefined);
		await nextTick();

		expect(result.canRaise.value).toBe(true);
	});

	describe('while the local participant speaks', () => {
		it('lowers the hand after they speak for a while', async () => {
			const room = new Room();
			const isRaised = await raiseIn(room);

			speak(room, true);
			await vi.advanceTimersByTimeAsync(DEFAULT_LOWER_HAND_AFTER_SPEAKING - 1);

			expect(isRaised()).toBe(true);

			await vi.advanceTimersByTimeAsync(1);

			expect(isRaised()).toBe(false);
		});

		it('counts through a short pause', async () => {
			const room = new Room();
			const isRaised = await raiseIn(room);

			speak(room, true);
			await vi.advanceTimersByTimeAsync(2000);
			speak(room, false);
			await vi.advanceTimersByTimeAsync(900);
			speak(room, true);
			await vi.advanceTimersByTimeAsync(1100);

			expect(isRaised()).toBe(false);
		});

		it('starts again after a longer pause', async () => {
			const room = new Room();
			const isRaised = await raiseIn(room);

			speak(room, true);
			await vi.advanceTimersByTimeAsync(2000);
			speak(room, false);
			await vi.advanceTimersByTimeAsync(1000);
			speak(room, true);
			await vi.advanceTimersByTimeAsync(DEFAULT_LOWER_HAND_AFTER_SPEAKING - 1);

			expect(isRaised()).toBe(true);

			await vi.advanceTimersByTimeAsync(1);

			expect(isRaised()).toBe(false);
		});

		it('counts from the moment the hand goes up', async () => {
			const room = new Room();

			speak(room, true);

			const isRaised = await raiseIn(room);

			await vi.advanceTimersByTimeAsync(DEFAULT_LOWER_HAND_AFTER_SPEAKING - 1);

			expect(isRaised()).toBe(true);

			await vi.advanceTimersByTimeAsync(1);

			expect(isRaised()).toBe(false);
		});

		it('keeps the hand up with a duration of 0', async () => {
			const room = new Room();
			const isRaised = await raiseIn(room, 0);

			speak(room, true);
			await vi.advanceTimersByTimeAsync(60_000);

			expect(isRaised()).toBe(true);
		});

		it('keeps no timer after its scope stops', async () => {
			const room = new Room();
			const setAttributes = allowRaisedHand(room);
			const { result, scope } = runInScope(() => useRaiseHandToggle({ room }));

			await result.raise();
			await nextTick();
			speak(room, true);
			scope.stop();
			await vi.advanceTimersByTimeAsync(60_000);

			expect(setAttributes).toHaveBeenCalledOnce();
		});
	});
});
