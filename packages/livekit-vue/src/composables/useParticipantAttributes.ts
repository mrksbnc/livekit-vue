import { log, participantAttributesObserver } from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { ref, shallowRef, watchEffect, type Ref } from 'vue';

import { useEnsureParticipant, useMaybeParticipantContext } from '@/context';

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
	const participant = useEnsureParticipant(props.participant);
	const attribute = ref<string | undefined>(
		props.attributeKey === undefined || props.attributeKey === ''
			? undefined
			: participant.value.attributes[props.attributeKey],
	);

	watchEffect((onCleanup) => {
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
	const participant =
		props.participant === undefined ? participantContext : shallowRef(props.participant);
	const attributes = ref<Readonly<Record<string, string>> | undefined>(
		participant?.value.attributes,
	);

	watchEffect((onCleanup) => {
		if (participant === undefined) {
			return;
		}

		const subscription = participantAttributesObserver(participant.value).subscribe({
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
