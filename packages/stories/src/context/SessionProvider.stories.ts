import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { TokenSource, type TokenSourceResponseObject } from 'livekit-client';
import { expect } from 'storybook/test';
import { defineComponent, h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import {
	ParticipantCount,
	SessionProvider,
	useRoomContext,
	useSession,
	useSessionContext,
} from '@mrksbnc/livekit-vue';

// The source never answers, so the session makes no network request.
function createTokenSource(): ReturnType<typeof TokenSource.custom> {
	const pending = new Promise<TokenSourceResponseObject>(() => undefined);

	return TokenSource.custom(() => pending);
}

const SessionState = defineComponent({
	name: 'SessionState',
	setup() {
		const session = useSessionContext();

		return () => h('output', `connectionState: ${session.value.connectionState.value}`);
	},
});

const meta: Meta = {
	title: 'Context/SessionProvider',
	component: SessionProvider,
	decorators: [withRoom],
	argTypes: {
		session: {
			description: 'The session to provide, from `useSession`.',
			control: false,
			table: { type: { summary: 'UseSession' } },
		},
		default: { description: 'The content.', control: false },
	},
	render: () => ({
		setup() {
			const room = useRoomContext();
			const session = useSession(createTokenSource(), { room: room.value });

			return () =>
				h('div', { style: { display: 'flex', gap: '1rem', alignItems: 'center' } }, [
					h(SessionProvider, { session }, () => [h(SessionState), h(ParticipantCount)]),
				]);
		},
	}),
};

export default meta;

type Story = StoryObj;

/** The text reads the session, and `ParticipantCount` reads its room. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByText('connectionState: connected')).toBeVisible();
		await expect(await canvas.findByTitle('4 participants')).toBeVisible();
	},
};
