<template>
	<div v-bind="styleAttrs">
		<button
			v-if="first !== undefined"
			ref="button"
			type="button"
			:class="unstyled ? undefined : 'lk-raised-hands-button'"
			:aria-expanded="open"
			@click="open = !open"
		>
			<RaisedHandIcon />
			<span class="lk-sr-only">{{ title }}</span>
			<span :class="unstyled ? undefined : 'lk-raised-hands-name'">{{ first.name }}</span>
			<span
				v-if="people.length > 1"
				:class="unstyled ? undefined : 'lk-raised-hands-more'"
				>+{{ people.length - 1 }}</span
			>
			<span
				v-if="!unstyled"
				class="lk-raised-hands-count"
				>{{ people.length }}</span
			>
		</button>
		<div
			v-if="first !== undefined"
			ref="menu"
			:class="unstyled ? undefined : 'lk-device-menu'"
			role="group"
			tabindex="0"
			:aria-label="title"
			:data-lk-open="open"
			:style="{ visibility: open ? 'visible' : 'hidden' }"
		>
			<div
				:class="unstyled ? undefined : 'lk-device-menu-heading'"
				aria-hidden="true"
			>
				{{ title }}
			</div>
			<ol :class="unstyled ? undefined : 'lk-raised-hands-list'">
				<li
					v-for="person in people"
					:key="person.participant.identity"
				>
					{{ person.name }}
				</li>
			</ol>
		</div>
		<div
			class="lk-sr-only"
			role="status"
		>
			{{ announcement }}
		</div>
	</div>
</template>

<script setup lang="ts">
	import { RoomEvent, type Participant, type Room } from 'livekit-client';
	import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue';

	import RaisedHandIcon from '#/components/icons/RaisedHandIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useEvents } from '#/composables/useEvents.ts';
	import { useRaisedHands } from '#/composables/useRaisedHands.ts';
	import { useMessages } from '#/context/messages.context.ts';
	import { useEnsureRoomContext } from '#/context/room.context.ts';
	import { useMenu } from '#/internal/index.ts';

	export interface RaisedHandsProps extends LkStyleProps {
		room?: Room;
		/** The name of the button, and the heading of the list. */
		label?: string;
		/** The name of the local participant. */
		youLabel?: string;
		/** The text after the name of someone who raised a hand, for a screen reader. */
		raisedLabel?: string;
	}

	interface RaisedHandPerson {
		readonly participant: Participant;
		readonly name: string;
	}

	const props = withDefaults(defineProps<RaisedHandsProps>(), {
		room: undefined,
		label: undefined,
		youLabel: undefined,
		raisedLabel: undefined,
	});

	const room = useEnsureRoomContext(props.room);
	const { t } = useMessages();

	const title = computed<string>(() => props.label ?? t('raisedHands.label'));
	const youLabel = computed<string>(() => props.youLabel ?? t('raisedHands.you'));

	const open = ref<boolean>(false);
	const people = shallowRef<readonly RaisedHandPerson[]>([]);
	const lastRaised = shallowRef<Participant | undefined>(undefined);
	const button = useTemplateRef<HTMLButtonElement>('button');
	const menu = useTemplateRef<HTMLDivElement>('menu');

	const { raisedHands } = useRaisedHands({
		room: props.room,
		onRaise: ({ participant }) => {
			lastRaised.value = participant;
		},
	});

	const first = computed<RaisedHandPerson | undefined>(() => people.value[0]);

	const announcement = computed<string>(() => {
		const person = people.value.find(({ participant }) => participant === lastRaised.value);

		if (person === undefined) {
			return '';
		}

		return props.raisedLabel === undefined
			? t('raisedHands.raised', { name: person.name })
			: `${person.name} ${props.raisedLabel}`;
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-raised-hands']);

	useMenu({ button, menu, open });

	function nameOf({ isLocal, name, identity }: Participant): string {
		if (isLocal) {
			return youLabel.value;
		}

		return name === undefined || name === '' ? identity : name;
	}

	function update(): void {
		people.value = raisedHands.value.map(({ participant }) => ({
			participant,
			name: nameOf(participant),
		}));

		if (people.value.length === 0) {
			open.value = false;
		}
	}

	useEvents(room, RoomEvent.ParticipantNameChanged, update);

	watch([raisedHands, youLabel], update, { immediate: true, flush: 'sync' });
</script>
