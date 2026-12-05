<template>
	<span
		v-bind="styleAttrs"
		:data-lk-avatar="kind"
		:style="{ '--vlk-avatar-hue': hue }"
	>
		<img
			v-if="kind === AVATAR_KIND.image"
			class="lk-participant-avatar-image"
			:src="src"
			alt=""
			referrerpolicy="no-referrer"
			draggable="false"
			@error="failedSrc = src"
		/>
		<span
			v-else-if="kind === AVATAR_KIND.initials"
			class="lk-participant-avatar-initials"
			aria-hidden="true"
			>{{ initials }}</span
		>
		<ParticipantPlaceholder v-else-if="kind === AVATAR_KIND.icon" />
	</span>
</template>

<script setup lang="ts">
	import type { Participant } from 'livekit-client';
	import { computed, ref } from 'vue';

	import ParticipantPlaceholder from '#/components/icons/ParticipantPlaceholder.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useParticipantAvatar } from '#/composables/useParticipantAvatar.ts';
	import type { AvatarUrlFilter } from '#/context/avatar.context.ts';

	export interface ParticipantAvatarProps extends LkStyleProps {
		participant?: Participant;
		src?: string;
		name?: string;
		/**
		 * Decides whether to load a picture from the attributes or the metadata of the participant.
		 * Default: the check of `useProvideAvatarContext`.
		 */
		allowUrl?: AvatarUrlFilter;
	}

	const props = defineProps<ParticipantAvatarProps>();

	const AVATAR_KIND = {
		image: 'image',
		initials: 'initials',
		icon: 'icon',
		pending: 'pending',
	} as const;

	type AvatarKind = (typeof AVATAR_KIND)[keyof typeof AVATAR_KIND];

	const { src, initials, hue, isPending } = useParticipantAvatar(props);
	const styleAttrs = useStyleAttrs(props, () => ['lk-participant-avatar']);
	const failedSrc = ref<string | undefined>(undefined);

	const kind = computed<AvatarKind>(() => {
		if (src.value !== undefined && src.value !== failedSrc.value) {
			return AVATAR_KIND.image;
		}

		if (initials.value !== '') {
			return AVATAR_KIND.initials;
		}

		// The local participant has no name or identity until the room connects. The icon would show
		// for a moment, and the initials would replace it.
		return isPending.value ? AVATAR_KIND.pending : AVATAR_KIND.icon;
	});
</script>
