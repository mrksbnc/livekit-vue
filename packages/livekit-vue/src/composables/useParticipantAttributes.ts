import { log, participantAttributesObserver } from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureParticipant, useMaybeParticipantContext } from '#/context/index.ts';

export interface UseParticipantAttributesProps {
	readonly participant?: Participant;
	readonly attributeKey?: string;
}

export interface UseParticipantAttribute {
	readonly attribute: Ref<string | undefined>;
}

export interface UseParticipantAttributes {
	readonly attributes: Ref<Readonly<Record<string, string>> | undefined>;
}

export function useParticipantAttribute(
	props: UseParticipantAttributesProps = {},
): UseParticipantAttribute {
	const participant = useEnsureParticipant(() => props.participant);
	const attribute = ref<string | undefined>(
		props.attributeKey === undefined || props.attributeKey === ''
			? undefined
			: participant.value.attributes[props.attributeKey],
	);

	watchEffect((onCleanup) => {
		const initialKey = props.attributeKey;

		// A new participant or key starts from the value that the participant has now.
		attribute.value =
			initialKey === undefined || initialKey === ''
				? undefined
				: participant.value.attributes[initialKey];

		const subscription = participantAttributesObserver(participant.value).subscribe({
			next: (attr) => {
				const key = props.attributeKey;

				if (key !== undefined && key !== '' && attr.changed[key] !== undefined) {
					attribute.value = attr.attributes[key];
				}
			},
			error: (error: unknown) => {
				log.error('Error in attribute observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseParticipantAttribute = {
		attribute,
	};

	return result;
}

export function useParticipantAttributes(
	props: UseParticipantAttributesProps = {},
): UseParticipantAttributes {
	const participantContext = useMaybeParticipantContext();
	const participant = computed<Participant | undefined>(() => {
		return props.participant ?? participantContext?.value;
	});
	const attributes = ref<Readonly<Record<string, string>> | undefined>(
		participant.value?.attributes,
	);

	watchEffect((onCleanup) => {
		const current = participant.value;

		attributes.value = current?.attributes;

		if (current === undefined) {
			return;
		}

		const subscription = participantAttributesObserver(current).subscribe({
			next: (attr) => {
				attributes.value = attr.attributes;
			},
			error: (error: unknown) => {
				log.error('Error in attributes observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseParticipantAttributes = {
		attributes,
	};

	return result;
}
