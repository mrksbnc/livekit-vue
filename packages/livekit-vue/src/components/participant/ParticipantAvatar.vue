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
		<ParticipantPlaceholder v-else />
	</span>
</template>

<script setup lang="ts">
	import type { Participant } from 'livekit-client';
	import { computed, ref } from 'vue';

	import ParticipantPlaceholder from '@/components/icons/ParticipantPlaceholder.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useParticipantAvatar } from '@/composables/useParticipantAvatar';

	export interface ParticipantAvatarProps extends LkStyleProps {
		participant?: Participant;
		src?: string;
		name?: string;
	}

	const props = defineProps<ParticipantAvatarProps>();

	const AVATAR_KIND = {
		image: 'image',
		initials: 'initials',
		icon: 'icon',
	} as const;

	type AvatarKind = (typeof AVATAR_KIND)[keyof typeof AVATAR_KIND];

	const { src, initials, hue } = useParticipantAvatar(props);
	const styleAttrs = useStyleAttrs(props, () => ['lk-participant-avatar']);
	const failedSrc = ref<string | undefined>(undefined);

	const kind = computed<AvatarKind>(() => {
		if (src.value !== undefined && src.value !== failedSrc.value) {
			return AVATAR_KIND.image;
		}

		return initials.value === '' ? AVATAR_KIND.icon : AVATAR_KIND.initials;
	});
</script>
