import { mount, type VueWrapper } from '@vue/test-utils';
import { ConnectionState, Participant, Room, Track } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, type Component, type VNode } from 'vue';

import { BackgroundEffectSelect } from '#/background/index.ts';
import {
	CallDuration,
	ConnectionQualityIndicator,
	ConnectionStateToast,
	LayoutContextProvider,
	MessagesProvider,
	PaginationControl,
	ParticipantCount,
	ParticipantTile,
	PreJoin,
	RaisedHands,
	RoomContextProvider,
	StartAudio,
	VideoConference,
	VoiceAssistantControlBar,
} from '#/components/index.ts';
import { defaultMessages, type LkMessageKey, type LkMessages } from '#/i18n/messages.ts';

import { addRemote, allowRaisedHand, raiseHandOf } from '../../test/raised-hand.ts';

vi.mock('@livekit/track-processors', () => ({
	supportsBackgroundProcessors: () => true,
	BackgroundProcessor: vi.fn(),
}));

const OPEN = '⟦';
const CLOSE = '⟧';

/** Every text of the catalog as its key in brackets, so that a text from the catalog shows. */
const MARKED: LkMessages = Object.fromEntries(
	Object.keys(defaultMessages).map((key) => [key, `${OPEN}${key}${CLOSE}`]),
) as Record<LkMessageKey, string>;

const ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'alt'] as const;

/** The texts that a user reads or hears, and that are not from the catalog. */
function foreignTexts(wrapper: VueWrapper, data: readonly string[] = []): string[] {
	const mounted: unknown = wrapper.element;

	if (!(mounted instanceof Element)) {
		throw new TypeError('The component has no element.');
	}

	// A provider has no element of its own, so the texts are in the element around it.
	const root = mounted.parentElement ?? mounted;
	const found: string[] = [];
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);

	for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
		found.push(node.textContent ?? '');
	}

	for (const element of root.querySelectorAll('*')) {
		for (const name of ATTRIBUTES) {
			found.push(element.getAttribute(name) ?? '');
		}
	}

	return found
		.map((text) => {
			// What is left of a text without the catalog parts and the data, such as a name.
			let rest = text.replaceAll(new RegExp(`${OPEN}[^${CLOSE}]*${CLOSE}`, 'gu'), '');

			for (const value of data) {
				rest = rest.replaceAll(value, '');
			}

			return rest.trim();
		})
		.filter((rest) => /\p{L}{2,}/u.test(rest));
}

function withMessages(
	child: () => VNode,
	room = new Room(),
	messages: Partial<LkMessages> = MARKED,
): VueWrapper {
	return mount(MessagesProvider, {
		props: { messages },
		slots: {
			default: () => h(RoomContextProvider, { room }, { default: child }),
		},
		attachTo: document.body,
	});
}

function render(
	component: Component,
	props: Record<string, unknown> = {},
	room?: Room,
): VueWrapper {
	return withMessages(() => h(component, props), room);
}

describe('the text of the pre-built components', () => {
	it('is found by this test when it is not from the catalog', async () => {
		const room = new Room();
		allowRaisedHand(room);

		const wrapper = withMessages(() => h(VideoConference), room, {});
		await nextTick();

		expect(foreignTexts(wrapper)).toEqual(
			expect.arrayContaining(['Leave', 'Messages', 'Video you receive', 'No messages yet']),
		);
		wrapper.unmount();
	});

	it('comes from the catalog in a video conference', async () => {
		const room = new Room();
		allowRaisedHand(room);
		raiseHandOf(room, addRemote(room, 'ada', 'Ada'), 1000);

		const wrapper = render(VideoConference, { raisedHands: true, participantCount: true }, room);
		await nextTick();

		expect(foreignTexts(wrapper, ['Ada'])).toEqual([]);
		// The marks are there, so the check above did not pass on an empty page.
		expect(wrapper.html()).toContain(`${OPEN}control.leave${CLOSE}`);
		expect(wrapper.html()).toContain(`${OPEN}chat.title${CLOSE}`);
		expect(wrapper.html()).toContain(`${OPEN}quality.receive${CLOSE}`);
		wrapper.unmount();
	});

	it('comes from the catalog in the pre-join', async () => {
		const wrapper = render(PreJoin);
		await nextTick();

		expect(foreignTexts(wrapper)).toEqual([]);
		expect(wrapper.html()).toContain(`${OPEN}prejoin.join${CLOSE}`);
		wrapper.unmount();
	});

	it('comes from the catalog in the background menu', async () => {
		const wrapper = render(BackgroundEffectSelect, {
			images: [{ url: '/office.jpg', label: 'Office' }],
		});
		await nextTick();

		expect(foreignTexts(wrapper, ['Office'])).toEqual([]);
		expect(wrapper.html()).toContain(`${OPEN}background.blur${CLOSE}`);
		wrapper.unmount();
	});

	it('comes from the catalog in the smaller components', async () => {
		const room = new Room();
		Object.defineProperty(room, 'state', { value: ConnectionState.Reconnecting });
		raiseHandOf(room, addRemote(room, 'ada', 'Ada'), 1000);
		const ada = new Participant('PA_ada', 'ada', 'Ada');

		const wrapper = withMessages(
			() =>
				h(LayoutContextProvider, null, {
					default: () => [
						h(CallDuration),
						h(ConnectionStateToast),
						h(ParticipantCount),
						h(RaisedHands),
						h(StartAudio),
						h(VoiceAssistantControlBar),
						h(ConnectionQualityIndicator, { participant: ada }),
						h(PaginationControl, { totalPageCount: 3, currentPage: 2, prevCount: 9, nextCount: 4 }),
						h(ParticipantTile, { trackRef: { participant: ada, source: Track.Source.Camera } }),
						h(ParticipantTile, {
							trackRef: { participant: ada, source: Track.Source.ScreenShare },
						}),
					],
				}),
			room,
		);
		await nextTick();

		expect(foreignTexts(wrapper, ['Ada'])).toEqual([]);
		expect(wrapper.html()).toContain(`${OPEN}connection.reconnecting${CLOSE}`);
		expect(wrapper.html()).toContain(`${OPEN}participant.screenShare${CLOSE}`);
		wrapper.unmount();
	});
});
