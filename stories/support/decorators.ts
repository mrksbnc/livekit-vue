import { log } from '@livekit/components-core';
import type { Decorator } from '@storybook/vue3-vite';
import { Participant, ParticipantEvent, Room } from 'livekit-client';
import { defineComponent, h, onBeforeUnmount } from 'vue';

import {
	LayoutContextProvider,
	ParticipantContextProvider,
	RoomContextProvider,
} from '@/components';

export const MOCK_PARTICIPANT = {
	sid: 'PA_mock',
	identity: 'ada',
	name: 'Ada Lovelace',
	metadata: '',
} as const;

const FULL_PERMISSIONS = {
	canSubscribe: true,
	canPublish: true,
	canPublishData: true,
	canPublishSources: [],
	canUpdateMetadata: true,
	hidden: false,
	recorder: false,
	agent: false,
};

function participantCount(value: unknown): number {
	const count = Number(value);

	return Number.isInteger(count) && count > 0 ? count : 4;
}

async function simulate(room: Room, count: number): Promise<void> {
	await room.simulateParticipants({
		participants: { count, video: false, audio: false },
		publish: { audio: true, video: true, useRealTracks: false },
	});
	Object.assign(room.localParticipant, { permissions: FULL_PERMISSIONS });
	room.localParticipant.emit(ParticipantEvent.ParticipantPermissionsChanged, undefined);
}

export const withRoom: Decorator = (story, context) => {
	const count = participantCount(context.globals.participantCount);

	return defineComponent({
		name: 'SimulatedRoom',
		setup() {
			const room = new Room();

			simulate(room, count).catch((error: unknown) => {
				log.error('Failed to simulate the room', error);
			});

			onBeforeUnmount(() => {
				room.disconnect().catch(() => undefined);
			});

			return () => h(RoomContextProvider, { room }, { default: () => h(story()) });
		},
	});
};

export const withParticipant: Decorator = (story) => {
	return defineComponent({
		name: 'MockParticipant',
		setup() {
			const participant = new Participant(
				MOCK_PARTICIPANT.sid,
				MOCK_PARTICIPANT.identity,
				MOCK_PARTICIPANT.name,
				MOCK_PARTICIPANT.metadata,
			);

			return () => h(ParticipantContextProvider, { participant }, { default: () => h(story()) });
		},
	});
};

export const withLayout: Decorator = (story) => {
	return defineComponent({
		name: 'LayoutContext',
		setup() {
			return () => h(LayoutContextProvider, null, { default: () => h(story()) });
		},
	});
};

export const withStage: Decorator = (story) => {
	return defineComponent({
		name: 'Stage',
		setup() {
			return () => h('div', { class: 'sb-stage' }, [h(story())]);
		},
	});
};
