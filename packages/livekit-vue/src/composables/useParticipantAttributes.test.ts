import * as componentsCore from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import {
	useParticipantAttribute,
	useParticipantAttributes,
} from '#/composables/useParticipantAttributes.ts';
import { useEnsureParticipant, useMaybeParticipantContext } from '#/context/index.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, participantAttributesObserver: vi.fn() };
});

vi.mock('#/context/index.ts', () => ({
	useEnsureParticipant: vi.fn(),
	useMaybeParticipantContext: vi.fn(),
}));

interface AttributesEvent {
	readonly changed: Readonly<Record<string, string>>;
	readonly attributes: Readonly<Record<string, string>>;
}

describe('useParticipantAttribute and useParticipantAttributes', () => {
	const participant = {
		identity: 'alice',
		attributes: { role: 'host', team: 'blue' },
	} as unknown as Participant;
	let subject: Subject<AttributesEvent>;

	beforeEach(() => {
		subject = new Subject();
		vi.mocked(useEnsureParticipant).mockReturnValue(shallowRef(participant));
		vi.mocked(useMaybeParticipantContext).mockReturnValue(shallowRef(participant));
		vi.mocked(componentsCore.participantAttributesObserver).mockReturnValue(subject as never);
	});

	it('starts with the value of one attribute', () => {
		const { result } = runInScope(() => useParticipantAttribute({ attributeKey: 'role' }));

		expect(result.attribute.value).toBe('host');
	});

	it('updates the attribute only when its key changes', () => {
		const { result } = runInScope(() => useParticipantAttribute({ attributeKey: 'role' }));

		subject.next({ changed: { team: 'red' }, attributes: { role: 'host', team: 'red' } });

		expect(result.attribute.value).toBe('host');

		subject.next({ changed: { role: 'guest' }, attributes: { role: 'guest', team: 'red' } });

		expect(result.attribute.value).toBe('guest');
	});

	it('has no attribute without a key', () => {
		const { result } = runInScope(() => useParticipantAttribute({ attributeKey: '' }));

		subject.next({ changed: { role: 'guest' }, attributes: { role: 'guest' } });

		expect(result.attribute.value).toBeUndefined();
	});

	it('logs when the attribute observer fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		runInScope(() => useParticipantAttribute({ attributeKey: 'role' }));
		subject.error(new Error('failed'));

		expect(logSpy).toHaveBeenCalledWith('Error in attribute observer:', expect.any(Error));
	});

	it('follows all the attributes of the participant it receives', () => {
		const other = { identity: 'bob', attributes: { role: 'guest' } } as unknown as Participant;
		const { result } = runInScope(() => useParticipantAttributes({ participant: other }));

		expect(result.attributes.value).toEqual({ role: 'guest' });
		expect(componentsCore.participantAttributesObserver).toHaveBeenCalledWith(other);

		subject.next({ changed: { role: 'host' }, attributes: { role: 'host' } });

		expect(result.attributes.value).toEqual({ role: 'host' });
	});

	it('uses the participant of the context by default', () => {
		const { result } = runInScope(() => useParticipantAttributes());

		expect(result.attributes.value).toEqual({ role: 'host', team: 'blue' });
	});

	it('has no attributes without a participant', () => {
		vi.mocked(useMaybeParticipantContext).mockReturnValue(undefined);

		const { result } = runInScope(() => useParticipantAttributes());

		expect(result.attributes.value).toBeUndefined();
		expect(componentsCore.participantAttributesObserver).not.toHaveBeenCalled();
	});

	it('logs when the attributes observer fails, and unsubscribes when its scope stops', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		const { scope } = runInScope(() => useParticipantAttributes());

		subject.error(new Error('failed'));

		expect(logSpy).toHaveBeenCalledWith('Error in attributes observer:', expect.any(Error));

		const fresh = new Subject<AttributesEvent>();

		vi.mocked(componentsCore.participantAttributesObserver).mockReturnValue(fresh as never);

		const second = runInScope(() => useParticipantAttributes());

		second.scope.stop();
		scope.stop();

		expect(fresh.observed).toBe(false);
	});
});
