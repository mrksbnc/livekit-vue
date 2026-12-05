import { Room } from 'livekit-client';
import { afterEach, describe, expect, it } from 'vitest';
import { nextTick, shallowReactive } from 'vue';

import { RAISED_HAND_ATTRIBUTE, useRaisedHand } from '#/composables/useRaisedHand.ts';
import { NoContextDataProvidedError } from '#/context/error.ts';
import { nextRaisedHandAt, raisedHandAt } from '#/internal/raised-hands.ts';

import { addRemote, lowerHandOf, raiseHandOf, updateAttributes } from '../../test/raised-hand.ts';
import { runInScope, stopScopes } from '../../test/scope.ts';

afterEach(() => {
	stopScopes();
});

describe('raisedHandAt', () => {
	it.each([
		['1700000000000', 1_700_000_000_000],
		['', undefined],
		['0', undefined],
		['-5', undefined],
		['1.5', undefined],
		['soon', undefined],
		['9999999999999999', undefined],
		['99999999999999999', undefined],
	])('reads %j as %s', (value, expected) => {
		const room = new Room();
		const ada = addRemote(room, 'ada');

		updateAttributes(room, ada, { [RAISED_HAND_ATTRIBUTE]: value });

		expect(raisedHandAt(ada)).toBe(expected);
	});

	it('reads no attribute as a lowered hand', () => {
		expect(raisedHandAt(addRemote(new Room(), 'ada'))).toBeUndefined();
	});
});

describe('nextRaisedHandAt', () => {
	it('is the current time without a later hand', () => {
		const room = new Room();

		raiseHandOf(room, addRemote(room, 'ada'), 1000);

		const before = Date.now();
		const at = nextRaisedHandAt(room);

		expect(at).toBeGreaterThanOrEqual(before);
		expect(at).toBeLessThanOrEqual(Date.now());
	});

	it('is after a hand of someone with a clock that is ahead', () => {
		const room = new Room();
		const later = Date.now() + 60_000;

		raiseHandOf(room, addRemote(room, 'ada'), later);

		expect(nextRaisedHandAt(room)).toBe(later + 1);
	});

	it('stays a valid time after the latest possible one', () => {
		const room = new Room();

		raiseHandOf(room, addRemote(room, 'ada'), Number.MAX_SAFE_INTEGER);

		expect(nextRaisedHandAt(room)).toBe(Number.MAX_SAFE_INTEGER);
	});
});

describe('useRaisedHand', () => {
	it('follows the raised hand of the participant', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');
		const { result } = runInScope(() => useRaisedHand({ participant: ada }));

		expect(result.isRaised.value).toBe(false);

		raiseHandOf(room, ada, 5);

		expect(result.isRaised.value).toBe(true);
		expect(result.raisedAt.value).toBe(5);

		lowerHandOf(room, ada);

		expect(result.isRaised.value).toBe(false);
		expect(result.raisedAt.value).toBeUndefined();
	});

	it('moves to another participant', async () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');
		const bob = addRemote(room, 'bob');
		const props = shallowReactive({ participant: ada });

		raiseHandOf(room, bob, 5);

		const { result } = runInScope(() => useRaisedHand(props));

		expect(result.isRaised.value).toBe(false);

		props.participant = bob;
		await nextTick();

		expect(result.isRaised.value).toBe(true);

		raiseHandOf(room, ada, 7);

		expect(result.raisedAt.value).toBe(5);
	});

	it('stops listening with its scope', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');
		const { result, scope } = runInScope(() => useRaisedHand({ participant: ada }));

		scope.stop();
		raiseHandOf(room, ada, 5);

		expect(result.raisedAt.value).toBeUndefined();
	});

	it('needs a participant', () => {
		expect(() => runInScope(() => useRaisedHand())).toThrow(NoContextDataProvidedError);
	});
});
